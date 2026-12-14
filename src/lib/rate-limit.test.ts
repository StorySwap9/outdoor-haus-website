import { afterEach, describe, expect, it, vi } from "vitest";
import { limitEnquiry, readUpstashConfig } from "@/lib/rate-limit";

const request = new Request("http://localhost/api/enquiry", {
  headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("limitEnquiry", () => {
  it("rejects production traffic when Upstash is not configured", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await limitEnquiry(request, fetch, { NODE_ENV: "production" });
    expect(result).toEqual({ ok: false, reason: "unconfigured" });
    errorSpy.mockRestore();
  });

  it("does not apply an in-memory limit outside production", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const result = await limitEnquiry(request, fetch, { NODE_ENV: "development" });
    expect(result).toEqual({ ok: true, skipped: true });
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it("allows a request under the Upstash limit", async () => {
    const fetchImpl = vi.fn(
      async () => new Response(JSON.stringify([{ result: 1 }, { result: 1 }]), { status: 200 }),
    );
    const result = await limitEnquiry(request, fetchImpl, upstashEnv());
    expect(result).toEqual({ ok: true });
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe("https://example.upstash.io/pipeline");
    expect(JSON.parse(String(init?.body))[0][0]).toBe("INCR");
    expect(String(init?.headers && (init.headers as Record<string, string>).Authorization)).toBe(
      "Bearer test-token",
    );
  });

  it("limits the sixth request in the window", async () => {
    const fetchImpl = vi.fn(
      async () => new Response(JSON.stringify([{ result: 6 }]), { status: 200 }),
    );
    const result = await limitEnquiry(request, fetchImpl, upstashEnv());
    expect(result).toEqual({ ok: false, reason: "limited", retryAfter: 600 });
  });

  it("fails closed when Upstash is unavailable", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchImpl = vi.fn(async () => {
      throw new Error("network down");
    });
    const result = await limitEnquiry(request, fetchImpl, upstashEnv());
    expect(result).toEqual({ ok: false, reason: "unavailable" });
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain("test-token");
    errorSpy.mockRestore();
  });

  it("keeps consultation limits on their own key", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify([{ result: 1 }, { result: 1 }]), { status: 200 }));
    await limitEnquiry(request, fetchImpl, upstashEnv(), "consultation");
    const key = String(JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body))[0][1]);
    expect(key.startsWith("consultation:")).toBe(true);
  });
});

function upstashEnv(): NodeJS.ProcessEnv {
  return {
    NODE_ENV: "production",
    UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
    UPSTASH_REDIS_REST_TOKEN: "test-token",
  };
}

describe("preview Redis isolation", () => {
  it("uses only the isolated pair in Preview and preserves production settings", () => {
    const env = {
      ...upstashEnv(),
      JOURNAL_PREVIEW_REDIS_URL: "https://preview.upstash.io",
      JOURNAL_PREVIEW_REDIS_TOKEN: "preview-fixture",
    };
    expect(readUpstashConfig({ ...env, VERCEL_ENV: "preview" })).toEqual({
      url: "https://preview.upstash.io", token: "preview-fixture",
    });
    expect(readUpstashConfig({ ...env, VERCEL_ENV: "production" })?.url).toBe("https://example.upstash.io");
    expect(readUpstashConfig({ ...env, VERCEL_ENV: "preview", JOURNAL_PREVIEW_REDIS_TOKEN: "" })).toBeNull();
  });
});
