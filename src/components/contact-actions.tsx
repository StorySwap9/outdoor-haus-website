import { getContactLinks } from "@/config/site";

const buttonClass =
  "inline-flex h-12 items-center justify-center px-6 text-sm tracking-wide transition-opacity duration-300 hover:opacity-90";

export function ContactActions({ appearance }: { appearance: "sage" | "sand" }) {
  const links = getContactLinks();

  if (links.length === 0) {
    return (
      <p className={appearance === "sage" ? "text-2xl leading-snug text-sand" : "text-base leading-relaxed text-charcoal"}>
        Email, phone, and WhatsApp will be published here.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      {links.map((link) => (
        <li key={link.href}>
          <a
            href={link.href}
            className={
              appearance === "sage"
                ? `${buttonClass} bg-sand text-charcoal`
                : "text-base text-charcoal underline-offset-4 hover:underline"
            }
            {...(link.external
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
          >
            {link.label}
          </a>
        </li>
      ))}
    </ul>
  );
}
