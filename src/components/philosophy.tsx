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
            Thoughtfully Designed. Beautifully Built.
          </h2>
        </Reveal>
        <Reveal className="md:col-span-6 md:col-start-7" delay={80}>
          <div className="space-y-5 text-base leading-relaxed text-charcoal md:text-lg">
            <p>
              Outdoor Haus is a boutique outdoor design-and-build studio in Dubai. We combine architectural
              design expertise with practical construction knowledge to create outdoor spaces that look
              beautiful, work well and suit the local climate.
            </p>
            <p>
              We coordinate your project from initial consultation to handover. Through our supplier relationships,
              we offer options for different budgets without compromising on quality, workmanship or attention to detail.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
