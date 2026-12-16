import { randomUUID } from "node:crypto";
import { inspectConsultationCredentials } from "@/lib/consultation-credentials";
import { isConsultationStorageEnabled } from "@/lib/consultation-flag";
import {
  CONSULTATION_REDIS_PREFIX,
  buildConsultation,
  consultationLandingPath,
  consultationReferenceFor,
  normalizeConsultation,
  type ConsultationSubmission,
  type StoredConsultation,
} from "@/lib/consultation-record";
import {
  consultationMemoryState,
  memoryClaimConsultationNotification,
  memoryFinishConsultationNotification,
  memoryGetConsultation,
  memoryListConsultations,
  memoryReadConsultationPhoto,
  memorySaveConsultation,
  memoryUpdateConsultation,
} from "@/lib/consultation-store-memory";
import type { Enquiry } from "@/lib/enquiry-schema";
import type { LeadStatus } from "@/lib/enquiry-status";
import { kitchenMemoryState } from "@/lib/kitchen-store-memory";
import type { NewKitchenPhoto, StoredPhoto } from "@/lib/kitchen-record";
import {
  kitchenBlobConfigured,
  kitchenRedisConfig,
  redisClaimKitchenNotification,
  redisFinishKitchenNotification,
  redisGetRecord,
  redisListRecords,
  redisReadStoredPhoto,
  redisSaveKitchenEnquiry,
  redisUpdateRecord,
} from "@/lib/kitchen-store-redis";
type Claim = { enquiryId: string; attempts: number; payload: string; token: string };
type Finish = { enquiryId: string; token: string; status: "pending" | "retrying" | "failed" | "sent"; dueAt: number; providerId: string; clearPayload: boolean };

export function consultationStorageMode(env: NodeJS.ProcessEnv = process.env) {
  if (!isConsultationStorageEnabled(env)) return "disabled" as const;
  if (env.KITCHEN_STORE_NAMESPACE && kitchenMemoryState(env.KITCHEN_STORE_NAMESPACE)) return "memory" as const;
  if (kitchenRedisConfig(env) && kitchenBlobConfigured(env) && inspectConsultationCredentials(env).ready) return "redis" as const;
  return "unconfigured" as const;
}

function memoryFor(env: NodeJS.ProcessEnv) {
  const state = consultationMemoryState(env.KITCHEN_STORE_NAMESPACE);
  if (!state) throw new Error("consultation_storage_not_configured");
  return state;
}

function requireBackend(env: NodeJS.ProcessEnv) {
  const mode = consultationStorageMode(env);
  if (mode === "disabled") throw new Error("consultation_storage_disabled");
  if (mode === "unconfigured") throw new Error("consultation_storage_not_configured");
  return mode;
}

function photoMetadata(id: string, photos: NewKitchenPhoto[]): StoredPhoto[] {
  return photos.map((photo) => {
    const photoId = randomUUID();
    return {
      id: photoId,
      contentType: photo.contentType,
      sizeBytes: photo.bytes.byteLength,
      pathname: `consultations/${id}/${photoId}.webp`,
    };
  });
}

export async function saveConsultationEnquiry(
  input: Enquiry,
  photos: NewKitchenPhoto[],
  env: NodeJS.ProcessEnv = process.env,
  submission?: ConsultationSubmission,
) {
  const mode = requireBackend(env);
  const safeSubmission = submission
    ? { ...submission, landingPath: consultationLandingPath(submission.landingPath ?? "") }
    : undefined;
  const id = randomUUID();
  const record = buildConsultation(input, photoMetadata(id, photos), safeSubmission);
  record.id = id;
  const now = new Date(record.createdAt);
  const references = Array.from({ length: 5 }, () => consultationReferenceFor(now));
  const payload = submission ? JSON.stringify({ ...input, oh_hp: "" }) : "";
  if (Buffer.byteLength(JSON.stringify(record)) + Buffer.byteLength(payload) > 200_000) {
    throw new Error("consultation_storage_unavailable");
  }
  if (mode === "redis") {
    return redisSaveKitchenEnquiry(env, record, photos, references, submission, payload, CONSULTATION_REDIS_PREFIX);
  }
  return memorySaveConsultation(memoryFor(env), record, photos, references, safeSubmission, payload);
}

export async function listConsultationEnquiries(env: NodeJS.ProcessEnv = process.env) {
  const mode = requireBackend(env);
  if (mode === "redis") {
    const records = await redisListRecords<StoredConsultation>(env, CONSULTATION_REDIS_PREFIX);
    return records.map(normalizeConsultation);
  }
  return memoryListConsultations(memoryFor(env));
}

export async function getConsultationEnquiry(id: string, env: NodeJS.ProcessEnv = process.env) {
  const mode = requireBackend(env);
  if (mode === "redis") {
    const record = await redisGetRecord<StoredConsultation>(env, id, CONSULTATION_REDIS_PREFIX);
    return record ? normalizeConsultation(record) : null;
  }
  return memoryGetConsultation(memoryFor(env), id);
}

export async function updateConsultationEnquiry(
  id: string,
  update: { status?: LeadStatus; notes?: string },
  env: NodeJS.ProcessEnv = process.env,
) {
  const mode = requireBackend(env);
  const at = new Date().toISOString();
  if (mode === "redis") return redisUpdateRecord(env, id, update, at, CONSULTATION_REDIS_PREFIX);
  return memoryUpdateConsultation(memoryFor(env), id, update, at);
}

export async function readConsultationPhoto(enquiryId: string, photoId: string, env: NodeJS.ProcessEnv = process.env) {
  const mode = requireBackend(env);
  if (mode === "redis") return redisReadStoredPhoto(env, enquiryId, photoId, CONSULTATION_REDIS_PREFIX);
  return memoryReadConsultationPhoto(memoryFor(env), enquiryId, photoId);
}

export async function claimConsultationNotification(
  env: NodeJS.ProcessEnv,
  options: { now: number; onlyId?: string; leaseMs: number; maxAttempts: number; oldest: number },
): Promise<Claim | null> {
  const mode = requireBackend(env);
  const token = randomUUID();
  const leaseUntil = options.now + options.leaseMs;
  if (mode === "redis") {
    return redisClaimKitchenNotification(env, { ...options, token, leaseUntil, prefix: CONSULTATION_REDIS_PREFIX });
  }
  return memoryClaimConsultationNotification(memoryFor(env), { ...options, token, leaseUntil });
}

export async function finishConsultationNotification(env: NodeJS.ProcessEnv, input: Finish) {
  const mode = requireBackend(env);
  if (mode === "redis") return redisFinishKitchenNotification(env, { ...input, prefix: CONSULTATION_REDIS_PREFIX });
  return memoryFinishConsultationNotification(memoryFor(env), input);
}
