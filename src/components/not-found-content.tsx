import Link from "next/link";
import { SiteHeaderBar } from "@/components/site-header-bar";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { navigation, site } from "@/config/site";

const links = [
  { href: "/", label: "Home" },
  ...navigation
    .filter((item) => item.href.startsWith("/services/") || item.href === "/contact")
    .map((item) => ({
      href: item.href,
      label: "footerLabel" in item ? item.footerLabel : item.label,
    })),
];

export function NotFoundContent({ includeWhatsApp = false }: { includeWhatsApp?: boolean }) {
  return (
    <>
      <SiteHeaderBar />
      <main id="main" className="flex-1">
        <section className="bg-sand">
          <div className="mx-auto max-w-7xl px-6 py-24 md:px-10 md:py-32">
            <p className="text-xs tracking-[0.28em] text-charcoal uppercase">{site.name}</p>
            <h1 className="mt-5 max-w-3xl font-serif text-4xl leading-tight font-medium tracking-tight text-charcoal md:text-6xl">
              This page is not on the site.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-charcoal md:text-lg">
              The address may be out of date. These pages are.
            </p>
            <ul className="mt-10 max-w-sm space-y-1">
              {links.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex min-h-12 items-center text-lg text-charcoal underline-offset-4 hover:underline"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <footer className="border-t border-charcoal/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-6 text-sm text-charcoal md:px-10">
          <p>© {site.name}</p>
          <p>{site.location}</p>
        </div>
      </footer>
      {includeWhatsApp ? <WhatsAppButton /> : null}
    </>
  );
}
