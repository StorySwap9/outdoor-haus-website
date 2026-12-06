"use client";

import { signIn, signOut } from "next-auth/react";

export function JournalSessionButton({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <button type="button" className="border border-charcoal px-4 py-2" onClick={() => {
      if (signedIn) void signOut({ callbackUrl: "/admin/journal" });
      else void signIn("github", { callbackUrl: "/admin/journal" });
    }}>
      {signedIn ? "Sign out" : "Sign in with GitHub"}
    </button>
  );
}
