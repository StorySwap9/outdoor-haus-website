import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const mocks = vi.hoisted(() => ({
  readJournal: vi.fn(),
  isJournalAdmin: vi.fn(),
  readMedia: vi.fn(),
  journalRedis: vi.fn(),
}));
vi.mock("@/lib/journal/auth", () => ({ isJournalAdmin: mocks.isJournalAdmin }));
vi.mock("@/lib/journal/media", () => ({ readMedia: mocks.readMedia }));
vi.mock("@/lib/journal/store", () => ({
  readJournal: mocks.readJournal, journalRedis: mocks.journalRedis, coverKey: (id: string) => id,
}));

const id = "5c8d97a4-0357-4ac5-a73c-711a844b23db";
const context = { params: Promise.resolve({ id }) };
const url = `https://outdoorhaus.ae/api/journal/covers/${id}?size=small`;
const image = () => new Response("example bytes").body;

beforeEach(() => {
  vi.resetAllMocks();
  mocks.readMedia.mockImplementation(image);
  mocks.isJournalAdmin.mockResolvedValue(false);
});

function article(status: string, publicationDate: string | null) {
  mocks.readJournal.mockResolvedValue({ articles: [{ status, publicationDate, gallery: [{ id }] }] });
}

describe("journal media visibility", () => {
  it("revalidates public bytes and revokes access after unpublishing", async () => {
    article("published", "2025-01-01T00:00:00Z");
    const publicImage = await GET(new Request(url), context);
    expect(publicImage.status).toBe(200);
    expect(publicImage.headers.get("Cache-Control")).toBe("public, max-age=0, must-revalidate");
    expect(mocks.readMedia).toHaveBeenCalledWith(id, "mobile");
    const headers = { "If-None-Match": publicImage.headers.get("ETag")! };
    expect((await GET(new Request(url, { headers }), context)).status).toBe(304);
    article("draft", null);
    const revoked = await GET(new Request(url, { headers }), context);
    expect(revoked.status).toBe(404);
    expect(revoked.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mocks.readMedia).toHaveBeenCalledTimes(1);
  });

  it("serves scheduled images early only to an editor and disables caching", async () => {
    article("scheduled", "2099-01-01T00:00:00Z");
    expect((await GET(new Request(url), context)).status).toBe(404);
    mocks.isJournalAdmin.mockResolvedValue(true);
    const preview = await GET(new Request(url), context);
    expect(preview.status).toBe(200);
    expect(preview.headers.get("ETag")).toBeNull();
    expect(preview.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("keeps legacy covers readable and fails closed on storage outages", async () => {
    mocks.readJournal.mockResolvedValue({ articles: [{ cover: id, status: "published", publicationDate: "2025-01-01T00:00:00Z" }] });
    mocks.journalRedis.mockResolvedValue(JSON.stringify({ mobile: "aW1hZ2U=", full: "aW1hZ2U=" }));
    expect(await (await GET(new Request(url), context)).text()).toBe("image");
    mocks.readJournal.mockRejectedValue(new Error("Store unavailable"));
    const unavailable = await GET(new Request(url), context);
    expect(unavailable.status).toBe(503);
    expect(unavailable.headers.get("Retry-After")).toBe("60");
  });
});
