import { afterEach, describe, expect, it, vi } from "vitest";
import type { Account } from "next-auth";
import type { JWT } from "next-auth/jwt";
import { encode, getToken } from "next-auth/jwt";
import { authOptions, githubAdminConfigured } from "@/lib/journal/auth";

const secret = "test-nextauth-secret-value";
const configured = {
  NEXTAUTH_SECRET: secret,
  JOURNAL_GITHUB_CLIENT_ID: "test-client",
  JOURNAL_GITHUB_CLIENT_SECRET: "test-client-secret",
  JOURNAL_ADMIN_GITHUB_IDS: "100, 200",
} as NodeJS.ProcessEnv;

const user = { id: "100", email: "editor@example.com" };
const github = { provider: "github", type: "oauth", providerAccountId: "100" } as Account;

afterEach(() => {
  vi.unstubAllEnvs();
});

function useAllowList() {
  for (const [key, value] of Object.entries(configured)) vi.stubEnv(key, value ?? "");
}

describe("github admin authentication", () => {
  it("requires the oauth client, secret, and a numeric allow-list entry", () => {
    expect(githubAdminConfigured({ ...configured, NEXTAUTH_SECRET: "" })).toBe(false);
    expect(githubAdminConfigured({ ...configured, JOURNAL_GITHUB_CLIENT_ID: "" })).toBe(false);
    expect(githubAdminConfigured({ ...configured, JOURNAL_GITHUB_CLIENT_SECRET: "" })).toBe(false);
    expect(githubAdminConfigured({ ...configured, JOURNAL_ADMIN_GITHUB_IDS: "octocat" })).toBe(false);
    expect(githubAdminConfigured(configured)).toBe(true);
  });

  it("denies an unlisted github account and any other provider", async () => {
    useAllowList();
    const signIn = authOptions().callbacks!.signIn;
    expect(await signIn({ user, account: github })).toBe(true);
    expect(await signIn({ user, account: { ...github, providerAccountId: "999" } })).toBe(false);
    expect(await signIn({ user, account: { ...github, providerAccountId: "octocat" } })).toBe(false);
    expect(await signIn({ user, account: null })).toBe(false);
  });

  it("rejects the session after its github id is removed from the allow-list", async () => {
    useAllowList();
    const { jwt, session } = authOptions().callbacks!;
    const token = await jwt({ token: { name: "Editor" }, account: github, user });
    const open = await session({
      session: { user: { name: "Editor" }, expires: "2099-01-01T00:00:00.000Z" },
      token,
    });
    expect(open.journalAdmin).toBe(true);

    vi.stubEnv("JOURNAL_ADMIN_GITHUB_IDS", "200");
    const revoked = await session({
      session: { user: { name: "Editor" }, expires: "2099-01-01T00:00:00.000Z" },
      token: await jwt({ token, user }),
    });
    expect(revoked.journalAdmin).toBe(false);
    expect((token as JWT).githubId).toBe("100");
  });

  it("expires the encrypted session after eight hours and rejects a forged token", async () => {
    expect(authOptions().session?.strategy).toBe("jwt");
    expect(authOptions().session?.maxAge).toBe(8 * 60 * 60);
    const read = (token: string, key = secret) => getToken({
      req: { cookies: { "next-auth.session-token": token }, headers: {} } as Parameters<typeof getToken>[0]["req"],
      secret: key,
      secureCookie: false,
    });
    const issued = await encode({ token: { githubId: "100" }, secret, maxAge: 60 });
    expect(await read(issued)).toMatchObject({ githubId: "100" });
    expect(await read(`${issued}x`)).toBeNull();
    expect(await read("v1.9999999999999.forged")).toBeNull();
    expect(await read(issued, `${secret}-other`)).toBeNull();
    expect(await read(await encode({ token: { githubId: "100" }, secret, maxAge: -60 }))).toBeNull();
  });

  it("keeps sign-in and sign-out redirects on an admin page", async () => {
    const redirect = authOptions().callbacks!.redirect;
    const root = "https://admin.example";
    expect(await redirect({ url: "/admin/enquiries", baseUrl: root })).toBe(`${root}/admin/enquiries`);
    expect(await redirect({ url: `${root}/admin/consultations?next=https://evil.example`, baseUrl: root })).toBe(`${root}/admin/consultations`);
    expect(await redirect({ url: "https://evil.example/admin/enquiries", baseUrl: root })).toBe(`${root}/admin/journal`);
    expect(await redirect({ url: "//evil.example", baseUrl: root })).toBe(`${root}/admin/journal`);
    expect(await redirect({ url: "/contact", baseUrl: root })).toBe(`${root}/admin/journal`);
    expect(await redirect({ url: "javascript:alert(1)", baseUrl: root })).toBe(`${root}/admin/journal`);
  });
});
