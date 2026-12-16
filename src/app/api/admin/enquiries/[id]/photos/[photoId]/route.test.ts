import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/admin/enquiries/[id]/photos/[photoId]/route";

const admin = vi.hoisted(() => ({ allowed: false }));
const store = vi.hoisted(() => ({ read: vi.fn(async () => null) }));

vi.mock("@/lib/journal/auth", () => ({
  isJournalAdmin: async () => admin.allowed,
}));

vi.mock("@/lib/kitchen-store", () => ({
  readKitchenPhoto: store.read,
}));

const id = randomUUID();
const photoId = randomUUID();

beforeEach(() => {
  admin.allowed = false;
  store.read.mockClear();
});

function open(cookie?: string) {
  const headers = new Headers();
  if (cookie) headers.set("cookie", cookie);
  return GET(new Request("https://admin.example/photo", { headers }), {
    params: Promise.resolve({ id, photoId }),
  });
}

describe("kitchen photograph access", () => {
  it("returns nothing for an anonymous request or a legacy shared-token cookie", async () => {
    for (const cookie of [undefined, "oh_admin=v1.9999999999999.forged", `oh_admin=${"a".repeat(40)}`]) {
      const response = await open(cookie);
      expect(response.status).toBe(401);
      expect(response.headers.get("cache-control")).toContain("no-store");
      expect((await response.arrayBuffer()).byteLength).toBe(0);
    }
    expect(store.read).not.toHaveBeenCalled();
  });

  it("does not read storage until the github session is approved", async () => {
    admin.allowed = true;
    const response = await open();
    expect(response.status).toBe(404);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(store.read).toHaveBeenCalledWith(id, photoId);
  });
});
