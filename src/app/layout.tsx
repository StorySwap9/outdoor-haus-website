import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Geist } from "next/font/google";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { site } from "@/config/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const title = "Outdoor Haus | Outdoor Design and Build in Dubai";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: title,
    template: "%s | Outdoor Haus",
  },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.name }],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title,
    description: site.description,
    url: "/",
    locale: "en_AE",
    type: "website",
    siteName: site.name,
  },
  twitter: {
    card: "summary",
    title,
    description: site.description,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#EFE7DB",
  width: "device-width",
  initialScale: 1,
};

const organization = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: site.name,
  description: site.description,
  slogan: site.tagline,
  url: site.url,
  areaServed: {
    "@type": "City",
    name: "Dubai",
  },
  address: {
    "@type": "PostalAddress",
    addressLocality: "Dubai",
    addressCountry: "AE",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${cormorant.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-sand font-sans text-charcoal">
        <a
          href="#main"
          className="sr-only focus-visible:fixed focus-visible:top-4 focus-visible:left-4 focus-visible:z-[80] focus-visible:m-0 focus-visible:h-auto focus-visible:w-auto focus-visible:overflow-visible focus-visible:border focus-visible:border-charcoal focus-visible:bg-sand focus-visible:px-4 focus-visible:py-3 focus-visible:text-sm focus-visible:whitespace-normal focus-visible:text-charcoal focus-visible:[clip-path:none]"
        >
          Skip to content
        </a>
        {children}
        <WhatsAppButton />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }}
        />
      </body>
    </html>
  );
}
