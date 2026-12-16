import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteHeaderBar } from "@/components/site-header-bar";

export const instant = false;

export const metadata: Metadata = {
  title: "Consultations",
  robots: { index: false, follow: false },
};

export default function AdminConsultationLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeaderBar />
      <main id="main" className="flex-1">
        {children}
      </main>
    </>
  );
}
