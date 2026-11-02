import type { Metadata } from "next";
import { ServicePage } from "@/components/service-page";
import { outdoorKitchenService, serviceMetadata } from "@/content/services";

export const metadata: Metadata = serviceMetadata(outdoorKitchenService);

export default function OutdoorKitchenServicePage() {
  return <ServicePage page={outdoorKitchenService} />;
}
