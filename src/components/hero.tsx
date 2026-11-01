import Link from "next/link";
import { PlaceholderImage } from "@/components/placeholder-image";
import { site } from "@/config/site";
import { hero } from "@/content/home";
import { resolvePublicImage } from "@/lib/public-image";

export function Hero() {
  const media = resolvePublicImage(hero.image, hero.fallback);

  return (
    <section id="top" aria-labelledby="hero-heading" className="bg-sand">
      <div className="relative aspect-video w-full md:aspect-auto md:h-[62vh] md:max-h-[760px]">
        <PlaceholderImage
          src={media.src}
          alt={media.isPlaceholder ? hero.placeholderAlt : hero.alt}
          label={media.isPlaceholder ? "Placeholder" : "Concept"}
          showLabel
          imageClassName={hero.imageClassName}
          sizes="100vw"
          quality={100}
          priority
        />
      </div>
      <div className="relative z-10 -mt-12 border-t border-charcoal/10 bg-sand px-6 pt-8 pb-12 md:-mt-20 md:px-10 md:pt-12 md:pb-16">
        <div className="mx-auto w-full max-w-7xl">
          <p className="text-xs tracking-[0.28em] text-charcoal uppercase">{site.tagline}</p>
          <h1
            id="hero-heading"
            className="mt-4 max-w-4xl font-serif text-[2.6rem] leading-[1.05] font-medium tracking-tight text-balance text-charcoal sm:text-6xl lg:text-7xl"
          >
            Outdoor Living, Beautifully Considered.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">
            Outdoor Haus is a boutique design-and-build studio in Dubai. We shape outdoor kitchens,
            shade, landscape, and the details that make a garden feel complete.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#projects"
              className="inline-flex h-12 items-center justify-center bg-charcoal px-6 text-sm tracking-wide text-sand transition-opacity duration-300 hover:opacity-90"
            >
              Explore Design Concepts
            </a>
            <Link
              href="/contact"
              className="inline-flex h-12 items-center justify-center border border-charcoal px-6 text-sm tracking-wide text-charcoal transition-colors duration-300 hover:bg-charcoal hover:text-sand"
            >
              Start Your Project
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
