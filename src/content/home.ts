/**
 * Approved files live at the `image` paths. Missing files fall back
 * to the local placeholder drawings in /public/placeholders.
 *
 * Hero:      public/images/hero.jpg
 * Services:  public/images/services/*.jpg
 * Concepts:  public/images/projects/*.jpg
 *
 * The JPG files currently in those folders are AI-generated design
 * concepts. They are not photographs of completed projects.
 */
export const hero = {
  image: "/images/hero.jpg",
  fallback: "/placeholders/hero.png",
  alt: "Design concept of an evening terrace, with a pool edge, a dining table, a lounge under a timber pergola, and a stone outdoor kitchen among palms.",
  placeholderAlt:
    "Placeholder architectural drawing of a house and pergola. Approved imagery has not been added yet.",
  imageClassName: "object-[center_46%]",
};

export const services = [
  {
    id: "outdoor-kitchens",
    title: "Outdoor Kitchens & BBQ",
    description:
      "Custom outdoor kitchens and built-in BBQ areas with practical layouts, quality finishes and appliances suited to your lifestyle.",
    image: "/images/services/outdoor-kitchens.jpg",
    fallback: "/placeholders/service-kitchens.png",
    alt: "Design concept of a stone outdoor kitchen island with four woven stools, a built-in grill, and a slatted timber wall beside a pool.",
    placeholderAlt:
      "Placeholder drawing of an outdoor kitchen. Approved imagery has not been added yet.",
    imageClassName: "object-center",
    href: "/services/outdoor-kitchens",
  },
  {
    id: "pergolas",
    title: "Pergolas & Shading",
    description:
      "Fixed and motorized louvered pergolas, solid roofs and integrated LED lighting, designed to complement your villa.",
    image: "/images/services/pergolas.jpg",
    fallback: "/placeholders/service-pergolas.png",
    alt: "Design concept of a black steel pergola with a timber ceiling over a dining table and lounge, with a lawn in the foreground.",
    placeholderAlt: "Placeholder drawing of a pergola. Approved imagery has not been added yet.",
    imageClassName: "object-center",
    href: "/services/pergolas",
  },
  {
    id: "landscaping",
    title: "Landscaping & Hardscaping",
    description:
      "Complete villa garden renovations, including paving, decking, planting, irrigation and garden lighting.",
    image: "/images/services/landscaping.jpg",
    fallback: "/placeholders/service-landscape.png",
    alt: "Design concept of a garden with a lawn, stone paths, raised planters, olive trees, and a fire seat at the far end.",
    placeholderAlt:
      "Placeholder drawing of terraced landscape levels. Approved imagery has not been added yet.",
    imageClassName: "object-[55%_center]",
    href: "/services/landscaping",
  },
  {
    id: "outdoor-tiling",
    title: "Outdoor Tiling",
    description:
      "Outdoor porcelain tiles and paving for patios, terraces and pool surrounds, with quality materials and professional installation.",
    image: "/images/projects/garden-courtyard.jpg",
    fallback: "/placeholders/study-02.png",
    alt: "Design concept of a garden courtyard paved with large square tiles, pebble joints, planted beds, and two fountains.",
    placeholderAlt:
      "Placeholder drawing of a paved courtyard. Approved imagery has not been added yet.",
    imageClassName: "object-center",
    href: "/services/outdoor-tiling",
  },
  {
    id: "outdoor-features",
    title: "Outdoor Features",
    description:
      "Create a welcoming garden with custom seating, fire features, water features and outdoor lighting.",
    image: "/images/services/outdoor-features.jpg",
    fallback: "/placeholders/service-features.png",
    alt: "Design concept of a stone fire pit in front of a sofa, with a water wall, an olive tree, and warm uplighting.",
    placeholderAlt:
      "Placeholder drawing of an outdoor feature. Approved imagery has not been added yet.",
    imageClassName: "object-center",
  },
] as const;

export const projects = [
  {
    status: "concept",
    title: "Kitchen and Pergola",
    note: "Concept design shown for illustration; not a completed installation.",
    image: "/images/projects/kitchen-pergola.jpg",
    fallback: "/placeholders/study-01.png",
    alt: "Design concept of an outdoor kitchen and dining table under a timber pergola, beside a pool.",
    placeholderAlt:
      "Placeholder drawing for a terrace concept. Approved imagery has not been added yet.",
    featured: true,
    imageClassName: "object-center",
  },
  {
    status: "concept",
    title: "Garden Courtyard",
    note: "Concept design shown for illustration; not a completed installation.",
    image: "/images/projects/garden-courtyard.jpg",
    fallback: "/placeholders/study-02.png",
    alt: "Design concept of a garden courtyard with a stone path, two fountains, olive trees, and planted beds.",
    placeholderAlt:
      "Placeholder drawing for a garden concept. Approved imagery has not been added yet.",
    featured: false,
    imageClassName: "object-center",
  },
  {
    status: "concept",
    title: "Pergola Lounge",
    note: "Concept design shown for illustration; not a completed installation.",
    image: "/images/projects/pergola-lounge.png",
    fallback: "/placeholders/study-03.png",
    alt: "Design concept of a lounge and round fire pit under a timber pergola, with lanterns and an olive tree.",
    placeholderAlt:
      "Placeholder drawing for a pergola concept. Approved imagery has not been added yet.",
    featured: false,
    imageClassName: "object-center",
  },
] as const;

export const processSteps = [
  {
    number: "01",
    title: "Consultation",
    body: "We discuss your ideas, assess your outdoor space and understand your requirements and budget.",
  },
  {
    number: "02",
    title: "Design",
    body: "We develop a design proposal with a layout, suitable materials and finishes tailored to your home.",
  },
  {
    number: "03",
    title: "Quotation",
    body: "We provide a clear quotation outlining the agreed scope and costs before work begins.",
  },
  {
    number: "04",
    title: "Construction",
    body: "We coordinate suppliers, trades and installation, with attention to quality and the agreed design.",
  },
  {
    number: "05",
    title: "Handover",
    body: "We review the finished work with you and explain how to care for your new outdoor space.",
  },
] as const;
