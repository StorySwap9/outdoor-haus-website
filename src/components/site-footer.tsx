import Link from "next/link";
import { CookieSettingsButton } from "@/components/analytics";
import { ContactActions } from "@/components/contact-actions";
import { getInstagramUrl, site } from "@/config/site";
import { isKitchenCollectionEnabled } from "@/lib/kitchen-flag";
import { siteNavigation } from "@/lib/navigation";

export function SiteFooter({ reserveMobileQuoteBar = false }: { reserveMobileQuoteBar?: boolean } = {}) {
  const instagramUrl = getInstagramUrl();
  const items = siteNavigation(isKitchenCollectionEnabled());

  return (
    <footer className={`border-t border-charcoal/10 bg-sand${reserveMobileQuoteBar ? " pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0" : ""}`}>
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-12 md:px-10 md:py-20">
        <div className="md:col-span-5">
          <Link href="/" className="font-serif text-3xl font-medium tracking-tight text-charcoal">
            {site.name}
          </Link>
          <p className="mt-4 max-w-sm font-serif text-xl italic text-charcoal">{site.tagline}</p>
          <p className="mt-6 text-base text-charcoal">{site.location}</p>
        </div>

        <nav aria-label="Footer" className="md:col-span-3">
          <p className="text-xs tracking-[0.22em] text-charcoal uppercase">Navigate</p>
          <ul className="mt-4 space-y-2">
            {items.map((item) => (
              <li key={item.id}>
                {item.href.includes("#") ? (
                  <a href={item.href} className="text-base text-charcoal underline-offset-4 hover:underline">
                    {"footerLabel" in item ? item.footerLabel : item.label}
                  </a>
                ) : (
                  <Link href={item.href} className="text-base text-charcoal underline-offset-4 hover:underline">
                    {"footerLabel" in item ? item.footerLabel : item.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div id="contact-details" className="scroll-mt-24 md:col-span-4">
          <h2
            id="contact-details-heading"
            className="text-xs tracking-[0.22em] text-charcoal uppercase"
          >
            Contact
          </h2>
          <div className="mt-4">
            <ContactActions appearance="sand" />
          </div>
          <p className="mt-6 text-base text-charcoal">
            {instagramUrl ? (
              <a
                href={instagramUrl}
                className="underline-offset-4 hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                Instagram
              </a>
            ) : (
              "Instagram link to follow"
            )}
          </p>
        </div>
      </div>
      <div className="border-t border-charcoal/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-6 sm:flex-row sm:items-center sm:justify-between md:px-10">
          <p className="text-sm text-charcoal">© {site.name}</p>
          <CookieSettingsButton measurementId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID} />
        </div>
      </div>
    </footer>
  );
}
