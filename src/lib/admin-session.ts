import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "oh_admin";
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

export function readAdminToken(env: NodeJS.ProcessEnv = process.env) {
  const token = env.KITCHEN_ADMIN_TOKEN?.trim() ?? "";
  if (token.length < 16) return null;
  return token;
}

function sign(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createAdminSession(secret: string, now = Date.now()) {
  const payload = `v1.${now + MAX_AGE_MS}`;
  return `${payload}.${sign(payload, secret)}`;
}

export function adminSessionIsValid(value: string | undefined, secret: string, now = Date.now()) {
  if (!value) return false;
  const parts = value.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return false;
  const payload = `${parts[0]}.${parts[1]}`;
  const expected = sign(payload, secret);
  const actual = Buffer.from(parts[2]);
  const comparison = Buffer.from(expected);
  if (actual.length !== comparison.length || !timingSafeEqual(actual, comparison)) return false;
  const expiry = Number(parts[1]);
  return Number.isFinite(expiry) && expiry > now;
}

export function adminTokenMatches(provided: string, secret: string) {
  const actual = createHash("sha256").update(provided).digest();
  const expected = createHash("sha256").update(secret).digest();
  return timingSafeEqual(actual, expected);
}

export function adminCookieOptions(maxAgeSeconds = MAX_AGE_MS / 1000) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}
