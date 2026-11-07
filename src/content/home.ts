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
      "Counters, fire, and storage planned as one outdoor room, composed with the terrace rather than set down on it.",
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
      "Shade structures that temper the sun and give the garden a clear edge, proportioned to the house beside them.",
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
      "Planting, stone, and changes of level arranged so paths, terraces, and green have a calm order.",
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
      "Porcelain and other outdoor surfaces detailed for gardens, patios, and terraces, with falls, joints, and edges drawn into the plan.",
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
      "Fire, water, seating, and light treated as part of the architecture of the garden.",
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
    body: "A site visit and a conversation about how you want to live outside, including light, levels, and the existing architecture.",
  },
  {
    number: "02",
    title: "Design",
    body: "A proposal for layout, materials, and the character of the space, drawn so the next decisions are clear.",
  },
  {
    number: "03",
    title: "Quotation",
    body: "A written scope and cost for the agreed design, shared before construction begins.",
  },
  {
    number: "04",
    title: "Construction",
    body: "The build proceeds with the design kept in view, so details are resolved rather than improvised.",
  },
  {
    number: "05",
    title: "Handover",
    body: "A walk through the space with you, covering how it is made and how to live with it.",
  },
] as const;
