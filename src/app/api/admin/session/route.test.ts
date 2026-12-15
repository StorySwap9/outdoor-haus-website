import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/admin/session/route";
import { ADMIN_COOKIE, adminCookieOptions } from "@/lib/admin-session";

const secret = "synthetic-admin-token";
const pageOrigin = "https://admin.example";

afterEach(() => {
  vi.unstubAllEnvs();
});

function sessionRequest(fields: Record<string, string>, origin?: string) {
  const headers = new Headers({ "content-type": "application/x-www-form-urlencoded" });
  if (origin !== undefined) headers.set("origin", origin);
  return POST(new Request(`${pageOrigin}/api/admin/session`, {
    method: "POST",
    headers,
    body: new URLSearchParams(fields),
  }));
}

function isolateSessionEnv() {
  vi.stubEnv("KITCHEN_ADMIN_TOKEN", secret);
  vi.stubEnv("VERCEL_TARGET_ENV", "");
  vi.stubEnv("VERCEL_ENV", "");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  vi.stubEnv("RATELIMIT_KV_REST_API_URL", "");
  vi.stubEnv("RATELIMIT_KV_REST_API_TOKEN", "");
  vi.stubEnv("JOURNAL_PREVIEW_REDIS_URL", "");
  vi.stubEnv("JOURNAL_PREVIEW_REDIS_TOKEN", "");
}

describe("admin session route", () => {
  it("rejects missing, null, and cross-origin requests before reading the token", async () => {
    vi.stubEnv("KITCHEN_ADMIN_TOKEN", "");
    for (const origin of [undefined, "null", "https://other.example"] as const) {
      const response = await sessionRequest({ token: secret, intent: "logout" }, origin);
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ ok: false, error: "forbidden" });
      expect(response.headers.getSetCookie()).toEqual([]);
    }
  });

  it("keeps the existing session cookie when a same-origin token matches", async () => {
    isolateSessionEnv();
    const response = await sessionRequest({ token: secret }, pageOrigin);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`${pageOrigin}/admin/enquiries`);

    const cookie = response.headers.get("set-cookie") ?? "";
    const options = adminCookieOptions();
    expect(cookie.startsWith(`${ADMIN_COOKIE}=`)).toBe(true);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=lax");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain(`Max-Age=${options.maxAge}`);
    expect(cookie.includes("Secure")).toBe(options.secure);
  });

  it("redirects a same-origin sign-in with the wrong token and does not start a session", async () => {
    isolateSessionEnv();
    const response = await sessionRequest({ token: "wrong-admin-token" }, pageOrigin);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`${pageOrigin}/admin/enquiries?error=1`);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("clears the session cookie for a same-origin sign-out", async () => {
    isolateSessionEnv();
    const response = await sessionRequest({ intent: "logout" }, pageOrigin);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`${pageOrigin}/admin/enquiries`);
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie.startsWith(`${ADMIN_COOKIE}=`)).toBe(true);
    expect(cookie).toContain("Max-Age=0");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=lax");
  });
});
