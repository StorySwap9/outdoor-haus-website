import Link from "next/link";
import { PlaceholderImage } from "@/components/placeholder-image";
import { Reveal } from "@/components/reveal";
import { services } from "@/content/home";
import { resolvePublicImage } from "@/lib/public-image";

export function Services() {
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
            Four ways the garden can take shape.
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">
            Outdoor kitchens, shade, planting, and garden features are considered together to create a
            cohesive outdoor space. Images illustrate design concepts rather than completed installations.
          </p>
        </Reveal>

        <ul className="mt-12 grid gap-10 md:grid-cols-2 md:gap-x-8 md:gap-y-12">
          {services.map((service, index) => {
            const media = resolvePublicImage(service.image, service.fallback);
            const href = "href" in service && service.href ? service.href : `#${service.id}`;
            const className =
              "group block h-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal";

            const card = (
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
            );

            return (
              <li key={service.id} id={service.id}>
                <Reveal delay={index * 70} className="h-full">
                  {href.startsWith("/") ? (
                    <Link href={href} className={className}>
                      {card}
                    </Link>
                  ) : (
                    <a href={href} className={className}>
                      {card}
                    </a>
                  )}
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
