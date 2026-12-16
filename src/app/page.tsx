import { ConsultationCta } from "@/components/consultation-cta";
import { Hero } from "@/components/hero";
import { Philosophy } from "@/components/philosophy";
import { Process } from "@/components/process";
import { SelectedWork } from "@/components/selected-work";
import { Services } from "@/components/services";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeaderBar } from "@/components/site-header-bar";

export default function Home() {
  return (
    <>
      <SiteHeaderBar />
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
