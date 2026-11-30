import { isJournalAdmin } from "@/lib/journal/auth";
import { readMedia } from "@/lib/journal/media";
import { isPublic } from "@/lib/journal/schema";
import { coverKey, journalRedis, readJournal } from "@/lib/journal/store";

function unavailable(status: 404 | 503) {
  return new Response(null, { status, headers: {
    "Cache-Control": "private, no-store",
    ...(status === 503 ? { "Retry-After": "60" } : {}),
  } });
}

export async function GET(request: Request, context: RouteContext<"/api/journal/covers/[id]">) {
  const { id } = await context.params;
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)) return unavailable(404);
  try {
    const { articles } = await readJournal();
    const article = articles.find((entry) => entry.cover === id || entry.gallery?.some((image) => image.id === id));
    if (!article) return unavailable(404);
    const visible = isPublic(article);
    if (!visible && !await isJournalAdmin()) return unavailable(404);
    const variant = new URL(request.url).searchParams.get("size") === "small" ? "mobile" : "full";
    const headers = new Headers({
      "Content-Type": "image/webp",
      "Cache-Control": visible ? "public, max-age=0, must-revalidate" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });
    if (visible) {
      const etag = `"${id}-${variant}"`;
      headers.set("ETag", etag);
      if (request.headers.get("if-none-match")?.split(",").some((value) => value.trim().replace(/^W\//, "") === etag)) {
        return new Response(null, { status: 304, headers });
      }
    }
    if (article.cover === id && !article.coverInBlob) {
      const stored = await journalRedis<string | null>(["GET", coverKey(id)]);
      if (!stored) return unavailable(503);
      const variants = JSON.parse(stored) as Record<typeof variant, string>;
      return new Response(new Uint8Array(Buffer.from(variants[variant], "base64")), { headers });
    }
    const stream = await readMedia(id, variant);
    return stream ? new Response(stream, { headers }) : unavailable(503);
  } catch {
    return unavailable(503);
  }
}
