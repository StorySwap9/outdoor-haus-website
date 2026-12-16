import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { sameOrigin } from "@/lib/admin-guard";

function request(origin?: string) {
  const headers = new Headers();
  if (origin !== undefined) headers.set("origin", origin);
  return new Request("https://admin.example/api/admin/session", { method: "POST", headers });
}

describe("same-origin admin check", () => {
  it("rejects a missing origin", () => {
    expect(sameOrigin(request())).toBe(false);
  });

  it("rejects a null origin", () => {
    expect(sameOrigin(request("null"))).toBe(false);
  });

  it("rejects a cross-origin origin", () => {
    expect(sameOrigin(request("https://other.example"))).toBe(false);
  });

  it("accepts the request URL origin only", () => {
    expect(sameOrigin(request("https://admin.example"))).toBe(true);
    expect(sameOrigin(request("https://admin.example:443"))).toBe(false);
    expect(sameOrigin(request("http://admin.example"))).toBe(false);
  });
});

describe("retired shared token", () => {
  it("no longer has a sign-in route or cookie signer", () => {
    expect(existsSync(resolve("src/app/api/admin/session/route.ts"))).toBe(false);
    expect(existsSync(resolve("src/lib/admin-session.ts"))).toBe(false);
  });
});
