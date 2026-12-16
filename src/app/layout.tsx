import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Analytics } from "@/components/analytics";
import { FloatingWhatsAppButton } from "@/components/floating-whatsapp-button";
import { isKitchenCollectionEnabled } from "@/lib/kitchen-flag";
import { contact, getInstagramUrl, getWhatsAppHref, site } from "@/config/site";
import { services } from "@/content/home";
import { cormorant, geistSans } from "./fonts";
import "./globals.css";

const title = "Outdoor Design and Build for Dubai Villas | Outdoor Haus";
const description =
  "Outdoor Haus designs and builds terraces and gardens for Dubai villas. Arrange a consultation for shade, an outdoor kitchen, paving, or the garden as one outdoor room.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: title,
    template: "%s | Outdoor Haus",
  },
  description,
  applicationName: site.name,
  authors: [{ name: site.name }],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title,
    description,
    url: "/",
    locale: "en_AE",
    type: "website",
    siteName: site.name,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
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

function organizationJsonLd() {
  const instagramUrl = getInstagramUrl();
  const whatsappHref = getWhatsAppHref();
  const whatsappDigits = contact.whatsappNumber.replace(/\D/g, "");
  const data: Record<string, unknown> = {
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
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Outdoor design and build",
      itemListElement: services.map((service) => ({
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: service.title,
          description: service.description,
          ...("href" in service && service.href ? { url: `${site.url}${service.href}` } : {}),
        },
      })),
    },
  };

  if (instagramUrl) {
    data.sameAs = [instagramUrl];
  }

  if (whatsappHref && whatsappDigits.length >= 8) {
    data.contactPoint = {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: `+${whatsappDigits}`,
      url: whatsappHref,
      areaServed: "AE",
      availableLanguage: "English",
    };
  }

  return data;
}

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
        <Suspense fallback={null}><FloatingWhatsAppButton collectionEnabled={isKitchenCollectionEnabled()} /></Suspense>
        <Analytics measurementId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd()) }}
        />
      </body>
    </html>
  );
}
