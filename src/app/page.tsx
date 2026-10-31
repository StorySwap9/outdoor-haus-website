import { ConsultationCta } from "@/components/consultation-cta";
import { Hero } from "@/components/hero";
import { Philosophy } from "@/components/philosophy";
import { Process } from "@/components/process";
import { SelectedWork } from "@/components/selected-work";
import { Services } from "@/components/services";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        <Hero />
        <Philosophy />
        <Services />
        <SelectedWork />
        <Process />
        <ConsultationCta />
      </main>
      <SiteFooter />
    </>
  );
}
