import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeaderBar } from "@/components/site-header-bar";

export function KitchenShell({ children, dockMobileWhatsApp = false, reserveMobileQuoteBar = false }: { children: ReactNode; dockMobileWhatsApp?: boolean; reserveMobileQuoteBar?: boolean }) {
  return (
    <>
      <SiteHeaderBar dockMobileWhatsApp={dockMobileWhatsApp} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter reserveMobileQuoteBar={reserveMobileQuoteBar} />
    </>
  );
}
