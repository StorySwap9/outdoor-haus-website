import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deleteMedia, readMedia, uploadMedia } from "@/lib/journal/media";

const { put, get, del, getVercelOidcToken } = vi.hoisted(() => ({
  put: vi.fn(),
  get: vi.fn(),
  del: vi.fn(),
  getVercelOidcToken: vi.fn(),
}));

vi.mock("@vercel/blob", () => ({
  put: (...args: unknown[]) => put(...args),
  get: (...args: unknown[]) => get(...args),
  del: (...args: unknown[]) => del(...args),
}));

vi.mock("@vercel/oidc", () => ({
  getVercelOidcToken: () => getVercelOidcToken(),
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
    getVercelOidcToken.mockReset();
    getVercelOidcToken.mockResolvedValue("vercel-oidc-test-token");
    vi.stubEnv("KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID", "store_enquiryStaging01");
    vi.stubEnv("JOURNAL_BLOB_READ_WRITE_TOKEN_STORE_ID", "store_journalStaging01");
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
    expect(getVercelOidcToken).not.toHaveBeenCalled();
  });

  it("keeps production and ordinary Preview on the current Blob options", async () => {
    const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: "#fff" } }).png().toBuffer();
    for (const target of ["production", "preview"]) {
      put.mockClear();
      getVercelOidcToken.mockClear();
      vi.stubEnv("VERCEL_TARGET_ENV", target);
      await uploadMedia(new File([new Uint8Array(png)], "cover.png", { type: "image/png" }));
      expect(getVercelOidcToken).not.toHaveBeenCalled();
      const options = put.mock.calls[0].at(-1) as Record<string, unknown>;
      expect(options.access).toBe("private");
      expect(options).not.toHaveProperty("storeId");
      expect(options).not.toHaveProperty("oidcToken");
      expect(options).not.toHaveProperty("token");
    }
  });
});

describe("staging Journal Blob authentication", () => {
  const journalStore = "store_journalStaging01";

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  beforeEach(() => {
    put.mockReset();
    get.mockReset();
    del.mockReset();
    getVercelOidcToken.mockReset();
    put.mockResolvedValue({});
    get.mockResolvedValue({ stream: new Blob([Uint8Array.from([4, 5])]).stream() });
    del.mockResolvedValue(undefined);
    getVercelOidcToken.mockResolvedValue("vercel-oidc-test-token");
    vi.stubEnv("VERCEL_TARGET_ENV", "staging");
    vi.stubEnv("JOURNAL_BLOB_READ_WRITE_TOKEN_STORE_ID", journalStore);
    vi.stubEnv("KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID", "store_enquiryStaging01");
    vi.stubEnv("BLOB_STORE_ID", "store_journalShouldNotBeUsed");
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_journalstore_secretvalue");
  });

  it("uploads, reads, and deletes private images with the staging store and OIDC", async () => {
    const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: "#fff" } }).png().toBuffer();
    const id = await uploadMedia(new File([new Uint8Array(png)], "cover.png", { type: "image/png" }));
    expect(put).toHaveBeenCalledTimes(2);
    for (const call of put.mock.calls) {
      const options = call.at(-1) as Record<string, unknown>;
      expect(options.access).toBe("private");
      expect(options.storeId).toBe(journalStore);
      expect(options.oidcToken).toBe("vercel-oidc-test-token");
      expect(options).not.toHaveProperty("token");
      expect(JSON.stringify(options)).not.toContain("vercel_blob_rw");
      expect(JSON.stringify(options)).not.toContain("store_enquiryStaging01");
      expect(JSON.stringify(options)).not.toContain("store_journalShouldNotBeUsed");
    }
    await deleteMedia(id);
    const deleted = del.mock.calls[0].at(-1) as Record<string, unknown>;
    expect(deleted.storeId).toBe(journalStore);
    expect(deleted.oidcToken).toBe("vercel-oidc-test-token");
    expect(deleted).not.toHaveProperty("token");
    const stream = await readMedia(id, "full");
    expect(stream).toBeTruthy();
    const read = get.mock.calls[0].at(-1) as Record<string, unknown>;
    expect(read.access).toBe("private");
    expect(read.storeId).toBe(journalStore);
    expect(read.oidcToken).toBe("vercel-oidc-test-token");
    expect(read).not.toHaveProperty("token");
  });

  it("does not call Blob when staging authentication is missing", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: "#fff" } }).png().toBuffer();
    vi.stubEnv("JOURNAL_BLOB_READ_WRITE_TOKEN_STORE_ID", "");
    await expect(uploadMedia(new File([new Uint8Array(png)], "cover.png", { type: "image/png" })))
      .rejects.toThrow("Image storage is unavailable");
    vi.stubEnv("JOURNAL_BLOB_READ_WRITE_TOKEN_STORE_ID", "vercel_blob_rw_journalstore_secretvalue");
    await expect(uploadMedia(new File([new Uint8Array(png)], "cover.png", { type: "image/png" })))
      .rejects.toThrow("Image storage is unavailable");
    vi.stubEnv("JOURNAL_BLOB_READ_WRITE_TOKEN_STORE_ID", journalStore);
    getVercelOidcToken.mockRejectedValue(new Error("oidc unavailable"));
    await expect(uploadMedia(new File([new Uint8Array(png)], "cover.png", { type: "image/png" })))
      .rejects.toThrow("Image storage is unavailable");
    getVercelOidcToken.mockResolvedValue("  ");
    await expect(readMedia("11111111-1111-1111-1111-111111111111", "mobile"))
      .rejects.toThrow("Image storage is unavailable");
    await deleteMedia("11111111-1111-1111-1111-111111111111");
    expect(put).not.toHaveBeenCalled();
    expect(get).not.toHaveBeenCalled();
    expect(del).not.toHaveBeenCalled();
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain("vercel_blob_rw");
    errorSpy.mockRestore();
    warnSpy.mockRestore();
  });
});
