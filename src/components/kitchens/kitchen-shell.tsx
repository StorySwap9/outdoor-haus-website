import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeaderBar } from "@/components/site-header-bar";

export function KitchenShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeaderBar />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
