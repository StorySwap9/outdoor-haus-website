import Link from "next/link";
import { PlaceholderImage } from "@/components/placeholder-image";
import { Reveal } from "@/components/reveal";
import { services } from "@/content/home";
import { resolvePublicImage } from "@/lib/public-image";

const featureId = "outdoor-features";

function hasServicePage(
  service: (typeof services)[number],
): service is Extract<(typeof services)[number], { href: string }> {
  return "href" in service;
}

export function Services() {
  const primary = services.filter(hasServicePage);
  const features = services.find((service) => service.id === featureId);
  const featureMedia = features ? resolvePublicImage(features.image, features.fallback) : null;

  return (
    <section id="services" aria-labelledby="services-heading" className="border-t border-charcoal/10">
      <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
        <Reveal>
          <p className="flex items-center gap-3 text-xs tracking-[0.28em] text-charcoal uppercase">
            <span className="h-px w-8 bg-sage" aria-hidden="true" />
            Services
          </p>
          <h2
            id="services-heading"
            className="mt-5 max-w-3xl font-serif text-4xl leading-tight font-medium tracking-tight text-charcoal md:text-5xl"
          >
            The outdoor room, considered in parts.
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">
            Kitchens, shade, paving, planting, and garden features are considered together. Images
            illustrate design concepts rather than completed installations.
          </p>
        </Reveal>

        <ul className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-x-8 md:gap-y-12">
          {primary.map((service, index) => {
            const media = resolvePublicImage(service.image, service.fallback);
            const className =
              "group block h-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal";

            return (
              <li key={service.id} id={service.id} className="min-w-0">
                <Reveal delay={index * 70} className="h-full">
                  <Link href={service.href} className={className}>
                    <article className="h-full">
                      <div className="relative aspect-[4/3] overflow-hidden border border-charcoal/10 transition-colors duration-300 group-hover:border-charcoal/40">
                        <PlaceholderImage
                          src={media.src}
                          alt={media.isPlaceholder ? service.placeholderAlt : service.alt}
                          showLabel={media.isPlaceholder}
                          imageClassName={service.imageClassName}
                          sizes="(min-width: 768px) 40vw, 100vw"
                          quality={media.isPlaceholder ? undefined : 75}
                        />
                      </div>
                      <h3 className="mt-5 font-serif text-3xl font-medium tracking-tight text-charcoal underline-offset-4 group-hover:underline">
                        {service.title}
                      </h3>
                      <p className="mt-3 max-w-md text-base leading-relaxed text-charcoal">{service.description}</p>
                    </article>
                  </Link>
                </Reveal>
              </li>
            );
          })}
        </ul>

        {features && featureMedia ? (
          <div id={features.id} className="mt-16 border-t border-charcoal/10 pt-16 md:mt-24 md:pt-24">
            <div className="grid grid-cols-1 items-end gap-8 md:grid-cols-12">
              <figure className="group min-w-0 md:col-span-7">
                <div className="relative aspect-[3/2] overflow-hidden border border-charcoal/10">
                  <PlaceholderImage
                    src={featureMedia.src}
                    alt={featureMedia.isPlaceholder ? features.placeholderAlt : features.alt}
                    showLabel={featureMedia.isPlaceholder}
                    imageClassName={features.imageClassName}
                    sizes="(min-width: 768px) 58vw, 100vw"
                    quality={featureMedia.isPlaceholder ? undefined : 75}
                  />
                </div>
              </figure>
              <div className="min-w-0 md:col-span-4 md:col-start-9">
                <h3 className="font-serif text-3xl font-medium tracking-tight text-charcoal md:text-4xl">
                  {features.title}
                </h3>
                <p className="mt-5 max-w-md text-base leading-relaxed text-charcoal md:text-lg">
                  {features.description}
                </p>
                <p className="mt-5 max-w-md text-base leading-relaxed text-charcoal">
                  Concept design shown for illustration; not a completed installation.
                </p>
                <Link
                  href="/contact"
                  className="mt-8 inline-flex h-12 items-center justify-center border border-charcoal px-6 text-sm tracking-wide text-charcoal transition-colors duration-300 hover:bg-charcoal hover:text-sand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
                >
                  Request a Consultation
                </Link>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
