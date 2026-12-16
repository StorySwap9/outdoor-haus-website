"use client";

import { signIn, signOut } from "next-auth/react";
import { adminReturnPath } from "@/lib/admin-return-path";

export function JournalSessionButton({
  signedIn = false,
  returnPath = "/admin/journal",
  appearance = "journal",
}: {
  signedIn?: boolean;
  returnPath?: string;
  appearance?: "journal" | "enquiry";
}) {
  const destination = adminReturnPath(returnPath);
  const className = appearance === "enquiry"
    ? signedIn
      ? "inline-flex h-11 items-center border border-charcoal px-4 text-sm text-charcoal"
      : "inline-flex h-12 items-center bg-charcoal px-6 text-sm tracking-wide text-sand"
    : "border border-charcoal px-4 py-2";
  return (
    <button type="button" className={className} onClick={() => {
      if (signedIn) void signOut({ callbackUrl: destination });
      else void signIn("github", { callbackUrl: destination });
    }}>
      {signedIn ? "Sign out" : "Sign in with GitHub"}
    </button>
  );
}
