import { del, get, put } from "@vercel/blob";
import { KitchenSubmissionConflict, normalizeKitchenEnquiry, type KitchenEnquiryStatus, type KitchenSubmission, type NewKitchenPhoto, type StoredKitchenEnquiry, type StoredPhoto } from "@/lib/kitchen-record";

export const KITCHEN_REDIS_PREFIX = "outdoor-haus:kitchen:v1:";

const saveScript = `
local prefix = ARGV[1]
local submissionKey = ARGV[2]
local fingerprint = ARGV[3]
local enquiry = cjson.decode(ARGV[4])
local references = cjson.decode(ARGV[5])
local notificationPayload = ARGV[6]
local now = ARGV[7]
if submissionKey ~= "" then
  local existing = redis.call("GET", prefix .. "submission:" .. submissionKey)
  if existing then
    local previous = cjson.decode(existing)
    if previous.fingerprint ~= fingerprint then return cjson.encode({ status = "conflict" }) end
    return cjson.encode({ status = "exists", id = previous.enquiryId, reference = previous.reference })
  end
end
local reference = nil
for _, candidate in ipairs(references) do
  if redis.call("SET", prefix .. "reference:" .. candidate, enquiry.id, "NX") then
    reference = candidate
    break
  end
end
if not reference then return cjson.encode({ status = "reference_exhausted" }) end
enquiry.reference = reference
redis.call("SET", prefix .. "enquiry:" .. enquiry.id, cjson.encode(enquiry))
redis.call("ZADD", prefix .. "enquiries", now, enquiry.id)
if submissionKey ~= "" then
  redis.call("SET", prefix .. "submission:" .. submissionKey, cjson.encode({ fingerprint = fingerprint, enquiryId = enquiry.id, reference = reference }))
  redis.call("SET", prefix .. "notification:" .. enquiry.id, cjson.encode({ status = "pending", attempts = 0, dueAt = tonumber(now), payload = notificationPayload, firstAttemptAt = 0, leaseToken = "", providerId = "" }))
  redis.call("ZADD", prefix .. "notifications", now, enquiry.id)
end
return cjson.encode({ status = "created", id = enquiry.id, reference = reference })
`;

const claimScript = `
local prefix = ARGV[1]
local now = tonumber(ARGV[2])
local maxAttempts = tonumber(ARGV[3])
local oldest = tonumber(ARGV[4])
local onlyId = ARGV[5]
local token = ARGV[6]
local leaseUntil = tonumber(ARGV[7])
local function load(id)
  local raw = redis.call("GET", prefix .. "notification:" .. id)
  if not raw then return nil end
  return cjson.decode(raw)
end
local function save(id, job, score)
  redis.call("SET", prefix .. "notification:" .. id, cjson.encode(job))
  if score then redis.call("ZADD", prefix .. "notifications", score, id) else redis.call("ZREM", prefix .. "notifications", id) end
  local enquiryRaw = redis.call("GET", prefix .. "enquiry:" .. id)
  if enquiryRaw then
    local enquiry = cjson.decode(enquiryRaw)
    enquiry.notificationStatus = job.status
    redis.call("SET", prefix .. "enquiry:" .. id, cjson.encode(enquiry))
  end
end
local due = redis.call("ZRANGEBYSCORE", prefix .. "notifications", "-inf", ARGV[2])
for _, id in ipairs(due) do
  local job = load(id)
  if job and (job.status == "pending" or job.status == "retrying") and tonumber(job.dueAt) <= now then
    local attempts = tonumber(job.attempts) or 0
    local first = tonumber(job.firstAttemptAt) or 0
    if attempts > maxAttempts or (first > 0 and first <= oldest) then
      job.status = "failed"
      job.leaseToken = ""
      job.payload = ""
      save(id, job, nil)
    end
  end
end
local target = nil
if onlyId ~= "" then
  local selected = load(onlyId)
  if selected and (selected.status == "pending" or selected.status == "retrying") and tonumber(selected.dueAt) <= now then target = onlyId end
else
  local nextDue = redis.call("ZRANGEBYSCORE", prefix .. "notifications", "-inf", ARGV[2], "LIMIT", "0", "1")
  target = nextDue[1]
end
if not target then return cjson.encode({ status = "empty" }) end
local job = load(target)
job.attempts = (tonumber(job.attempts) or 0) + 1
job.dueAt = leaseUntil
job.leaseToken = token
if (tonumber(job.firstAttemptAt) or 0) == 0 then job.firstAttemptAt = now end
save(target, job, leaseUntil)
return cjson.encode({ status = "claimed", enquiryId = target, attempts = job.attempts, payload = job.payload or "" })
`;

