import { beforeEach, describe, expect, it, vi } from "vitest";
import { KitchenSubmissionConflict } from "@/lib/kitchen-record";
import { isConsultationStorageEnabled } from "@/lib/consultation-flag";
import { consultationStorageMode } from "@/lib/consultation-store";
import { isKitchenCollectionEnabled } from "@/lib/kitchen-flag";
import { createKitchenTestEnv, kitchenStorageMode } from "@/lib/kitchen-store";
import { redisReadStoredPhoto, redisSaveKitchenEnquiry } from "@/lib/kitchen-store-redis";
import { CONSULTATION_REDIS_PREFIX } from "@/lib/consultation-record";
import { enquiryBlobStoreId } from "@/lib/enquiry-blob";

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

const STORE = "store_enquiryStaging01";
const OIDC = "vercel-oidc-test-token";
const JOURNAL_TOKEN = "vercel_blob_rw_journalstore_secretvalue";
const JOURNAL_STORE = "store_journalShouldNotBeUsed";

const redisEnv = {
  KITCHEN_REDIS_REST_URL: "https://example.upstash.io",
  KITCHEN_REDIS_REST_TOKEN: "redis-token-value-16chars",
  KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID: STORE,
  KITCHEN_BLOB_READ_WRITE_TOKEN: JOURNAL_TOKEN,
  KITCHEN_BLOB_READ_WRITE_TOKEN_WEBHOOK_PUBLIC_KEY: "unused-webhook-public-key",
  BLOB_READ_WRITE_TOKEN: JOURNAL_TOKEN,
  BLOB_STORE_ID: JOURNAL_STORE,
} as NodeJS.ProcessEnv;

const record = {
  id: "enquiry-1",
  createdAt: "2026-12-14T12:00:00.000Z",
  reference: "",
  photos: [{
    id: "photo-1",
    contentType: "image/webp" as const,
    sizeBytes: 4,
    pathname: "kitchen-enquiries/enquiry-1/photo-1.webp",
  }],
};

const photos = [{ bytes: Uint8Array.from([1, 2, 3, 4]), contentType: "image/webp" as const }];

function optionsOf(call: unknown[]) {
  return call.at(-1) as Record<string, unknown>;
}

function expectEnquiryAuth(options: Record<string, unknown>, access?: "private") {
  if (access) expect(options.access).toBe(access);
  expect(options.storeId).toBe(STORE);
  expect(options.oidcToken).toBe(OIDC);
  expect(options).not.toHaveProperty("token");
  expect(JSON.stringify(options)).not.toContain("journal");
  expect(JSON.stringify(options)).not.toContain("unused-webhook");
}

