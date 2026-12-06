import { NextResponse } from "next/server";
import { limitEnquiry } from "@/lib/rate-limit";
import { sameOrigin } from "@/lib/admin-guard";
import {
  ADMIN_COOKIE,
  adminCookieOptions,
  adminTokenMatches,
  createAdminSession,
  readAdminToken,
} from "@/lib/admin-session";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  const token = readAdminToken();
  if (!token) return NextResponse.json({ ok: false, error: "not_configured" }, { status: 404 });

  const form = await request.formData();
  const destination = new URL("/admin/enquiries", request.url);

  if (form.get("intent") === "logout") {
    const response = NextResponse.redirect(destination, 303);
    response.cookies.set(ADMIN_COOKIE, "", { ...adminCookieOptions(), maxAge: 0 });
    return response;
  }

  const limit = await limitEnquiry(request, fetch, process.env, "kitchen-admin");
  if (!limit.ok) {
    if (limit.reason === "limited") {
      return NextResponse.json({ ok: false }, { status: 429, headers: { "retry-after": String(limit.retryAfter) } });
    }
    return NextResponse.json({ ok: false }, { status: 503 });
  }

  const provided = String(form.get("token") ?? "");
  if (!adminTokenMatches(provided, token)) {
    destination.searchParams.set("error", "1");
    return NextResponse.redirect(destination, 303);
  }

  const response = NextResponse.redirect(destination, 303);
  response.cookies.set(ADMIN_COOKIE, createAdminSession(token), adminCookieOptions());
  return response;
}
