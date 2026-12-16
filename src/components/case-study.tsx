import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PlaceholderImage } from "@/components/placeholder-image";
import { contactPath } from "@/lib/enquiry-schema";
import type { CaseStudy } from "@/content/case-studies";

export function CaseStudyArticle({
  study,
  images,
}: {
  study: CaseStudy;
  images: readonly { src: string; alt: string }[];
}) {
  return (
    <article className="bg-sand">
      <header className="mx-auto max-w-7xl px-6 pt-16 pb-12 md:px-10 md:pt-24">
        <Breadcrumbs
          items={[
            { name: "Home", path: "/" },
            { name: study.title, path: `/projects/${study.slug}` },
          ]}
        />
        <p className="mt-6 text-xs tracking-[0.28em] text-charcoal uppercase">Completed project</p>
        <h1 className="mt-4 max-w-4xl font-serif text-4xl leading-tight font-medium tracking-tight text-balance text-charcoal md:text-6xl">
          {study.title}
        </h1>
        {study.community ? <p className="mt-5 text-base text-charcoal md:text-lg">{study.community}</p> : null}
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">{study.summary}</p>
      </header>
      <div className="mx-auto grid max-w-7xl gap-6 px-6 md:px-10">
        {images.map((image) => (
          <figure key={image.src} className="relative aspect-[3/2] overflow-hidden border border-charcoal/10">
            <PlaceholderImage src={image.src} alt={image.alt} showLabel={false} sizes="(min-width: 1280px) 1152px, 100vw" quality={75} />
          </figure>
        ))}
      </div>
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-12 md:px-10 md:py-24">
        <div className="md:col-span-7">
          <h2 className="font-serif text-3xl font-medium tracking-tight text-charcoal md:text-4xl">What was built</h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">{study.scope}</p>
        </div>
        <div className="md:col-span-4 md:col-start-9">
          <h2 className="font-serif text-2xl font-medium tracking-tight text-charcoal">Services</h2>
          <ul className="mt-4 space-y-2 text-base text-charcoal">
            {study.services.map((service) => (
              <li key={service}>{service}</li>
            ))}
          </ul>
          <Link
            href={contactPath()}
            className="mt-8 inline-flex h-12 items-center justify-center bg-charcoal px-6 text-sm tracking-wide text-sand"
          >
            Request a Consultation
          </Link>
        </div>
      </div>
    </article>
  );
}
