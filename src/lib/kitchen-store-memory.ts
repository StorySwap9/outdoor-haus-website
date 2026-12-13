import { randomUUID } from "node:crypto";
import {
  KitchenSubmissionConflict,
  normalizeKitchenEnquiry,
  type KitchenEnquiryStatus,
  type KitchenSubmission,
  type NewKitchenPhoto,
  type StoredKitchenEnquiry,
  type StoredPhoto,
} from "@/lib/kitchen-record";

type NotificationJob = {
  status: "pending" | "retrying" | "failed" | "sent";
  attempts: number;
  dueAt: number;
  payload: string;
  firstAttemptAt: number;
  leaseToken: string;
  providerId: string;
};

type MemoryState = {
  tail: Promise<void>;
  submissions: Map<string, { fingerprint: string; enquiryId: string; reference: string }>;
  enquiries: Map<string, StoredKitchenEnquiry>;
  references: Set<string>;
  notifications: Map<string, NotificationJob>;
  due: string[];
  photos: Map<string, { bytes: Uint8Array; contentType: string }>;
};

const states = new Map<string, MemoryState>();
const devState = createState();

function createState(): MemoryState {
  return {
    tail: Promise.resolve(),
    submissions: new Map(),
    enquiries: new Map(),
    references: new Set(),
    notifications: new Map(),
    due: [],
    photos: new Map(),
  };
}

export function createKitchenMemoryNamespace() {
  const id = randomUUID();
  states.set(id, createState());
  return id;
}

export function kitchenMemoryState(namespace: string | undefined) {
  if (!namespace) return devState;
  return states.get(namespace) ?? null;
}

function photoKey(enquiryId: string, photoId: string) {
  return `${enquiryId}/${photoId}`;
}

async function atomic<T>(state: MemoryState, run: () => T): Promise<T> {
  const result = state.tail.then(run);
  state.tail = result.then(() => undefined, () => undefined);
  return result;
}

function rememberDue(state: MemoryState, id: string) {
  state.due = state.due.filter((entry) => entry !== id);
  const job = state.notifications.get(id);
  if (!job || (job.status !== "pending" && job.status !== "retrying")) return;
  state.due.push(id);
  state.due.sort((left, right) => (state.notifications.get(left)?.dueAt ?? 0) - (state.notifications.get(right)?.dueAt ?? 0));
}

export async function memorySaveKitchenEnquiry(
  state: MemoryState,
  record: StoredKitchenEnquiry,
  photos: NewKitchenPhoto[],
  references: string[],
  submission?: KitchenSubmission,
  payload = "",
) {
  return atomic(state, () => {
    if (submission) {
      const previous = state.submissions.get(submission.key);
      if (previous) {
        if (previous.fingerprint !== submission.fingerprint) throw new KitchenSubmissionConflict();
        return { id: previous.enquiryId, reference: previous.reference };
      }
    }
    const reference = references.find((candidate) => !state.references.has(candidate));
    if (!reference) throw new Error("persistent_kitchen_storage_required");
    const stored: StoredKitchenEnquiry = { ...record, reference, photos: record.photos.map((photo) => ({ ...photo })) };
    state.references.add(reference);
    state.enquiries.set(stored.id, stored);
    stored.photos.forEach((photo, index) => {
      const bytes = photos[index]?.bytes;
      if (!bytes) return;
      state.photos.set(photoKey(stored.id, photo.id), {
        bytes: new Uint8Array(bytes),
        contentType: photo.contentType,
      });
    });
    if (submission) {
      state.submissions.set(submission.key, {
        fingerprint: submission.fingerprint,
        enquiryId: stored.id,
        reference,
      });
      state.notifications.set(stored.id, {
        status: "pending",
        attempts: 0,
        dueAt: Date.parse(stored.createdAt),
        payload,
        firstAttemptAt: 0,
        leaseToken: "",
        providerId: "",
      });
    rememberDue(state, stored.id);
    }
    return { id: stored.id, reference };
  });
}

export async function memoryListKitchenEnquiries(state: MemoryState) {
  return atomic(state, () => [...state.enquiries.values()]
    .map(normalizeKitchenEnquiry)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, 500));
}

export async function memoryGetKitchenEnquiry(state: MemoryState, id: string) {
  return atomic(state, () => {
    const record = state.enquiries.get(id);
    return record ? normalizeKitchenEnquiry(record) : null;
  });
}

export async function memoryUpdateKitchenEnquiry(
  state: MemoryState,
  id: string,
  update: { status?: KitchenEnquiryStatus; notes?: string },
  at: string,
) {
  return atomic(state, () => {
    const record = state.enquiries.get(id);
    if (!record) return;
    const follow = { at, ...(update.status ? { status: update.status } : {}), ...(update.notes !== undefined ? { notes: update.notes } : {}) };
    if (update.status) record.status = update.status;
    if (update.notes !== undefined) record.notes = update.notes;
    record.followUps = [...record.followUps, follow].slice(-100);
  });
}

export async function memoryReadKitchenPhoto(state: MemoryState, enquiryId: string, photoId: string) {
  return atomic(state, () => {
    const photo = state.photos.get(photoKey(enquiryId, photoId));
    if (!photo) return null;
    return { bytes: new Uint8Array(photo.bytes), contentType: photo.contentType };
  });
}

export async function memoryClaimKitchenNotification(
  state: MemoryState,
  options: { now: number; onlyId?: string; token: string; leaseUntil: number; maxAttempts: number; oldest: number },
) {
  return atomic(state, () => {
    for (const id of [...state.due]) {
      const job = state.notifications.get(id);
      if (!job || (job.status !== "pending" && job.status !== "retrying") || job.dueAt > options.now) continue;
      if (job.attempts > options.maxAttempts || (job.firstAttemptAt > 0 && job.firstAttemptAt <= options.oldest)) {
        job.status = "failed";
        job.leaseToken = "";
        job.payload = "";
        const enquiry = state.enquiries.get(id);
        if (enquiry) enquiry.notificationStatus = "failed";
        rememberDue(state, id);
      }
    }
    const id = (options.onlyId ? [options.onlyId] : state.due).find((entry) => {
      const candidate = state.notifications.get(entry);
      return !!candidate && candidate.dueAt <= options.now && (candidate.status === "pending" || candidate.status === "retrying");
    });
    const job = id ? state.notifications.get(id) : undefined;
    if (!id || !job) return null;
    job.attempts += 1;
    job.dueAt = options.leaseUntil;
    job.leaseToken = options.token;
    if (job.firstAttemptAt === 0) job.firstAttemptAt = options.now;
    rememberDue(state, id);
    return { enquiryId: id, attempts: job.attempts, payload: job.payload, token: options.token };
  });
}

export async function memoryFinishKitchenNotification(
  state: MemoryState,
  input: { enquiryId: string; token: string; status: "pending" | "retrying" | "failed" | "sent"; dueAt: number; providerId: string; clearPayload: boolean },
) {
  return atomic(state, () => {
    const job = state.notifications.get(input.enquiryId);
    if (!job || job.leaseToken !== input.token) return false;
    job.status = input.status;
    job.dueAt = input.dueAt;
    job.leaseToken = "";
    job.providerId = input.providerId;
    if (input.clearPayload) job.payload = "";
    const enquiry = state.enquiries.get(input.enquiryId);
    if (enquiry) enquiry.notificationStatus = input.status;
    rememberDue(state, input.enquiryId);
    return true;
  });
}

export type { StoredPhoto };
