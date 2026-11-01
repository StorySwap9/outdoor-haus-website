import { PlaceholderImage } from "@/components/placeholder-image";
import { Reveal } from "@/components/reveal";
import { projects } from "@/content/home";
import { resolvePublicImage } from "@/lib/public-image";

export function SelectedWork() {
  const [lead, ...rest] = projects;

  return (
    <section id="projects" aria-labelledby="projects-heading" className="border-t border-charcoal/10">
      <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
        <Reveal>
          <p className="flex items-center gap-3 text-xs tracking-[0.28em] text-charcoal uppercase">
            <span className="h-px w-8 bg-sage" aria-hidden="true" />
            Concepts
          </p>
          <h2
            id="projects-heading"
            className="mt-5 max-w-3xl font-serif text-4xl leading-tight font-medium tracking-tight text-charcoal md:text-5xl"
          >
            Design Concepts.
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">
            Explore concepts for outdoor kitchens, garden courtyards, and shaded lounges. These visual
            studies illustrate design possibilities; they do not depict completed Outdoor Haus projects
            or specific properties.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-12 lg:grid-cols-12 lg:gap-8">
          <Reveal className="lg:col-span-7">
            <ProjectCard project={lead} sizes="(min-width: 1024px) 58vw, 100vw" featured />
          </Reveal>
          <div className="grid gap-12 lg:col-span-5">
            {rest.map((project, index) => (
              <Reveal key={project.title} delay={80 + index * 70}>
                <ProjectCard project={project} sizes="(min-width: 1024px) 34vw, 100vw" />
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function ProjectCard({
  project,
  sizes,
  featured = false,
}: {
  project: (typeof projects)[number];
  sizes: string;
  featured?: boolean;
}) {
  const media = resolvePublicImage(project.image, project.fallback);

  return (
    <article className="group">
      <div
        className="relative aspect-[3/2] overflow-hidden border border-charcoal/10"
      >
        <PlaceholderImage
          src={media.src}
          alt={media.isPlaceholder ? project.placeholderAlt : project.alt}
          label={media.isPlaceholder ? "Placeholder" : "Concept"}
          showLabel
          imageClassName={project.imageClassName}
          sizes={sizes}
          quality={media.isPlaceholder ? undefined : 100}
        />
      </div>
      <p className="mt-5 text-xs tracking-[0.22em] text-charcoal uppercase">
        {project.status === "concept" ? "Concept" : project.status === "draft" ? "Draft" : project.status}
      </p>
      <h3
        className={`mt-3 font-serif font-medium tracking-tight text-charcoal ${
          featured ? "text-3xl md:text-4xl" : "text-2xl md:text-3xl"
        }`}
      >
        {project.title}
      </h3>
      <p className="mt-3 max-w-md text-base leading-relaxed text-charcoal">{project.note}</p>
    </article>
  );
}