describe("enquiry blob authentication", () => {
  beforeEach(() => {
    put.mockReset();
    get.mockReset();
    del.mockReset();
    getVercelOidcToken.mockReset();
    getVercelOidcToken.mockResolvedValue(OIDC);
    put.mockResolvedValue({});
    get.mockResolvedValue({ stream: new Blob([Uint8Array.from([7, 8])]).stream() });
    del.mockResolvedValue(undefined);
    vi.unstubAllGlobals();
  });

  it("reads only the enquiry store id", () => {
    expect(enquiryBlobStoreId(redisEnv)).toBe(STORE);
    expect(enquiryBlobStoreId({
      BLOB_STORE_ID: JOURNAL_STORE,
      BLOB_READ_WRITE_TOKEN: JOURNAL_TOKEN,
      KITCHEN_BLOB_READ_WRITE_TOKEN: JOURNAL_TOKEN,
      KITCHEN_BLOB_READ_WRITE_TOKEN_WEBHOOK_PUBLIC_KEY: "unused-webhook-public-key",
    } as NodeJS.ProcessEnv)).toBeNull();
    expect(enquiryBlobStoreId({ KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID: "short" } as NodeJS.ProcessEnv)).toBeNull();
    expect(enquiryBlobStoreId({ KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID: JOURNAL_TOKEN } as NodeJS.ProcessEnv)).toBeNull();
  });

  it("passes the enquiry store id to private upload, read, and delete", async () => {
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init?: RequestInit) => {
      const args = JSON.parse(String(init?.body)) as string[];
      if (args[0] === "GET") {
        return Response.json({ result: JSON.stringify({ photos: record.photos }) });
      }
      return Response.json({ result: JSON.stringify({ status: "created", id: "enquiry-1", reference: "OHK-1" }) });
    }));

    const saved = await redisSaveKitchenEnquiry(redisEnv, record, photos, ["OHK-1"]);
    expect(saved).toEqual({ id: "enquiry-1", reference: "OHK-1" });
    expectEnquiryAuth(optionsOf(put.mock.calls[0]), "private");
    expect(put.mock.calls[0][0]).toBe(record.photos[0].pathname);
    expect(del).not.toHaveBeenCalled();

    const consultation = {
      ...record,
      photos: [{ ...record.photos[0], pathname: "consultations/enquiry-1/photo-1.webp" }],
    };
    await redisSaveKitchenEnquiry(redisEnv, consultation, photos, ["OHC-1"], undefined, "", CONSULTATION_REDIS_PREFIX);
    expect(put.mock.calls[1][0]).toBe("consultations/enquiry-1/photo-1.webp");
    expectEnquiryAuth(optionsOf(put.mock.calls[1]), "private");

    const read = await redisReadStoredPhoto(redisEnv, "enquiry-1", "photo-1");
    expect(read?.bytes).toEqual(Uint8Array.from([7, 8]));
    expectEnquiryAuth(optionsOf(get.mock.calls[0]), "private");
    expect(get.mock.calls[0][0]).toBe(record.photos[0].pathname);
  });

  it("deletes an orphaned photograph with the same store authentication", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("unavailable", { status: 500 })));
    await expect(redisSaveKitchenEnquiry(redisEnv, record, photos, ["OHK-1"])).rejects.toThrow("persistent_kitchen_storage_required");
    expect(del).toHaveBeenCalledTimes(1);
    expect(del.mock.calls[0][0]).toEqual([record.photos[0].pathname]);
    expectEnquiryAuth(optionsOf(del.mock.calls[0]));
  });

  it("deletes the duplicate upload when the submission conflicts", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ result: JSON.stringify({ status: "conflict" }) })));
    await expect(redisSaveKitchenEnquiry(redisEnv, record, photos, ["OHK-1"])).rejects.toBeInstanceOf(KitchenSubmissionConflict);
    expect(del).toHaveBeenCalledTimes(1);
    expectEnquiryAuth(optionsOf(del.mock.calls[0]));
  });

  it("fails closed before calling Blob when the store id or OIDC token is missing", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const journalOnly = { ...redisEnv, KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID: "" };
    await expect(redisSaveKitchenEnquiry(journalOnly, record, photos, ["OHK-1"])).rejects.toThrow("enquiry_blob_not_configured");
    getVercelOidcToken.mockRejectedValue(new Error("oidc unavailable"));
    await expect(redisSaveKitchenEnquiry(redisEnv, record, photos, ["OHK-1"])).rejects.toThrow("enquiry_blob_auth_unavailable");
    getVercelOidcToken.mockResolvedValue("  ");
    await expect(redisSaveKitchenEnquiry(redisEnv, record, photos, ["OHK-1"])).rejects.toThrow("enquiry_blob_auth_unavailable");
    expect(put).not.toHaveBeenCalled();
    expect(del).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps memory mode and refuses the Journal credential as an enquiry store", () => {
    const memory = createKitchenTestEnv();
    expect(kitchenStorageMode(memory)).toBe("memory");
    expect(consultationStorageMode({ ...memory, CONSULTATION_STORAGE_ENABLED: "true" })).toBe("memory");

    const production = {
      ...redisEnv,
      NODE_ENV: "production",
      VERCEL: "1",
      KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID: "",
    } as NodeJS.ProcessEnv;
    expect(kitchenStorageMode(production)).toBe("unconfigured");
    expect(consultationStorageMode({ ...production, CONSULTATION_STORAGE_ENABLED: "true" })).toBe("unconfigured");
    expect(kitchenStorageMode({ ...redisEnv, NODE_ENV: "production" })).toBe("redis");
    expect(consultationStorageMode({ ...redisEnv, CONSULTATION_STORAGE_ENABLED: "true" })).toBe("redis");
    expect(consultationStorageMode(redisEnv)).toBe("disabled");
    expect(isKitchenCollectionEnabled({} as NodeJS.ProcessEnv)).toBe(false);
    expect(isConsultationStorageEnabled({} as NodeJS.ProcessEnv)).toBe(false);
    expect(isKitchenCollectionEnabled({ KITCHEN_COLLECTION_ENABLED: "false" } as NodeJS.ProcessEnv)).toBe(false);
    expect(isConsultationStorageEnabled({ CONSULTATION_STORAGE_ENABLED: "false" } as NodeJS.ProcessEnv)).toBe(false);
  });
});
