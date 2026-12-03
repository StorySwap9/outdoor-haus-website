export const site = {
  name: "Outdoor Haus",
  tagline: "Thoughtfully Designed. Beautifully Built.",
  description:
    "Outdoor Haus is a boutique outdoor design-and-build studio in Dubai. Outdoor kitchens, pergolas, landscaping, and garden features, thoughtfully designed and beautifully built.",
  location: "Dubai, United Arab Emirates",
  url: "https://outdoorhaus.ae",
} as const;

/**
 * Public contact details. Leave a field as an empty string until the real
 * value is confirmed. Do not add a guessed phone number or profile URL.
 * whatsappNumber: digits only, with country code, no plus sign.
 */
export const contact = {
  email: "",
  phone: "",
  whatsappNumber: "971585758644",
  instagramUrl: "https://www.instagram.com/outdoor.haus/",
};

export const navigation = [
  { href: "/#top", id: "top", label: "Home" },
  { href: "/services/pergolas", id: "nav-pergolas", label: "Pergolas" },
  { href: "/services/outdoor-kitchens", id: "nav-kitchens", label: "Kitchens", footerLabel: "Outdoor kitchens" },
  { href: "/services/landscaping", id: "nav-gardens", label: "Gardens" },
  { href: "/services/outdoor-tiling", id: "nav-tiling", label: "Tiling", footerLabel: "Outdoor tiling" },
  { href: "/#projects", id: "projects", label: "Concepts", footerLabel: "Design Concepts" },
  { href: "/#about", id: "about", label: "About" },
  { href: "/journal", id: "journal", label: "Journal" },
  { href: "/contact", id: "contact", label: "Contact" },
] as const;

const whatsappMessage = "Hello Outdoor Haus, I'd like to discuss an outdoor design and build project.";

export function whatsAppHrefFor(number: string, message = whatsappMessage) {
  const digits = number.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) {
    return null;
  }

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function getWhatsAppHref(message?: string) {
  return whatsAppHrefFor(contact.whatsappNumber, message);
}

export type ContactLink = {
  href: string;
  label: string;
  external: boolean;
};

export function getContactLinks(): ContactLink[] {
  const links: ContactLink[] = [];
  const email = contact.email.trim();
  const phone = contact.phone.trim();
  if (email) {
    links.push({ href: `mailto:${email}`, label: email, external: false });
  }

  if (phone) {
    links.push({
      href: `tel:${phone.replace(/[^\d+]/g, "")}`,
      label: phone,
      external: false,
    });
  }

  const whatsappHref = getWhatsAppHref();
  if (whatsappHref) {
    links.push({
      href: whatsappHref,
      label: "WhatsApp",
      external: true,
    });
  }

  return links;
}

export function getInstagramUrl() {
  const url = contact.instagramUrl.trim();
  return url.length > 0 ? url : null;
}
