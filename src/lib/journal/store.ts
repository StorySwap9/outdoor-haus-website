import { createHash, randomUUID } from "node:crypto";
import { cache } from "react";
import { connection } from "next/server";
import { readUpstashConfig } from "@/lib/rate-limit";
import { defaultCategories, isPublic, type Article, type ArticleInput, type GalleryImage } from "./schema";

type Journal = { articles: Article[]; categories: string[]; retiredSlugs?: string[] };
const key = "outdoor-haus:journal:v1";
const empty = (): Journal => ({ articles: [], categories: [...defaultCategories] });

export class JournalError extends Error {}
export class JournalStorageError extends Error {}

function storageFailure(status: number, command: string, providerError: unknown) {
  const reason = typeof providerError === "string" ? providerError : "";
  const denied = status === 401 || status === 403 || /read.?only|wrongpass|noauth|noperm|not allowed|permission/i.test(reason);
  console.error("[journal] Redis command failed", { status, command, denied });
  return new JournalStorageError(denied
    ? "Upstash denied the request. Check that the preview token belongs to this database and has write access."
    : `Upstash could not complete the ${command} operation (HTTP ${status}).`);
}

export async function journalRedis<T>(command: (string | number)[]): Promise<T> {
  const config = readUpstashConfig();
  if (!config) throw new Error("Journal storage is not configured");
  const response = await fetch(config.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command.map(String)),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const result = await response.json().catch(() => null) as { error?: string; result: T } | null;
  if (!response.ok || !result || result.error || !Object.hasOwn(result, "result")) {
    throw storageFailure(response.status, String(command[0]), result?.error);
  }
  return result.result;
}

async function snapshot() {
  const raw = await journalRedis<string | null>(["GET", key]);
  return { raw, data: raw ? JSON.parse(raw) as Journal : empty() };
}

export async function readJournal() {
  return (await snapshot()).data;
}

export async function readPublicJournal() {
  if (!readUpstashConfig()) return empty();
  const journal = await readJournal();
  return { ...journal, articles: journal.articles.filter((article) => isPublic(article)) };
}

export const publicJournal = cache(async () => {
  await connection();
  return readPublicJournal();
});

export async function mutateJournal(change: (journal: Journal) => void) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { raw, data } = await snapshot();
    const previousCovers = data.articles.flatMap((article) => article.cover && !article.coverInBlob ? [article.cover] : []);
    change(data);
    const removed = previousCovers.filter((id) => !data.articles.some((article) => article.cover === id));
    const next = JSON.stringify(data);
    if (Buffer.byteLength(next) > 1_500_000) throw new JournalError("Journal content storage limit reached.");
    if (raw === null) {
      // Initialize an empty database without overwriting a concurrent first write.
      if (await journalRedis<"OK" | null>(["SET", key, next, "NX"]) === "OK") return;
      continue;
    }
    const keys = [key, ...removed.map(coverKey)];
    const saved = await journalRedis<number>([
      "EVAL",
      `local old=redis.call('GET',KEYS[1])
       if (old or '')~=ARGV[1] then return 0 end
       redis.call('SET',KEYS[1],ARGV[2])
       for i=2,#KEYS do redis.call('DEL',KEYS[i]) end
       return 1`,
      keys.length, ...keys, raw ?? "", next,
    ]);
    if (saved === 1) return;
  }
  throw new JournalError("The journal changed. Reload and try again.");
}

export function contentFingerprint(body: string) {
  return createHash("sha256").update(body.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()).digest("hex");
}

export function writeArticle(journal: Journal, input: ArticleInput, options: {
  id?: string;
  revision?: number;
  status: Article["status"];
  publicationDate: string | null;
  cover?: string | null;
  coverInBlob?: boolean;
  gallery?: GalleryImage[];
}) {
  const current = journal.articles.find((article) => article.id === options.id);
  if (options.id && (!current || options.revision !== current.revision)) {
    throw new JournalError("This article changed. Reload and try again.");
  }
  if (!journal.categories.includes(input.category)) throw new JournalError("Unknown category.");
  if (current?.redirects.includes(input.slug) || journal.retiredSlugs?.includes(input.slug) || journal.articles.some((article) => article.id !== options.id &&
    (article.slug === input.slug || article.redirects.includes(input.slug)))) {
    throw new JournalError("This slug is already in use.");
  }
  const fingerprint = contentFingerprint(input.body);
  if (journal.articles.some((article) => article.id !== options.id && contentFingerprint(article.body) === fingerprint)) {
    throw new JournalError("An article already contains this body.");
  }
  if (!current && journal.articles.length >= 500) throw new JournalError("Journal article limit reached.");
  const redirects = [...(current?.redirects ?? [])];
  if (current && current.slug !== input.slug && (isPublic(current) || current.wasPublic)) {
    redirects.push(current.slug);
  }
  const article: Article = {
    ...input,
    id: current?.id ?? randomUUID(),
    revision: (current?.revision ?? 0) + 1,
    updatedAt: new Date().toISOString(),
    publicationDate: options.publicationDate,
    firstPublishedAt: current?.firstPublishedAt ?? (current && isPublic(current) ? current.publicationDate : null),
    status: options.status,
    cover: options.cover === undefined ? current?.cover ?? null : options.cover,
    coverInBlob: options.coverInBlob ?? current?.coverInBlob,
    gallery: options.gallery ?? current?.gallery,
    redirects,
    wasPublic: current?.slug === input.slug && (current.wasPublic || isPublic(current)),
  };
  journal.articles = journal.articles.filter((item) => item.id !== article.id);
  journal.articles.push(article);
  return article;
}

export function coverKey(id: string) {
  return `${key}:cover:${id}`;
}
