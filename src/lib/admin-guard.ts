import { cookies } from "next/headers";
import { ADMIN_COOKIE, adminSessionIsValid, readAdminToken } from "@/lib/admin-session";

export async function currentAdmin() {
  const token = readAdminToken();
  if (!token) return { configured: false as const, authenticated: false as const };
  const jar = await cookies();
  const value = jar.get(ADMIN_COOKIE)?.value;
  return {
    configured: true as const,
    authenticated: adminSessionIsValid(value, token),
  };
}

export function sessionFromRequest(request: Request) {
  const token = readAdminToken();
  if (!token) return false;
  const header = request.headers.get("cookie") ?? "";
  const pair = header
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${ADMIN_COOKIE}=`));
  if (!pair) return false;
  const value = decodeURIComponent(pair.slice(ADMIN_COOKIE.length + 1));
  return adminSessionIsValid(value, token);
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  return origin === new URL(request.url).origin;
}