const finishScript = `
local prefix, id, token, status, providerId = ARGV[1], ARGV[2], ARGV[3], ARGV[4], ARGV[6]
local dueAt = tonumber(ARGV[5])
local raw = redis.call("GET", prefix .. "notification:" .. id)
if not raw then return "0" end
local job = cjson.decode(raw)
if job.leaseToken ~= token then return "0" end
job.status = status
job.dueAt = dueAt
job.leaseToken = ""
job.providerId = providerId
if ARGV[7] == "1" then job.payload = "" end
redis.call("SET", prefix .. "notification:" .. id, cjson.encode(job))
if status == "pending" or status == "retrying" then redis.call("ZADD", prefix .. "notifications", dueAt, id) else redis.call("ZREM", prefix .. "notifications", id) end
local enquiryRaw = redis.call("GET", prefix .. "enquiry:" .. id)
if enquiryRaw then
  local enquiry = cjson.decode(enquiryRaw)
  enquiry.notificationStatus = status
  redis.call("SET", prefix .. "enquiry:" .. id, cjson.encode(enquiry))
end
return "1"
`;

const updateScript = `
local prefix, id, status, notes, at, notesSet = ARGV[1], ARGV[2], ARGV[3], ARGV[4], ARGV[5], ARGV[6]
local raw = redis.call("GET", prefix .. "enquiry:" .. id)
if not raw then return "0" end
local enquiry = cjson.decode(raw)
local follow = { at = at }
if status ~= "" then enquiry.status = status follow.status = status end
if notesSet == "1" then enquiry.notes = notes follow.notes = notes end
if not enquiry.followUps then enquiry.followUps = {} end
table.insert(enquiry.followUps, follow)
while #enquiry.followUps > 100 do table.remove(enquiry.followUps, 1) end
redis.call("SET", prefix .. "enquiry:" .. id, cjson.encode(enquiry))
return "1"
`;

const listScript = `
local ids = redis.call("ZREVRANGE", ARGV[1] .. "enquiries", 0, 499)
local items = {}
for _, id in ipairs(ids) do
  local raw = redis.call("GET", ARGV[1] .. "enquiry:" .. id)
  if raw then table.insert(items, cjson.decode(raw)) end
end
return cjson.encode(items)
`;

