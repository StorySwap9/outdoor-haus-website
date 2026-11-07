import type { Metadata } from "next";
import { NotFoundContent } from "@/components/not-found-content";
import { site } from "@/config/site";
import { cormorant, geistSans } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { absolute: "Page not found | Outdoor Haus" },
  description: "This page is not part of the Outdoor Haus site. Return home, or open a service page.",
};

export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${geistSans.variable} ${cormorant.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-sand font-sans text-charcoal">
        <NotFoundContent includeWhatsApp />
      </body>
    </html>
  );
}
