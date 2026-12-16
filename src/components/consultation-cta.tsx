import Link from "next/link";
import { Reveal } from "@/components/reveal";
import { getContactLinks } from "@/config/site";

export function ConsultationCta({
  prominent = false,
  heading = "Begin with a conversation.",
  description = "Tell us about the terrace, garden, or outdoor room you are considering.",
  buttonLabel = "Request a Consultation",
  href = "/contact",
}: {
  prominent?: boolean;
  heading?: string;
  description?: string;
  buttonLabel?: string;
  href?: string;
}) {
  const links = getContactLinks();

  return (
    <section id="contact" aria-labelledby="contact-heading" className="bg-sage text-sand">
      <div className="mx-auto max-w-4xl px-6 py-20 text-center md:px-10 md:py-28">
        <Reveal>
          <h2
            id="contact-heading"
            className="font-serif text-4xl leading-tight font-medium tracking-tight text-balance md:text-6xl"
          >
            {heading}
          </h2>
          <p className="mx-auto mt-6 max-w-2xl text-2xl leading-snug text-sand">
            {description}
          </p>
          <div className="mt-10 flex flex-col items-center gap-4">
            <Link
              href={href}
              className={
                prominent
                  ? `inline-flex min-h-16 items-center justify-center bg-sand text-lg tracking-wide text-charcoal transition-opacity duration-300 hover:opacity-90 ${buttonLabel === "Request a Consultation" ? "min-w-72 px-12" : "w-full max-w-md px-6 py-4"}`
                  : "inline-flex h-12 items-center justify-center bg-sand px-8 text-sm tracking-wide text-charcoal transition-opacity duration-300 hover:opacity-90"
              }
            >
              {buttonLabel}
            </Link>
            {links.length > 0 ? (
              <ul className="flex flex-col items-center gap-2 sm:flex-row sm:gap-6">
                {links.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-2xl leading-snug text-sand underline-offset-4 hover:underline"
                      {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
