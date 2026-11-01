import type { Metadata } from "next";
import { EnquiryForm } from "@/components/enquiry-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getWhatsAppHref, site } from "@/config/site";

const description =
  "Request a consultation for a pergola, outdoor kitchen, or garden renovation at your Dubai villa.";

export const metadata: Metadata = {
  title: "Dubai Villa Outdoor Design Consultation",
  description,
  alternates: {
    canonical: "/contact",
  },
  openGraph: {
    title: "Dubai Villa Outdoor Design Consultation | Outdoor Haus",
    description,
    url: "/contact",
    locale: "en_AE",
    type: "website",
    siteName: site.name,
  },
  twitter: {
    card: "summary",
    title: "Dubai Villa Outdoor Design Consultation | Outdoor Haus",
    description,
  },
};

export default function ContactPage() {
  const whatsappHref = getWhatsAppHref();

  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1 pb-28">
        <section aria-labelledby="contact-page-heading" className="bg-sand">
          <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 md:px-10 md:py-24 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-4">
              <p className="flex items-center gap-3 text-xs tracking-[0.28em] text-charcoal uppercase">
                <span className="h-px w-8 bg-sage" aria-hidden="true" />
                Contact
              </p>
              <h1
                id="contact-page-heading"
                className="mt-5 font-serif text-4xl leading-tight font-medium tracking-tight text-balance text-charcoal md:text-6xl"
              >
                Request a consultation.
              </h1>
              <p className="mt-5 text-base leading-relaxed text-charcoal md:text-lg">
                Tell us about the terrace, garden, or outdoor room you are considering in Dubai.
              </p>
              {whatsappHref ? (
                <p className="mt-8">
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-base text-charcoal underline-offset-4 hover:underline"
                  >
                    Message Outdoor Haus on WhatsApp
                  </a>
                </p>
              ) : null}
            </div>
            <div className="lg:col-span-8">
              <EnquiryForm />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
