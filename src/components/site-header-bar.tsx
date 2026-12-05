import { WhatsAppButton } from "@/components/whatsapp-button";
import { SiteHeader } from "@/components/site-header";
import { isKitchenCollectionEnabled } from "@/lib/kitchen-flag";

export function SiteHeaderBar({ dockMobileWhatsApp = false }: { dockMobileWhatsApp?: boolean } = {}) {
  return <SiteHeader showKitchenCollection={isKitchenCollectionEnabled()} mobileAction={dockMobileWhatsApp ? <WhatsAppButton docked /> : null} />;
}
