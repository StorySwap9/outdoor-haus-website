import { createHash, timingSafeEqual } from "node:crypto";
import { articleInput } from "@/lib/journal/schema";
import { journalRedis, JournalError, mutateJournal, writeArticle } from "@/lib/journal/store";

const maxBytes = 48_000;

function reply(status: number, body: object, headers?: HeadersInit) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

export async function POST(request: Request) {
  const secret = process.env.JOURNAL_INGEST_TOKEN;
  if (!secret || secret.length < 32) return reply(503, { error: "not_configured" });
  if (!timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`))) {
    return reply(401, { error: "unauthorized" });
  }
  try {
    const bucket = Math.floor(Date.now() / 60_000);
    const count = await journalRedis<number>(["EVAL",
      "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],60) end; return n",
      1, `outdoor-haus:journal:ingest:${bucket}`]);
    if (count > 10) return reply(429, { error: "rate_limited" }, { "Retry-After": "60" });
    if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
      return reply(415, { error: "json_required" });
    }
    if (Number(request.headers.get("content-length")) > maxBytes) return reply(413, { error: "too_large" });
    const reader = request.body?.getReader();
    if (!reader) return reply(400, { error: "invalid_json" });
    const chunks: Uint8Array[] = [];
    let length = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) {
        await reader.cancel();
        return reply(413, { error: "too_large" });
      }
      chunks.push(value);
    }
    let payload: unknown;
    try {
      payload = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      return reply(400, { error: "invalid_json" });
    }
    const parsed = articleInput.safeParse(payload);
    if (!parsed.success) return reply(422, { error: "validation", fields: parsed.error.flatten().fieldErrors });

    await mutateJournal((journal) => {
      writeArticle(journal, parsed.data, { status: "draft", publicationDate: null });
    });
    return reply(201, { slug: parsed.data.slug, status: "draft" });
  } catch (error) {
    if (error instanceof JournalError) return reply(409, { error: "conflict", message: error.message });
    return reply(503, { error: "storage_unavailable" });
  }
}
