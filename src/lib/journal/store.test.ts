import { afterEach, expect, it, vi } from "vitest";
import { mutateJournal } from "./store";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function mockRedis(...responses: { status?: number; payload: object }[]) {
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("JOURNAL_PREVIEW_REDIS_URL", "https://preview.example");
  vi.stubEnv("JOURNAL_PREVIEW_REDIS_TOKEN", "fixture-token");
  const fetch = vi.fn<typeof globalThis.fetch>();
  for (const { payload, status } of responses) {
    fetch.mockResolvedValueOnce(Response.json(payload, { status }));
  }
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

it("uses native SET NX for initial creation and retries concurrent initialization", async () => {
  const initial = JSON.stringify({ articles: [], categories: ["Existing category"] });
  const fetch = mockRedis(
    { payload: { result: null } }, { payload: { result: null } },
    { payload: { result: initial } }, { payload: { result: 1 } },
  );
  await mutateJournal((journal) => journal.categories.push("New category"));
  const commands = fetch.mock.calls.map(([, init]) => JSON.parse(String(init?.body)));
  expect(commands[1]).toEqual(["SET", "outdoor-haus:journal:v1", expect.any(String), "NX"]);
  expect(commands[3].slice(2, 5)).toEqual(["1", "outdoor-haus:journal:v1", initial]);
  expect(JSON.parse(commands[3][5]).categories).toEqual(["Existing category", "New category"]);
});

it("reports write permissions without exposing the provider response", async () => {
  mockRedis({ payload: { result: null } }, { payload: { error: "NOPERM sensitive diagnostic" }, status: 400 });
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  await expect(mutateJournal(() => {})).rejects.toThrow(/write access/);
  expect(JSON.stringify(log.mock.calls)).not.toContain("sensitive diagnostic");
});
