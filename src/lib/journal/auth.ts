import { getServerSession, type NextAuthOptions } from "next-auth";
import { connection } from "next/server";
import GitHubProvider from "next-auth/providers/github";
import { adminReturnPath } from "@/lib/admin-return-path";

function allowed(id: string | undefined, env: NodeJS.ProcessEnv = process.env) {
  return !!id && /^\d+$/.test(id) &&
    (env.JOURNAL_ADMIN_GITHUB_IDS ?? "").split(",").some((entry) => entry.trim() === id);
}

export function githubAdminConfigured(env: NodeJS.ProcessEnv = process.env) {
  const listed = (env.JOURNAL_ADMIN_GITHUB_IDS ?? "").split(",").some((entry) => /^\d+$/.test(entry.trim()));
  return Boolean(env.NEXTAUTH_SECRET && env.JOURNAL_GITHUB_CLIENT_ID && env.JOURNAL_GITHUB_CLIENT_SECRET && listed);
}

export function authOptions(): NextAuthOptions {
  const clientId = process.env.JOURNAL_GITHUB_CLIENT_ID;
  const clientSecret = process.env.JOURNAL_GITHUB_CLIENT_SECRET;
  const secret = process.env.NEXTAUTH_SECRET;
  return {
    providers: clientId && clientSecret && secret ? [GitHubProvider({
      clientId, clientSecret, checks: ["pkce", "state"], authorization: { params: { scope: "read:user" } },
    })] : [],
    secret,
    session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
    callbacks: {
      signIn: ({ account }) => account?.provider === "github" && allowed(account.providerAccountId),
      jwt: ({ token, account }) => {
        if (account?.provider === "github") token.githubId = account.providerAccountId;
        return token;
      },
      session: ({ session, token }) => ({
        ...session,
        journalAdmin: typeof token.githubId === "string" && allowed(token.githubId),
      }),
      redirect: ({ url, baseUrl }) => {
        const root = baseUrl.replace(/\/$/, "");
        try {
          const target = new URL(url, root);
          if (target.origin !== new URL(root).origin) return `${root}/admin/journal`;
          return `${root}${adminReturnPath(target.pathname)}`;
        } catch {
          return `${root}/admin/journal`;
        }
      },
    },
  };
}

declare module "next-auth" {
  interface Session {
    journalAdmin?: boolean;
  }
}

export async function isJournalAdmin() {
  await connection();
  if (!process.env.NEXTAUTH_SECRET) return false;
  return (await getServerSession(authOptions()))?.journalAdmin === true;
}
