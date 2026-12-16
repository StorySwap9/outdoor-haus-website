import { connection } from "next/server";
import { NextResponse } from "next/server";
import { githubAdminConfigured, isJournalAdmin } from "@/lib/journal/auth";

const noStore = { "cache-control": "private, no-store" };

export async function currentAdmin() {
  await connection();
  if (!githubAdminConfigured()) return { configured: false as const, authenticated: false as const };
  return {
    configured: true as const,
    authenticated: await isJournalAdmin(),
  };
}

// Access follows the GitHub session only. A legacy oh_admin cookie is ignored.
export async function sessionFromRequest(request: Request) {
  void request.headers.get("cookie");
  return isJournalAdmin();
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  return origin === new URL(request.url).origin;
}

export function adminJson(body: { ok: false; error: string }, status: number) {
  return NextResponse.json(body, { status, headers: noStore });
}

export function adminRedirect(url: URL) {
  const response = NextResponse.redirect(url, 303);
  response.headers.set("cache-control", "private, no-store");
  return response;
}
