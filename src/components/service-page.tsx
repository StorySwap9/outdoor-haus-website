import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ConsultationCta } from "@/components/consultation-cta";
import { JournalCard } from "@/components/journal";
import { PlaceholderImage } from "@/components/placeholder-image";
import { Reveal } from "@/components/reveal";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeaderBar } from "@/components/site-header-bar";
import { isKitchenCollectionEnabled } from "@/lib/kitchen-flag";
import { site } from "@/config/site";
import { processSteps } from "@/content/home";
import { servicePages, type ServicePageContent, type TextPart } from "@/content/services";
import { contactPath, serviceForPath } from "@/lib/enquiry-schema";
import { publicJournal } from "@/lib/journal/store";
import { resolvePublicImage } from "@/lib/public-image";

export function ServicePage({ page }: { page: ServicePageContent }) {
  const hero = resolvePublicImage(page.image, page.fallback);
  const supporting = resolvePublicImage(page.supportingImage, page.supportingFallback);
  const related = servicePages.filter((item) => item.path !== page.path);

  const enquiryHref = contactPath(serviceForPath(page.path));
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: page.seoTitle,
        serviceType: page.eyebrow,
        description: page.description,
        url: `${site.url}${page.path}`,
        areaServed: {
          "@type": "City",
          name: "Dubai",
        },
        provider: {
          "@type": "ProfessionalService",
          name: site.name,
          url: site.url,
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: page.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <>
      <SiteHeaderBar />
      <main id="main" className="flex-1">
        <section aria-labelledby="service-heading" className="bg-sand">
          <div className="relative aspect-video w-full md:aspect-auto md:h-[52vh] md:max-h-[640px]">
            <PlaceholderImage
              src={hero.src}
              alt={hero.isPlaceholder ? "Placeholder drawing. Approved imagery has not been added yet." : page.imageAlt}
              showLabel={hero.isPlaceholder}
              imageClassName={page.imageClassName}
              sizes="100vw"
              quality={75}
              priority
            />
          </div>
          <div className="relative z-10 -mt-10 border-t border-charcoal/10 bg-sand px-6 pt-8 pb-16 md:-mt-16 md:px-10 md:pt-12 md:pb-24">
            <div className="mx-auto w-full max-w-7xl">
              <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: page.eyebrow, path: page.path }]} />
              <p className="mt-6 flex items-center gap-3 text-xs tracking-[0.28em] text-charcoal uppercase">
                <span className="h-px w-8 bg-sage" aria-hidden="true" />
                {page.eyebrow}
              </p>
              <h1
                id="service-heading"
                className="mt-5 max-w-4xl font-serif text-4xl leading-tight font-medium tracking-tight text-balance text-charcoal md:text-6xl"
              >
                {page.heading}
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">{page.lead}</p>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">{page.body}</p>
              <p className="mt-6 max-w-2xl text-base leading-relaxed text-charcoal">{page.imageNote}</p>
              <Link
                href={enquiryHref}
                className="mt-8 inline-flex h-12 items-center justify-center bg-charcoal px-6 text-sm tracking-wide text-sand transition-opacity duration-300 hover:opacity-90"
              >
                Request a Consultation
              </Link>
            </div>
          </div>
        </section>

        {page.sections.map((section) => (
          <section key={section.id} aria-labelledby={section.id} className="border-t border-charcoal/10">
            <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
              <h2
                id={section.id}
                className="max-w-3xl font-serif text-4xl leading-tight font-medium tracking-tight text-charcoal md:text-5xl"
              >
                {section.heading}
              </h2>
              {section.paragraphs.map((paragraph, index) => (
                <RichParagraph key={`${section.id}-${index}`} parts={paragraph} />
              ))}
            </div>
          </section>
        ))}

        {page.materials ? (
          <section aria-labelledby="materials-heading" className="border-t border-charcoal/10">
            <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
              <h2 id="materials-heading" className="max-w-3xl font-serif text-4xl leading-tight font-medium tracking-tight text-charcoal md:text-5xl">
                {page.materials.heading}
              </h2>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">{page.materials.introduction}</p>
              <ul className="mt-12 grid gap-10 md:grid-cols-2 md:gap-x-12 md:gap-y-12">
                {page.materials.options.map((option) => (
                  <li key={option.title} className="border-t border-charcoal/10 pt-6">
                    <h3 className="font-serif text-2xl font-medium tracking-tight text-charcoal md:text-3xl">{option.title}</h3>
                    <p className="mt-3 max-w-md text-base leading-relaxed text-charcoal">{option.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}

        <section aria-labelledby="study-heading" className="border-t border-charcoal/10">
          <div className="mx-auto grid max-w-7xl gap-8 px-6 py-16 md:grid-cols-12 md:items-end md:px-10 md:py-24">
            {page.showSupportingImage ? (
              <figure className="min-w-0 md:col-span-7">
                <div className="relative aspect-[3/2] overflow-hidden border border-charcoal/10">
                  <PlaceholderImage
                    src={supporting.src}
                    alt={
                      supporting.isPlaceholder
                        ? "Placeholder drawing. Approved imagery has not been added yet."
                        : page.supportingAlt
                    }
                    showLabel={supporting.isPlaceholder}
                    imageClassName={page.supportingClassName}
                    sizes="(min-width: 768px) 58vw, 100vw"
                    quality={75}
                  />
                </div>
              </figure>
            ) : null}
            <div className={page.showSupportingImage ? "min-w-0 md:col-span-4 md:col-start-9" : "min-w-0 md:col-span-7"}>
              <h2
                id="study-heading"
                className="font-serif text-3xl leading-tight font-medium tracking-tight text-charcoal md:text-4xl"
              >
                {page.studyHeading}
              </h2>
              <p className="mt-5 text-base leading-relaxed text-charcoal">
                <Link href="/#services" className="underline-offset-4 hover:underline">
                  Return to all services
                </Link>
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="questions-heading" className="border-t border-charcoal/10">
          <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
            <h2
              id="questions-heading"
              className="max-w-3xl font-serif text-4xl leading-tight font-medium tracking-tight text-charcoal md:text-5xl"
            >
              Questions before a consultation.
            </h2>
            <div className="mt-12 max-w-2xl divide-y divide-charcoal/10 border-t border-charcoal/10">
              {page.faqs.map((faq) => (
                <div key={faq.question} className="py-6">
                  <h3 className="font-serif text-2xl font-medium tracking-tight text-charcoal md:text-3xl">
                    {faq.question}
                  </h3>
                  <p className="mt-3 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">{faq.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="considerations-heading" className="border-t border-charcoal/10">
          <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
            <Reveal>
              <h2
                id="considerations-heading"
                className="max-w-3xl font-serif text-4xl leading-tight font-medium tracking-tight text-charcoal md:text-5xl"
              >
                What the design has to resolve.
              </h2>
            </Reveal>
            <ul className="mt-12 grid gap-10 md:grid-cols-2 md:gap-x-12 md:gap-y-12">
              {page.considerations.map((item) => (
                <li key={item.title} className="border-t border-charcoal/10 pt-6">
                  <h3 className="font-serif text-2xl font-medium tracking-tight text-charcoal md:text-3xl">
                    {item.title}
                  </h3>
                  <p className="mt-3 max-w-md text-base leading-relaxed text-charcoal">{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {page.path === "/services/outdoor-kitchens" && isKitchenCollectionEnabled() ? (
          <section aria-labelledby="collection-link-heading" className="border-t border-charcoal/10">
            <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
              <h2
                id="collection-link-heading"
                className="max-w-3xl font-serif text-4xl font-medium tracking-tight text-charcoal md:text-5xl"
              >
                The kitchen collection.
              </h2>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">
                Three aluminum outdoor kitchens are drawn for Dubai villas, from a linear barbecue kitchen to an
                L-shaped kitchen for cooking and entertaining. Dimensions are nominal, and a quotation follows the
                configuration.
              </p>
              <Link
                href="/outdoor-kitchens"
                className="mt-8 inline-flex text-base text-charcoal underline decoration-charcoal/40 underline-offset-4"
              >
                View the Kitchen Collection
              </Link>
            </div>
          </section>
        ) : null}

        <section aria-labelledby="service-process-heading" className="border-t border-charcoal/10">
          <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
            <Reveal>
              <h2
                id="service-process-heading"
                className="max-w-3xl font-serif text-4xl leading-tight font-medium tracking-tight text-charcoal md:text-5xl"
              >
                {page.process?.heading ?? "From the first visit to handover."}
              </h2>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">
                {page.process?.introduction ?? "The sequence is the same whether the work is shade, a kitchen, paving, or the garden. Scope and cost are written down before construction begins."}
              </p>
            </Reveal>
            <ol className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-x-8 md:gap-y-10 lg:grid-cols-5 lg:gap-6">
              {(page.process?.steps ?? processSteps).map((step) => (
                <li key={step.number} className="border-t-2 border-sage pt-8">
                  <h3 className="font-serif text-2xl font-medium tracking-tight text-charcoal">
                    <span className="mb-4 block font-serif text-4xl leading-none text-sage">{step.number}</span>
                    {step.title}
                  </h3>
                  <p className="mt-4 text-base leading-relaxed text-charcoal">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="related-heading" className="border-t border-charcoal/10">
          <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
            <h2
              id="related-heading"
              className="font-serif text-4xl leading-tight font-medium tracking-tight text-charcoal md:text-5xl"
            >
              The rest of the outdoor room.
            </h2>
            <ul className="mt-10 grid gap-8 md:grid-cols-2">
              {related.map((item) => (
                <li key={item.path} className="border-t border-charcoal/10 pt-6">
                  <Link
                    href={item.path}
                    className="font-serif text-3xl font-medium tracking-tight text-charcoal underline-offset-4 hover:underline"
                  >
                    {item.linkLabel}
                  </Link>
                  <p className="mt-3 max-w-md text-base leading-relaxed text-charcoal">{item.linkText}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <Suspense fallback={null}>
          <ServiceJournalLinks path={page.path} />
        </Suspense>
        <ConsultationCta prominent href={enquiryHref} {...page.consultationCta} />
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
    </>
  );
}

async function ServiceJournalLinks({ path }: { path: string }) {
  await connection();
  const service = path.split("/").at(-1);
  const journal = await publicJournal().catch(() => null);
  if (!journal) return null;
  const articles = journal.articles.filter((article) => article.service === service)
    .toSorted((a, b) => (b.publicationDate ?? "").localeCompare(a.publicationDate ?? ""))
    .slice(0, 3);
  if (articles.length === 0) return null;
  return (
    <section aria-labelledby="service-journal-heading" className="border-t border-charcoal/10">
      <div className="mx-auto max-w-7xl px-6 py-16 md:px-10">
        <h2 id="service-journal-heading" className="mb-8 font-serif text-4xl">Guides for planning your project</h2>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => <JournalCard key={article.id} article={article} />)}
        </div>
      </div>
    </section>
  );
}

function RichParagraph({ parts }: { parts: readonly TextPart[] }) {
  return (
    <p className="mt-5 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">
      {parts.map((part, index) =>
        part.kind === "link" ? (
          <Link
            key={`${part.href}-${index}`}
            href={part.href}
            className="underline decoration-charcoal/40 underline-offset-4 hover:decoration-charcoal"
          >
            {part.label}
          </Link>
        ) : (
          <span key={index}>{part.value}</span>
        ),
      )}
    </p>
  );
}
