import { afterEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/internal/kitchen-notifications/route";
import { createKitchenTestEnv } from "@/lib/kitchen-store";

const secret = "synthetic-worker-secret-with-32-characters";

afterEach(() => {
  vi.unstubAllEnvs();
});

function call(method: "GET" | "POST", authorization?: string) {
  return (method === "GET" ? GET : POST)(new Request("https://staging.example/api/internal/kitchen-notifications", {
    method,
    headers: authorization ? { authorization } : {},
  }));
}

describe("kitchen notification worker", () => {
  it("rejects a missing or short secret", async () => {
    expect((await call("POST")).status).toBe(401);
    vi.stubEnv("KITCHEN_NOTIFICATION_WORKER_SECRET", "too-short");
    expect((await call("GET", "Bearer too-short")).status).toBe(401);
  });

  it("accepts the worker secret or the Vercel cron secret and returns a count", async () => {
    const env = createKitchenTestEnv();
    vi.stubEnv("KITCHEN_STORE_NAMESPACE", String(env.KITCHEN_STORE_NAMESPACE));
    vi.stubEnv("KITCHEN_NOTIFICATION_WORKER_SECRET", secret);
    const worker = await call("POST", `Bearer ${secret}`);
    expect(worker.status).toBe(200);
    expect(await worker.json()).toEqual({ ok: true, processed: 0 });

    vi.stubEnv("KITCHEN_NOTIFICATION_WORKER_SECRET", "");
    vi.stubEnv("CRON_SECRET", secret);
    const cron = await call("GET", `Bearer ${secret}`);
    expect(cron.status).toBe(200);
    expect(await cron.json()).toEqual({ ok: true, processed: 0 });
  });
});
