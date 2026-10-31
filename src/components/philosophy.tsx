import { Reveal } from "@/components/reveal";

export function Philosophy() {
  return (
    <section id="about" aria-labelledby="about-heading" className="border-t border-charcoal/10">
      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-16 md:grid-cols-12 md:items-start md:gap-12 md:px-10 md:py-24">
        <Reveal className="md:col-span-5">
          <p className="flex items-center gap-3 text-xs tracking-[0.28em] text-charcoal uppercase">
            <span className="h-px w-8 bg-sage" aria-hidden="true" />
            About
          </p>
          <h2
            id="about-heading"
            className="mt-5 font-serif text-4xl leading-tight font-medium tracking-tight text-charcoal md:text-5xl"
          >
            One studio, from drawing to construction.
          </h2>
        </Reveal>
        <Reveal className="md:col-span-6 md:col-start-7" delay={80}>
          <div className="space-y-5 text-base leading-relaxed text-charcoal md:text-lg">
            <p>
              The work starts with design thinking: how a household gathers, how light moves, and what
              the existing architecture gives the garden. Materials are then chosen for the climate, for
              touch, and for how they meet the house.
            </p>
            <p>
              Coordination stays in one studio. Drawings, trades, and the order of the build are held
              together, so the craftsmanship of the outdoor room follows the thinking that shaped it.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
