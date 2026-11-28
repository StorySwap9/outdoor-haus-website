import { isJournalAdmin } from "@/lib/journal/auth";
import { isPublic } from "@/lib/journal/schema";
import { coverKey, journalRedis, readJournal } from "@/lib/journal/store";

export async function GET(request: Request, context: RouteContext<"/api/journal/covers/[id]">) {
  const { id } = await context.params;
  if (!/^[a-f0-9-]{36}$/.test(id)) return new Response(null, { status: 404 });
  const { articles } = await readJournal();
  const article = articles.find((entry) => entry.cover === id);
  if (!article || (!isPublic(article) && !await isJournalAdmin())) return new Response(null, { status: 404 });
  const stored = await journalRedis<string | null>(["GET", coverKey(id)]);
  if (!stored) return new Response(null, { status: 404 });
  const variants = JSON.parse(stored) as { mobile: string; full: string };
  const image = new URL(request.url).searchParams.get("size") === "small" ? variants.mobile : variants.full;
  return new Response(new Uint8Array(Buffer.from(image, "base64")), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
