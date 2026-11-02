import type { Metadata } from "next";
import { ServicePage } from "@/components/service-page";
import { landscapingService, serviceMetadata } from "@/content/services";

export const metadata: Metadata = serviceMetadata(landscapingService);

export default function LandscapingServicePage() {
  return <ServicePage page={landscapingService} />;
}
