"use client";

import { signIn, signOut } from "next-auth/react";

export function JournalSessionButton({ signedIn = false, callbackUrl = "/admin/journal" }: { signedIn?: boolean; callbackUrl?: string }) {
  return (
    <button type="button" className="border border-charcoal px-4 py-2" onClick={() => {
      if (signedIn) void signOut({ callbackUrl });
      else void signIn("github", { callbackUrl });
    }}>
      {signedIn ? "Sign out" : "Sign in with GitHub"}
    </button>
  );
}
