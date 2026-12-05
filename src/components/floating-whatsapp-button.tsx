"use client";

import { usePathname } from "next/navigation";
import { WhatsAppButton } from "@/components/whatsapp-button";

export function FloatingWhatsAppButton({ collectionEnabled }: { collectionEnabled: boolean }) {
  const pathname = usePathname();
  const dockedOnMobile = collectionEnabled && (pathname === "/outdoor-kitchens" || pathname.startsWith("/outdoor-kitchens/"));
  return <WhatsAppButton hiddenOnMobile={dockedOnMobile} />;
}
