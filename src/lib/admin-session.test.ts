import { describe, expect, it } from "vitest";
import { adminSessionIsValid, adminTokenMatches, createAdminSession, readAdminToken } from "@/lib/admin-session";

describe("admin session", () => {
  it("rejects a short token and accepts a signed session until it expires", () => {
    expect(readAdminToken({ KITCHEN_ADMIN_TOKEN: "short" } as NodeJS.ProcessEnv)).toBeNull();
    const secret = "a-long-random-admin-token";
    const now = 1_700_000_000_000;
    const session = createAdminSession(secret, now);
    expect(adminSessionIsValid(session, secret, now + 1000)).toBe(true);
    expect(adminSessionIsValid(session, secret, now + 13 * 60 * 60 * 1000)).toBe(false);
    expect(adminSessionIsValid(`${session}x`, secret, now + 1000)).toBe(false);
    expect(adminTokenMatches(secret, secret)).toBe(true);
    expect(adminTokenMatches("wrong-token-value", secret)).toBe(false);
  });
});
