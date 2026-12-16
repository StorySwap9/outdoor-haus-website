import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/admin/enquiries/[id]/route";

const admin = vi.hoisted(() => ({ allowed: false }));
const store = vi.hoisted(() => ({ update: vi.fn(async () => undefined) }));

vi.mock("@/lib/journal/auth", () => ({
  isJournalAdmin: async () => admin.allowed,
}));

vi.mock("@/lib/kitchen-store", () => ({
  updateKitchenEnquiry: store.update,
}));

const id = randomUUID();

beforeEach(() => {
  admin.allowed = false;
  store.update.mockClear();
});

function update(origin?: string) {
  const headers = new Headers();
  if (origin) headers.set("origin", origin);
  const form = new FormData();
  form.set("status", "in_review");
  form.set("notes", "Reviewed.");
  return POST(new Request(`https://admin.example/api/admin/enquiries/${id}`, {
    method: "POST",
    headers,
    body: form,
  }), { params: Promise.resolve({ id }) });
}

describe("kitchen enquiry updates", () => {
  it("rejects a signed-in cross-origin update before saving", async () => {
    admin.allowed = true;
    const response = await update("https://other.example");
    expect(response.status).toBe(401);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(store.update).not.toHaveBeenCalled();
  });

  it("rejects a same-origin update when the github session is absent", async () => {
    const response = await update("https://admin.example");
    expect(response.status).toBe(401);
    expect(store.update).not.toHaveBeenCalled();
  });

  it("saves a same-origin update for an approved session", async () => {
    admin.allowed = true;
    const response = await update("https://admin.example");
    expect(response.status).toBe(303);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("location")).toBe(`https://admin.example/admin/enquiries/${id}`);
    expect(store.update).toHaveBeenCalledOnce();
  });
});
