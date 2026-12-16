import { getWhatsAppHref } from "@/config/site";

export function WhatsAppButton({ docked = false, hiddenOnMobile = false }: { docked?: boolean; hiddenOnMobile?: boolean } = {}) {
  const href = getWhatsAppHref();

  if (!href) {
    return null;
  }

  const link = (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Outdoor Haus on WhatsApp"
      data-whatsapp-dock={docked ? "" : undefined}
      data-whatsapp-floating={docked ? undefined : ""}
      className={`flex items-center justify-center rounded-full bg-charcoal text-sand ${docked
        ? "h-11 w-11 lg:hidden"
        : "fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 h-14 w-14 md:right-6"} ${hiddenOnMobile ? "max-lg:hidden!" : ""}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-7 w-7 fill-current">
        <path d="M20.5 3.5A11 11 0 0 0 2.1 16.7L1 23l6.5-1.1A11 11 0 0 0 12 23a11 11 0 0 0 8.5-19.5ZM12 21a9 9 0 0 1-4.6-1.3l-.3-.2-3.9.6.7-3.8-.2-.3A9 9 0 1 1 12 21Zm5-6.7c-.3-.1-1.6-.8-1.8-.9s-.4-.1-.6.1-.7.9-.8 1-.3.2-.6.1a7.4 7.4 0 0 1-2.2-1.4 8.2 8.2 0 0 1-1.5-1.9c-.2-.3 0-.4.1-.6l.4-.5.2-.3a.5.5 0 0 0 0-.5c-.1-.1-.6-1.4-.8-1.9s-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4 15 15 0 0 0 1.5.6 3.6 3.6 0 0 0 1.7.1 2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.2-.2-.5-.3Z" />
      </svg>
    </a>
  );

  // The header already landmarks the docked control. The floating control is
  // fixed, so this landmark stays out of the document flow.
  if (docked) return link;
  return (
    <aside aria-label="WhatsApp" className="absolute size-0 overflow-visible">
      {link}
    </aside>
  );
}
