import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deleteMedia, readMedia, uploadMedia } from "@/lib/journal/media";

const { put, get, del } = vi.hoisted(() => ({
  put: vi.fn(),
  get: vi.fn(),
  del: vi.fn(),
}));

vi.mock("@vercel/blob", () => ({
  put: (...args: unknown[]) => put(...args),
  get: (...args: unknown[]) => get(...args),
  del: (...args: unknown[]) => del(...args),
}));

describe("Journal blob isolation", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  beforeEach(() => {
    put.mockReset();
    get.mockReset();
    del.mockReset();
    put.mockResolvedValue({});
    get.mockResolvedValue({ stream: null });
    del.mockResolvedValue(undefined);
    vi.stubEnv("KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID", "store_enquiryStaging01");
    vi.stubEnv("BLOB_STORE_ID", "store_journalShouldNotBeUsed");
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_journalstore_secretvalue");
  });

  it("uploads, reads, and deletes Journal images without the enquiry store", async () => {
    const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: "#fff" } }).png().toBuffer();
    const id = await uploadMedia(new File([new Uint8Array(png)], "cover.png", { type: "image/png" }));
    expect(put).toHaveBeenCalledTimes(2);
    for (const call of put.mock.calls) {
      const options = call.at(-1) as Record<string, unknown>;
      expect(options.access).toBe("private");
      expect(options).not.toHaveProperty("storeId");
      expect(options).not.toHaveProperty("oidcToken");
      expect(options).not.toHaveProperty("token");
      expect(String(call[0])).toMatch(/^journal\/.+\/(mobile|full)\.webp$/);
    }
    await deleteMedia(id);
    const deleted = del.mock.calls[0].at(-1) as Record<string, unknown>;
    expect(deleted).not.toHaveProperty("storeId");
    expect(deleted).not.toHaveProperty("oidcToken");
    expect(deleted).not.toHaveProperty("token");
    await readMedia(id, "full");
    const read = get.mock.calls[0].at(-1) as Record<string, unknown>;
    expect(read.access).toBe("private");
    expect(read).not.toHaveProperty("storeId");
    expect(read).not.toHaveProperty("oidcToken");
    expect(read).not.toHaveProperty("token");
  });
});
