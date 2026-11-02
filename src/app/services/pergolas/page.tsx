import type { Metadata } from "next";
import { ServicePage } from "@/components/service-page";
import { pergolaService, serviceMetadata } from "@/content/services";

export const metadata: Metadata = serviceMetadata(pergolaService);

export default function PergolaServicePage() {
  return <ServicePage page={pergolaService} />;
}
