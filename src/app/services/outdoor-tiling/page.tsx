import type { Metadata } from "next";
import { ServicePage } from "@/components/service-page";
import { outdoorTilingService, serviceMetadata } from "@/content/services";

export const metadata: Metadata = serviceMetadata(outdoorTilingService);

export default function OutdoorTilingServicePage() {
  return <ServicePage page={outdoorTilingService} />;
}
