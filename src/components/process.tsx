import { Reveal } from "@/components/reveal";
import { processSteps } from "@/content/home";

export function Process() {
  return (
    <section id="process" aria-labelledby="process-heading" className="border-t border-charcoal/10">
      <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
        <Reveal>
          <p className="flex items-center gap-3 text-xs tracking-[0.28em] text-charcoal uppercase">
            <span className="h-px w-8 bg-sage" aria-hidden="true" />
            Our Process
          </p>
          <h2
            id="process-heading"
            className="mt-5 max-w-3xl font-serif text-4xl leading-tight font-medium tracking-tight text-charcoal md:text-5xl"
          >
            A clear path from first visit to handover.
          </h2>
        </Reveal>

        <ol className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-x-8 md:gap-y-10 lg:grid-cols-5 lg:gap-6">
          {processSteps.map((step, index) => (
            <li key={step.number}>
              <Reveal delay={index * 60} className="h-full">
                <article className="h-full border-t-2 border-sage pt-8">
                  <h3 className="font-serif text-2xl font-medium tracking-tight text-charcoal">
                    <span className="mb-6 block font-serif text-5xl leading-none text-sage">
                      {step.number}
                    </span>
                    {step.title}
                  </h3>
                  <p className="mt-4 text-base leading-relaxed text-charcoal">{step.body}</p>
                </article>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
