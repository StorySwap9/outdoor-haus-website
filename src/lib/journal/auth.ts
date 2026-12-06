import { getServerSession, type NextAuthOptions } from "next-auth";
import { connection } from "next/server";
import GitHubProvider from "next-auth/providers/github";

function allowed(id: string | undefined) {
  return !!id && /^\d+$/.test(id) &&
    (process.env.JOURNAL_ADMIN_GITHUB_IDS ?? "").split(",").some((entry) => entry.trim() === id);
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
