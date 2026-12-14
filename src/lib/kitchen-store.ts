import { randomUUID } from "node:crypto";
import {
  buildKitchenEnquiry,
  kitchenLandingPath,
  referenceFor,
  type KitchenEnquiryStatus,
  type KitchenSubmission,
  type NewKitchenPhoto,
  type StoredPhoto,
} from "@/lib/kitchen-record";
import type { KitchenEnquiryInput } from "@/lib/kitchen-enquiry-schema";
import {
  createKitchenMemoryNamespace,
  kitchenMemoryState,
  memoryClaimKitchenNotification,
  memoryFinishKitchenNotification,
  memoryGetKitchenEnquiry,
  memoryListKitchenEnquiries,
  memoryReadKitchenPhoto,
  memorySaveKitchenEnquiry,
  memoryUpdateKitchenEnquiry,
} from "@/lib/kitchen-store-memory";
import {
  kitchenBlobConfigured,
  kitchenRedisConfig,
  redisClaimKitchenNotification,
  redisFinishKitchenNotification,
  redisGetKitchenEnquiry,
  redisListKitchenEnquiries,
  redisReadKitchenPhoto,
  redisSaveKitchenEnquiry,
  redisUpdateKitchenEnquiry,
} from "@/lib/kitchen-store-redis";

export {
  KITCHEN_ENQUIRY_CATEGORY,
  KITCHEN_LEAD_SOURCE,
  KitchenSubmissionConflict,
  kitchenLandingPath,
  type KitchenEnquiryStatus,
  type KitchenFollowUp,
  type KitchenNotificationStatus,
  type KitchenSubmission,
  type NewKitchenPhoto,
  type StoredKitchenEnquiry,
  type StoredPhoto,
} from "@/lib/kitchen-record";

type Claim = { enquiryId: string; attempts: number; payload: string; token: string };
type Finish = { enquiryId: string; token: string; status: "pending" | "retrying" | "failed" | "sent"; dueAt: number; providerId: string; clearPayload: boolean };

export function createKitchenTestEnv(): NodeJS.ProcessEnv {
  return { KITCHEN_STORE_NAMESPACE: createKitchenMemoryNamespace(), NODE_ENV: "test" };
}

export function kitchenStorageMode(env: NodeJS.ProcessEnv = process.env) {
  if (env.KITCHEN_STORE_NAMESPACE && kitchenMemoryState(env.KITCHEN_STORE_NAMESPACE)) return "memory" as const;
  if (kitchenRedisConfig(env) && kitchenBlobConfigured(env)) return "redis" as const;
  if (env.NODE_ENV === "production" || env.VERCEL === "1") return "unconfigured" as const;
  return "memory" as const;
}

function memoryFor(env: NodeJS.ProcessEnv) {
  const state = kitchenMemoryState(env.KITCHEN_STORE_NAMESPACE);
  if (!state) throw new Error("persistent_kitchen_storage_required");
  return state;
}

function requireBackend(env: NodeJS.ProcessEnv) {
  const mode = kitchenStorageMode(env);
  if (mode === "unconfigured") throw new Error("persistent_kitchen_storage_required");
  return mode;
}

function photoMetadata(id: string, photos: NewKitchenPhoto[]): StoredPhoto[] {
  return photos.map((photo) => {
    const photoId = randomUUID();
    return {
      id: photoId,
      contentType: photo.contentType,
      sizeBytes: photo.bytes.byteLength,
      pathname: `kitchen-enquiries/${id}/${photoId}.webp`,
    };
  });
}

export async function saveKitchenEnquiry(
  input: KitchenEnquiryInput,
  photos: NewKitchenPhoto[],
  env: NodeJS.ProcessEnv = process.env,
  submission?: KitchenSubmission,
) {
  const mode = requireBackend(env);
  const safeSubmission = submission
    ? { ...submission, landingPath: kitchenLandingPath(submission.landingPath ?? "") }
    : undefined;
  const id = randomUUID();
  const record = buildKitchenEnquiry(input, photoMetadata(id, photos), safeSubmission);
  record.id = id;
  const now = new Date(record.createdAt);
  const references = Array.from({ length: 5 }, () => referenceFor(now));
  const payload = submission ? JSON.stringify(input) : "";
  if (Buffer.byteLength(JSON.stringify(record)) + Buffer.byteLength(payload) > 200_000) {
    throw new Error("persistent_kitchen_storage_required");
  }
  if (mode === "redis") return redisSaveKitchenEnquiry(env, record, photos, references, submission, payload);
  return memorySaveKitchenEnquiry(memoryFor(env), record, photos, references, submission, payload);
}

export async function listKitchenEnquiries(env: NodeJS.ProcessEnv = process.env) {
  const mode = requireBackend(env);
  if (mode === "redis") return redisListKitchenEnquiries(env);
  return memoryListKitchenEnquiries(memoryFor(env));
}

export async function getKitchenEnquiry(id: string, env: NodeJS.ProcessEnv = process.env) {
  const mode = requireBackend(env);
  if (mode === "redis") return redisGetKitchenEnquiry(env, id);
  return memoryGetKitchenEnquiry(memoryFor(env), id);
}

export async function updateKitchenEnquiry(
  id: string,
  update: { status?: KitchenEnquiryStatus; notes?: string },
  env: NodeJS.ProcessEnv = process.env,
) {
  const mode = requireBackend(env);
  const at = new Date().toISOString();
  if (mode === "redis") return redisUpdateKitchenEnquiry(env, id, update, at);
  return memoryUpdateKitchenEnquiry(memoryFor(env), id, update, at);
}

export async function readKitchenPhoto(enquiryId: string, photoId: string, env: NodeJS.ProcessEnv = process.env) {
  const mode = requireBackend(env);
  if (mode === "redis") return redisReadKitchenPhoto(env, enquiryId, photoId);
  return memoryReadKitchenPhoto(memoryFor(env), enquiryId, photoId);
}

export async function claimKitchenNotification(
  env: NodeJS.ProcessEnv,
  options: { now: number; onlyId?: string; leaseMs: number; maxAttempts: number; oldest: number },
): Promise<Claim | null> {
  const mode = requireBackend(env);
  const token = randomUUID();
  const claim = { ...options, token, leaseUntil: options.now + options.leaseMs };
  if (mode === "redis") return redisClaimKitchenNotification(env, claim);
  return memoryClaimKitchenNotification(memoryFor(env), claim);
}

export async function finishKitchenNotification(env: NodeJS.ProcessEnv, input: Finish) {
  const mode = requireBackend(env);
  if (mode === "redis") return redisFinishKitchenNotification(env, input);
  return memoryFinishKitchenNotification(memoryFor(env), input);
}
