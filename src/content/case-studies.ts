const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type CaseStudyImage = {
  src: string;
  alt: string;
};

export type CaseStudy = {
  slug: string;
  title: string;
  summary: string;
  scope: string;
  services: readonly string[];
  community: string;
  images: readonly CaseStudyImage[];
  approved: boolean;
};

export function isPublishableCaseStudy(study: CaseStudy) {
  if (!study.approved) return false;
  if (!slugPattern.test(study.slug)) return false;
  if (study.title.trim().length < 3 || study.summary.trim().length < 20 || study.scope.trim().length < 20) {
    return false;
  }
  if (study.services.length === 0 || study.services.some((service) => service.trim().length === 0)) return false;
  return (
    study.images.length > 0 &&
    study.images.every(
      (image) => image.alt.trim().length > 0 && image.src.startsWith("/") && !image.src.includes(".."),
    )
  );
}

/** Approved studies only. Leave this empty until a real project is supplied and approved. */
export const caseStudies: readonly CaseStudy[] = [];

export function visibleCaseStudies(studies: readonly CaseStudy[] = caseStudies) {
  return studies.filter(isPublishableCaseStudy);
}

export const publishedCaseStudies = visibleCaseStudies();
