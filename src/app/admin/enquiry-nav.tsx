import Link from "next/link";

export function EnquiryAdminNav({
  current,
  className = "mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-charcoal",
}: {
  current: "consultations" | "kitchens" | "journal";
  className?: string;
}) {
  const item = (href: string, label: string, active: boolean) => (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`underline-offset-4 ${active ? "font-medium underline" : "hover:underline"}`}
    >
      {label}
    </Link>
  );
  return (
    <nav aria-label="Administration" className={className}>
      {item("/admin/consultations", "General consultations", current === "consultations")}
      {item("/admin/enquiries", "Kitchen enquiries", current === "kitchens")}
      {item("/admin/journal", "Journal", current === "journal")}
    </nav>
  );
}
