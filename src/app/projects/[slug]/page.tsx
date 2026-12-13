import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudyArticle } from "@/components/case-study";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { publishedCaseStudies } from "@/content/case-studies";
import { site } from "@/config/site";
import { resolvePublicImage } from "@/lib/public-image";

export const instant = false;

type ProjectPageProps = PageProps<"/projects/[slug]">;

async function findStudy(params: ProjectPageProps["params"]) {
  const { slug } = await params;
  const study = publishedCaseStudies.find((item) => item.slug === slug);
  if (!study) notFound();
  const images = study.images.map((image) => {
    const media = resolvePublicImage(image.src, "/placeholders/study-01.png");
    return { src: media.src, alt: image.alt, placeholder: media.isPlaceholder };
  });
  if (images.some((image) => image.placeholder)) notFound();
  return { study, images };
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { study } = await findStudy(params);
  const title = study.title;
  const description = study.summary;
  const path = `/projects/${study.slug}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} | ${site.name}`,
      description,
      url: path,
      locale: "en_AE",
      type: "article",
      siteName: site.name,
    },
  };
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { study, images } = await findStudy(params);
  return (
    <>
      <SiteHeader />
      <main id="main">
        <CaseStudyArticle study={study} images={images} />
      </main>
      <SiteFooter />
    </>
  );
}
