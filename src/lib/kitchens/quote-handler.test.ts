import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import sharp from "sharp";
import { defaultConfiguration } from "./configuration";
import { handleKitchenQuote } from "./quote-handler";
import { saveKitchenEnquiry } from "./store";

vi.mock("./store", () => ({ saveKitchenEnquiry: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ limitEnquiry: async () => ({ ok: true }) }));
vi.mock("@/lib/enquiry-mail-config", () => ({ readEnquiryMailConfig: () => null }));

const example = {
  requestId: "b017f66e-750e-4c24-aa44-f736b95ce41e", name: "Test Customer", phone: "+971 50 123 4567",
  email: "customer@example.com", location: "Test Community", space: "4 m × 5 m", preferredContact: "Email",
  configuration: { ...defaultConfiguration("signature"), countertop: "dark", orientation: "mirrored" },
};

function request(payload = example, photo?: File) {
  const data = new FormData();
  data.set("quote", JSON.stringify(payload));
  if (photo) data.append("photos", photo);
  return new Request("https://outdoorhaus.ae/api/enquiry", { method: "POST", body: data });
}

beforeEach(() => {
  vi.stubEnv("OUTDOOR_KITCHEN_COLLECTION_ENABLED", "true");
  vi.mocked(saveKitchenEnquiry).mockReset().mockResolvedValue(1);
});
afterEach(() => vi.unstubAllEnvs());

describe("kitchen quote handler", () => {
  it("returns 404 while unpublished", async () => {
    vi.stubEnv("OUTDOOR_KITCHEN_COLLECTION_ENABLED", "false");
    expect((await handleKitchenQuote(request())).status).toBe(404);
    expect(saveKitchenEnquiry).not.toHaveBeenCalled();
  });

  it("validates contact input and decodes photo content before saving", async () => {
    expect((await handleKitchenQuote(request({ ...example, email: "invalid" }))).status).toBe(400);
    const masqueradingPhoto = new File(["invalid image"], "site.png", { type: "image/png" });
    expect((await handleKitchenQuote(request(example, masqueradingPhoto))).status).toBe(400);
    expect(saveKitchenEnquiry).not.toHaveBeenCalled();
  });

  it("saves the reviewed configuration and transformed photo under a stable reference", async () => {
    const bytes = await sharp({ create: { width: 12, height: 12, channels: 3, background: "white" } }).png().toBuffer();
    const image = new File([new Uint8Array(bytes)], "site.png", { type: "image/png" });
    const response = await handleKitchenQuote(request(example, image));
    expect(await response.json()).toEqual({ ok: true, reference: "OHK-b017f66e750e4c24aa44f736b95ce41e" });
    const [record, photos, fingerprint] = vi.mocked(saveKitchenEnquiry).mock.calls[0];
    expect(record.configuration).toEqual(example.configuration);
    expect(record.photoCount).toBe(1);
    expect((await sharp(photos[0]).metadata()).format).toBe("webp");
    vi.mocked(saveKitchenEnquiry).mockResolvedValue(0);
    expect((await handleKitchenQuote(request(example, image))).status).toBe(200);
    expect(vi.mocked(saveKitchenEnquiry).mock.calls[1][2]).toBe(fingerprint);
    vi.mocked(saveKitchenEnquiry).mockResolvedValue(-1);
    expect((await handleKitchenQuote(request({ ...example, space: "5 × 5 m" }))).status).toBe(409);
  });
});
