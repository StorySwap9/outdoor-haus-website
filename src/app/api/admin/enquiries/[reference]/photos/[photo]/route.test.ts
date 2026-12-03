import { describe, expect, it, vi } from "vitest";
import { isJournalAdmin } from "@/lib/journal/auth";
import { readKitchenPhoto } from "@/lib/kitchens/store";
import { GET } from "./route";

vi.mock("@/lib/journal/auth", () => ({ isJournalAdmin: vi.fn() }));
vi.mock("@/lib/kitchens/store", () => ({ readKitchenPhoto: vi.fn() }));

const reference = "OHK-b017f66e750e4c24aa44f736b95ce41e";
const request = new Request(`https://outdoorhaus.ae/api/admin/enquiries/${reference}/photos/0`);
const context = { params: Promise.resolve({ reference, photo: "0" }) };

describe("private enquiry photos", () => {
  it("does not fetch a photo for an unauthorized user", async () => {
    vi.mocked(isJournalAdmin).mockResolvedValue(false);
    expect((await GET(request, context)).status).toBe(404);
    expect(readKitchenPhoto).not.toHaveBeenCalled();
  });

  it("serves authorized photos with private caching disabled", async () => {
    vi.mocked(isJournalAdmin).mockResolvedValue(true);
    vi.mocked(readKitchenPhoto).mockResolvedValue(Buffer.from([1, 2, 3]));
    const response = await GET(request, context);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("content-type")).toBe("image/webp");
  });
});