export function kitchenRedisConfig(env: NodeJS.ProcessEnv) {
  const url = env.KITCHEN_REDIS_REST_URL?.trim() ?? "";
  const token = env.KITCHEN_REDIS_REST_TOKEN?.trim() ?? "";
  if (!url.startsWith("https://") || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

export function kitchenBlobToken(env: NodeJS.ProcessEnv) {
  const token = env.KITCHEN_BLOB_READ_WRITE_TOKEN?.trim() ?? "";
  return token || null;
}

export function kitchenSaveCommand(args: string[]) {
  return ["EVAL", saveScript, "0", ...args];
}

async function command<T>(env: NodeJS.ProcessEnv, args: (string | number)[]): Promise<T> {
  const config = kitchenRedisConfig(env);
  if (!config) throw new Error("persistent_kitchen_storage_required");
  const response = await fetch(config.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(args.map(String)),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const body = await response.json().catch(() => null) as { error?: string; result?: T } | null;
  if (!response.ok || !body || body.error || !Object.hasOwn(body, "result")) {
    console.error("[kitchen-enquiry] redis_failed", { status: response.status });
    throw new Error("persistent_kitchen_storage_required");
  }
  return body.result as T;
}

function parseScript<T>(value: string): T {
  return JSON.parse(value) as T;
}

async function discardPhotos(token: string, pathnames: string[], logScope: string) {
  if (pathnames.length === 0) return;
  try {
    await del(pathnames, { token, abortSignal: AbortSignal.timeout(8000) });
  } catch {
    console.warn(`[${logScope}] photo_cleanup_needs_retry`, { count: pathnames.length });
  }
}

type PrivateRecord = { id: string; createdAt: string; reference: string; photos: StoredPhoto[] };

export function uploadsDiscardedAfterSave(status: string) {
  return status !== "created";
}

export async function redisSaveKitchenEnquiry<T extends PrivateRecord>(
  env: NodeJS.ProcessEnv,
  record: T,
  photos: NewKitchenPhoto[],
  references: string[],
  submission?: KitchenSubmission,
  payload = "",
  prefix = KITCHEN_REDIS_PREFIX,
) {
  const token = kitchenBlobToken(env);
  if (!token) throw new Error("persistent_kitchen_storage_required");
  const uploaded: string[] = [];
  const logScope = prefix === KITCHEN_REDIS_PREFIX ? "kitchen-enquiry" : "consultation";
  try {
    for (let index = 0; index < record.photos.length; index += 1) {
      const photo = record.photos[index];
      const bytes = photos[index]?.bytes;
      if (!photo || !bytes) throw new Error("persistent_kitchen_storage_required");
      await put(photo.pathname, Buffer.from(bytes), {
        access: "private",
        token,
        contentType: photo.contentType,
        addRandomSuffix: false,
        cacheControlMaxAge: 60,
        abortSignal: AbortSignal.timeout(8000),
      });
      uploaded.push(photo.pathname);
    }
    const raw = await command<string>(env, kitchenSaveCommand([
      prefix,
      submission?.key ?? "",
      submission?.fingerprint ?? "",
      JSON.stringify(record),
      JSON.stringify(references),
      payload,
      String(Date.parse(record.createdAt)),
    ]));
    const result = parseScript<{ status: string; id?: string; reference?: string }>(raw);
    if (uploadsDiscardedAfterSave(result.status)) await discardPhotos(token, uploaded, logScope);
    if (result.status === "conflict") throw new KitchenSubmissionConflict();
    if ((result.status === "created" || result.status === "exists") && result.id && result.reference) {
      return { id: result.id, reference: result.reference };
    }
    throw new Error("persistent_kitchen_storage_required");
  } catch (error) {
    if (!(error instanceof KitchenSubmissionConflict)) await discardPhotos(token, uploaded, logScope);
    throw error;
  }
}

export async function redisListRecords<T>(env: NodeJS.ProcessEnv, prefix = KITCHEN_REDIS_PREFIX) {
  const raw = await command<string>(env, ["EVAL", listScript, "0", prefix]);
  return parseScript<T[]>(raw);
}

export async function redisListKitchenEnquiries(env: NodeJS.ProcessEnv, prefix = KITCHEN_REDIS_PREFIX) {
  const records = await redisListRecords<StoredKitchenEnquiry>(env, prefix);
  return records.map(normalizeKitchenEnquiry);
}

export async function redisGetRecord<T>(env: NodeJS.ProcessEnv, id: string, prefix = KITCHEN_REDIS_PREFIX) {
  const raw = await command<string | null>(env, ["GET", `${prefix}enquiry:${id}`]);
  if (!raw) return null;
  return JSON.parse(raw) as T;
}

export async function redisGetKitchenEnquiry(env: NodeJS.ProcessEnv, id: string, prefix = KITCHEN_REDIS_PREFIX) {
  const record = await redisGetRecord<StoredKitchenEnquiry>(env, id, prefix);
  return record ? normalizeKitchenEnquiry(record) : null;
}

export async function redisUpdateRecord(
  env: NodeJS.ProcessEnv,
  id: string,
  update: { status?: string; notes?: string },
  at: string,
  prefix = KITCHEN_REDIS_PREFIX,
) {
  const result = await command<string>(env, ["EVAL", updateScript, "0", prefix, id, update.status ?? "", update.notes ?? "", at, update.notes === undefined ? "0" : "1"]);
  return result === "1";
}

export async function redisUpdateKitchenEnquiry(
  env: NodeJS.ProcessEnv,
  id: string,
  update: { status?: KitchenEnquiryStatus; notes?: string },
  at: string,
  prefix = KITCHEN_REDIS_PREFIX,
) {
  await redisUpdateRecord(env, id, update, at, prefix);
}

export async function redisReadStoredPhoto(env: NodeJS.ProcessEnv, enquiryId: string, photoId: string, prefix = KITCHEN_REDIS_PREFIX) {
  const record = await redisGetRecord<{ photos?: { id: string; contentType: string; pathname: string }[] }>(env, enquiryId, prefix);
  const photo = record?.photos?.find((item) => item.id === photoId);
  const token = kitchenBlobToken(env);
  if (!photo || !token) return null;
  const result = await get(photo.pathname, { access: "private", token, abortSignal: AbortSignal.timeout(8000) });
  if (!result?.stream) return null;
  return { bytes: new Uint8Array(await new Response(result.stream).arrayBuffer()), contentType: photo.contentType };
}

export async function redisReadKitchenPhoto(env: NodeJS.ProcessEnv, enquiryId: string, photoId: string, prefix = KITCHEN_REDIS_PREFIX) {
  return redisReadStoredPhoto(env, enquiryId, photoId, prefix);
}

export async function redisClaimKitchenNotification(
  env: NodeJS.ProcessEnv,
  options: { now: number; onlyId?: string; token: string; leaseUntil: number; maxAttempts: number; oldest: number; prefix?: string },
) {
  const raw = await command<string>(env, [
    "EVAL", claimScript, "0", options.prefix ?? KITCHEN_REDIS_PREFIX, options.now, options.maxAttempts, options.oldest,
    options.onlyId ?? "", options.token, options.leaseUntil,
  ]);
  const result = parseScript<{ status: string; enquiryId?: string; attempts?: number; payload?: string }>(raw);
  if (result.status !== "claimed" || !result.enquiryId) return null;
  return {
    enquiryId: result.enquiryId,
    attempts: Number(result.attempts ?? 0),
    payload: result.payload ?? "",
    token: options.token,
  };
}

export async function redisFinishKitchenNotification(
  env: NodeJS.ProcessEnv,
  input: { enquiryId: string; token: string; status: "pending" | "retrying" | "failed" | "sent"; dueAt: number; providerId: string; clearPayload: boolean; prefix?: string },
) {
  const result = await command<string>(env, [
    "EVAL", finishScript, "0", input.prefix ?? KITCHEN_REDIS_PREFIX, input.enquiryId, input.token, input.status,
    input.dueAt, input.providerId, input.clearPayload ? "1" : "0",
  ]);
  return result === "1";
}

export const kitchenRedisScripts = { saveScript, claimScript, finishScript };
