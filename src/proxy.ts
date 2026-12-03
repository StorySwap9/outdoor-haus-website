import { NextResponse, type NextRequest } from "next/server";
import { slugSchema } from "@/lib/journal/schema";
import { readPublicJournal } from "@/lib/journal/store";

export async function proxy(request: NextRequest) {
  const slug = request.nextUrl.pathname.split("/").at(-1) ?? "";
  const missing = () => {
    const path = request.nextUrl.clone();
    path.pathname = "/journal-article-not-found";
    path.search = "";
    return NextResponse.rewrite(path, { headers: { "X-Robots-Tag": "noindex", "Cache-Control": "no-store" } });
  };
  if (!slugSchema.safeParse(slug).success) return missing();

  // Redirect before streaming starts so crawlers and browsers receive an HTTP 308.
  let articles;
  try {
    ({ articles } = await readPublicJournal());
  } catch {
    return new NextResponse("The Journal is temporarily unavailable.", {
      status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "60" },
    });
  }
  const article = articles.find((entry) => entry.slug === slug || entry.redirects.includes(slug));
  if (!article) return missing();
  if (article.slug === slug) return NextResponse.next();
  const destination = request.nextUrl.clone();
  destination.pathname = `/journal/${article.slug}`;
  return NextResponse.redirect(destination, { status: 308, headers: { "Cache-Control": "no-store" } });
}

export const config = { matcher: "/journal/:slug" };
