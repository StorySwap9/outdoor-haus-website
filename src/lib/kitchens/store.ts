import "server-only";
import { journalRedis } from "@/lib/journal/store";
import type { Quote } from "./configuration";

const index = "outdoor-haus:{kitchen-enquiries}:v1:index";
const key = (reference: string) => `outdoor-haus:{kitchen-enquiries}:v1:${reference}`;
export const statuses = ["New", "In review", "Quoted", "Closed"] as const;
export const referencePattern = /^OHK-[0-9a-f]{32}$/;

export type KitchenEnquiry = Omit<Quote, "oh_hp" | "requestId"> & {
  reference: string;
  submittedAt: string;
  photoCount: number;
  summary: readonly (readonly [string, string])[];
};

export async function saveKitchenEnquiry(record: KitchenEnquiry, photos: Buffer[], fingerprint: string) {
  return journalRedis<number>([
    "EVAL",
    `local existing=redis.call('HGET',KEYS[1],'fingerprint')
     if existing then if existing==ARGV[3] then return 0 else return -1 end end
     redis.call('HSET',KEYS[1],'record',ARGV[1],'fingerprint',ARGV[3])
     for i=4,#ARGV do redis.call('HSET',KEYS[1],'photo:' .. (i-4),ARGV[i]) end
     redis.call('ZADD',KEYS[2],ARGV[2],KEYS[1])
     return 1`,
    2, key(record.reference), index, JSON.stringify(record), Date.parse(record.submittedAt), fingerprint,
    ...photos.map((photo) => photo.toString("base64")),
  ]);
}

export async function listKitchenEnquiries(offset: number) {
  const keys = await journalRedis<string[]>(["ZREVRANGE", index, offset, offset + 24]);
  return Promise.all(keys.map((entry) => readKitchenEnquiry(entry.slice(entry.lastIndexOf(":") + 1))));
}

export async function readKitchenEnquiry(reference: string) {
  if (!referencePattern.test(reference)) return null;
  const [raw, status, notes] = await journalRedis<(string | null)[]>(["HMGET", key(reference), "record", "status", "notes"]);
  return raw ? { record: JSON.parse(raw) as KitchenEnquiry, status: status ?? "New", notes: notes ?? "" } : null;
}

export async function readKitchenPhoto(reference: string, photo: string) {
  if (!referencePattern.test(reference) || !/^[0-2]$/.test(photo)) return null;
  const raw = await journalRedis<string | null>(["HGET", key(reference), `photo:${photo}`]);
  return raw ? Buffer.from(raw, "base64") : null;
}

export async function updateKitchenEnquiry(reference: string, status: typeof statuses[number], notes: string) {
  if (!referencePattern.test(reference)) return false;
  return (await journalRedis<number>([
    "EVAL",
    `if redis.call('HEXISTS',KEYS[1],'record')==0 then return 0 end
     redis.call('HSET',KEYS[1],'status',ARGV[1],'notes',ARGV[2])
     return 1`,
    1, key(reference), status, notes,
  ])) === 1;
}
