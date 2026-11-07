import type { Metadata } from "next";
import { site } from "@/config/site";

export type ServiceConsideration = {
  title: string;
  body: string;
};

export type TextPart =
  | { kind: "text"; value: string }
  | { kind: "link"; href: string; label: string };

export type ServiceSection = {
  id: string;
  heading: string;
  paragraphs: readonly (readonly TextPart[])[];
};

export type ServiceFaq = {
  question: string;
  answer: string;
};

function text(value: string): TextPart {
  return { kind: "text", value };
}

function link(href: string, label: string): TextPart {
  return { kind: "link", href, label };
}

export type ServicePageContent = {
  path: string;
  seoTitle: string;
  description: string;
  eyebrow: string;
  heading: string;
  lead: string;
  body: string;
  image: string;
  fallback: string;
  imageAlt: string;
  imageClassName: string;
  supportingImage: string;
  supportingFallback: string;
  supportingAlt: string;
  supportingClassName: string;
  studyHeading: string;
  imageNote: string;
  showSupportingImage: boolean;
  considerations: readonly ServiceConsideration[];
  sections: readonly ServiceSection[];
  materials?: {
    heading: string;
    introduction: string;
    options: readonly ServiceConsideration[];
  };
  process?: {
    heading: string;
    introduction: string;
    steps: readonly { number: string; title: string; body: string }[];
  };
  consultationCta?: { heading: string; description: string; buttonLabel: string };
  faqs: readonly ServiceFaq[];
  linkLabel: string;
  linkText: string;
};

export const pergolaService = {
  path: "/services/pergolas",
  seoTitle: "Pergola Design & Installation in Dubai",
  description:
    "Pergola design for a Dubai villa: shade, structure, roofing, lighting, and drainage, planned with the house. Arrange a site consultation.",
  eyebrow: "Pergolas",
  heading: "Pergola design and installation in Dubai.",
  lead: "A pergola earns its place when it tempers the sun for the hours a terrace is actually used, and when its proportions belong to the villa beside it.",
  body: "Outdoor Haus serves residential clients across Dubai, designing villa pergolas as part of the outdoor room. Columns, beams, roof, and light are decided with the kitchen, the paving, and the garden. Pergola design and installation in Dubai starts with how you want to use that space.",
  image: "/images/services/pergolas.jpg",
  fallback: "/placeholders/service-pergolas.png",
  imageAlt:
    "Design concept of a black steel pergola with a timber ceiling over a dining table and lounge, with a lawn in the foreground.",
  imageClassName: "object-center",
  supportingImage: "/images/projects/pergola-lounge.png",
  supportingFallback: "/placeholders/study-03.png",
  supportingAlt:
    "Design concept of a lounge and round fire pit under a timber pergola, with lanterns and an olive tree.",
  supportingClassName: "object-center",
  studyHeading: "Shade drawn with the house.",
  imageNote:
    "These images are design concepts of a pergola, shown for illustration and not a completed installation.",
  showSupportingImage: true,
  materials: {
    heading: "Pergola Materials & Design Options",
    introduction: "Outdoor shading should suit the villa, the climate, and the way you live outside. These are design options to explore, subject to project requirements and supplier confirmation; they are not all standard Outdoor Haus products.",
    options: [
      { title: "Aluminium Pergolas", body: "Powder-coated aluminium offers a contemporary appearance and low-maintenance finishes for modern residential outdoor spaces. The coating and detailing are selected for the exposure and design." },
      { title: "Steel Pergola Structures", body: "Steel can suit engineered structural solutions and larger spans, depending on the structural design. Appropriate corrosion protection and careful connection detailing are essential." },
      { title: "Timber-Look Finishes", body: "Aluminium or composite timber-look finishes can bring a warm, natural architectural appearance where suitable. Weather resistance and maintenance requirements guide the choice." },
      { title: "Roofing & Shading Options", body: "Fixed or adjustable shading, insulated roof panels where appropriate, and integrated lighting and drainage can be considered together. The system follows the required shade, roof design, and supplier availability." },
    ],
  },
  process: {
    heading: "Our Pergola Design & Installation Process",
    introduction: "From the first conversation to handover, the design and installation approach follows your villa and the agreed scope. Scope and cost are written down before construction begins.",
    steps: [
      { number: "01", title: "Initial Consultation", body: "Discuss your villa, intended use, design preferences, and budget." },
      { number: "02", title: "Site Assessment", body: "Review dimensions, existing surfaces, access, and potential fixing locations. Supports and connections must be assessed against suitable load-bearing substrates or engineered foundations, not loose interlocking pavers." },
      { number: "03", title: "Design & Material Selection", body: "Develop the proposed layout, finishes, roofing, and lighting options around the way you use the terrace." },
      { number: "04", title: "Technical Coordination & Installation", body: "Coordinate structural requirements, building or community approvals where applicable, fabrication, and installation." },
      { number: "05", title: "Final Inspection & Handover", body: "Review finishes, workmanship, and the completed installation together." },
    ],
  },
  consultationCta: {
    heading: "Planning a Pergola for Your Dubai Villa?",
    description: "Tell us about your outdoor space. We'll help you explore the right pergola design, materials and installation approach for your home.",
    buttonLabel: "Request a Pergola Consultation",
  },
  considerations: [
    {
      title: "Shade",
      body: "The cover is placed for the table, the lounge, and the kitchen, following how the sun moves across that particular terrace.",
    },
    {
      title: "Architectural integration",
      body: "Beam depth, column line, and height are drawn against the villa facade so the structure reads as part of the house.",
    },
    {
      title: "Structure",
      body: "Span, posts, and fixings are resolved with the existing levels and the load the roof has to carry.",
    },
    {
      title: "Finishes",
      body: "Timber, steel, or a combination is chosen for the climate, for touch, and for how it meets the architecture already there.",
    },
    {
      title: "Roofing",
      body: "Open slats, a solid cover, or a mix is decided with the light you want to keep and the shelter you need.",
    },
    {
      title: "Lighting",
      body: "Evening light is planned with the frame, so the terrace does not depend on fittings added after the build.",
    },
    {
      title: "Dubai villa conditions",
      body: "Heat, dust, and wind are part of the detailing. The design is made for a garden that lives outdoors all year.",
    },
  ],
  sections: [
    {
      id: "climate",
      heading: "Shade for a Dubai terrace.",
      paragraphs: [
        [
          text(
            "A pergola here has to earn the hours it shades. Afternoon sun, glare, and dust decide the roof, the orientation, and how open the sides stay. The frame is drawn with the villa, rather than taken from a standard span and set down on the terrace.",
          ),
        ],
        [
          text(
            "The frame is chosen for the project. Coated aluminium, timber, steel, or a combination are weighed for the design, for how they live in sun and humidity, for the care they ask, and for the budget. Open slats, a solid cover, or a mix follow the light you want to keep. Lighting is placed with the beams, so the terrace still works after dark.",
          ),
        ],
      ],
    },
    {
      id: "consultation",
      heading: "The site, and the consultation.",
      paragraphs: [
        [
          text(
            "The visit looks at levels, access, and where water already goes. A solid roof needs a fall so rain leaves it, away from the house. Span and fixings are coordinated with the structure that is already there, and the design sets out any technical assessment required before construction.",
          ),
        ],
        [
          text("It is a conversation on the terrace: how you sit, eat, and move through it, and how the shade meets the "),
          link("/services/outdoor-kitchens", "outdoor kitchen"),
          text(" and the "),
          link("/services/landscaping", "garden"),
          text(" when they are part of the same work. Scope and cost are written down before construction begins."),
        ],
      ],
    },
  ],
  faqs: [
    {
      question: "Can a pergola be added to a terrace that is already built?",
      answer:
        "Often, yes. The visit checks levels, access, and how a new frame would meet the house. The span and the roof are then drawn for that terrace, including any technical assessment the existing structure requires.",
    },
    {
      question: "Is aluminium a better finish than timber in Dubai?",
      answer:
        "The material follows the project. Coated aluminium generally asks less day-to-day care in strong sun and humid air. Timber, steel, or a combination can belong more closely to the architecture. Design, durability, climate, maintenance, and budget are weighed together.",
    },
    {
      question: "What kind of roof suits a Dubai pergola?",
      answer:
        "Open slats keep breeze and broken light. A solid cover gives more shelter and needs a way for water to leave. Many terraces use both, over the places people actually sit. The decision follows the sun on that garden.",
    },
    {
      question: "How are lighting and drainage included?",
      answer:
        "They are drawn with the frame. Lights are not added once the beams are already up, and a solid roof is not left without a path for water. The fittings depend on the design and on the power the villa can already supply.",
    },
    {
      question: "What happens in a pergola consultation?",
      answer:
        "We walk the terrace, talk about how you use it, and look at sun, levels, and the rooms that open onto it. A kitchen or garden is discussed when it is part of the same work. A written scope follows once the direction is agreed. Any technical assessment or authority submission the project requires is identified and coordinated from there.",
    },
  ],
  linkLabel: "Pergolas",
  linkText: "Shade designed with the house, proportioned to the terrace it covers.",
} as const satisfies ServicePageContent;

export const outdoorKitchenService = {
  path: "/services/outdoor-kitchens",
  seoTitle: "Outdoor Kitchen Design & Build in Dubai",
  description:
    "Outdoor kitchen design for Dubai terraces: layout, countertops, closed storage, and routes for water, power, and gas. Arrange a consultation.",
  eyebrow: "Outdoor kitchens",
  heading: "Outdoor kitchen design and build in Dubai.",
  lead: "An outdoor kitchen works when the counter, the grill, and the storage are one room with the terrace, not a run of cabinets placed against a wall.",
  body: "The layout follows how the household cooks and gathers. Materials are chosen for sun and heat, and the routes for water, power, and gas are agreed before construction begins.",
  image: "/images/services/outdoor-kitchens.jpg",
  fallback: "/placeholders/service-kitchens.png",
  imageAlt:
    "Design concept of a stone outdoor kitchen island with four woven stools, a built-in grill, and a slatted timber wall beside a pool.",
  imageClassName: "object-center",
  supportingImage: "/images/projects/kitchen-pergola.jpg",
  supportingFallback: "/placeholders/study-01.png",
  supportingAlt:
    "Design concept of an outdoor kitchen and dining table under a timber pergola, beside a pool.",
  supportingClassName: "object-center",
  studyHeading: "The terrace, arranged for cooking.",
  imageNote:
    "These images are design concepts of an outdoor kitchen, shown for illustration and not a completed installation.",
  showSupportingImage: true,
  considerations: [
    {
      title: "Layout",
      body: "Preparation, cooking, and serving are arranged for the way that terrace is used, including how people stand and sit around it.",
    },
    {
      title: "BBQ integration",
      body: "The grill, the counter depth, and the clearance around the fire are drawn together, so the appliance is not an afterthought.",
    },
    {
      title: "Countertops",
      body: "Stone or another surface is chosen for heat, for daily use, and for the character of the house.",
    },
    {
      title: "Storage",
      body: "Closed storage keeps what should not sit in the sun out of sight, and within reach of the counter.",
    },
    {
      title: "Weather-resistant materials",
      body: "Finishes are selected to live outdoors. The kitchen should not pretend to be interior cabinetry moved into the garden.",
    },
    {
      title: "Utilities",
      body: "Water, power, and gas are planned with the layout. Their routes are settled before the build, not improvised on site.",
    },
  ],
  sections: [
    {
      id: "layout",
      heading: "A room for cooking, and for people.",
      paragraphs: [
        [
          text(
            "The layout follows how you cook and how guests move. Preparation, the grill, and serving need room to stand, and a clear path so the terrace is not blocked. Circulation is part of the drawing, in the same way the appliances are.",
          ),
        ],
        [
          text(
            "The counter is chosen for the project. Porcelain, stone, and other outdoor surfaces are considered for heat near the grill, the character of the house, daily use, the care they ask, and the budget. Closed storage keeps what should stay out of the weather within reach of the counter. The finishes are specified to live outside.",
          ),
        ],
      ],
    },
    {
      id: "utilities",
      heading: "Water, power, gas, and the visit.",
      paragraphs: [
        [
          text(
            "The design marks where water, power, and gas need to arrive, and those routes are agreed before construction. Qualified trades make the connections and carry any approval their work requires. The consultation gives them a clear drawing and a settled sequence.",
          ),
        ],
        [
          text("The visit starts with how you entertain, and with how the kitchen meets the "),
          link("/services/pergolas", "pergola"),
          text(" and the "),
          link("/services/landscaping", "garden"),
          text(" when they share the villa. Scope and cost are written down before work begins."),
        ],
      ],
    },
  ],
  faqs: [
    {
      question: "Can the kitchen face the pool or the lawn?",
      answer:
        "Yes, when splash, drainage, and the way people walk past it are part of the layout. A kitchen on the pool edge needs more care about water and clearance than one set against the house. That is resolved in the drawing.",
    },
    {
      question: "Are porcelain countertops suitable outdoors?",
      answer:
        "Porcelain is one surface we consider, because it is dense and copes with sun and daily cooking. Stone and other outdoor finishes are considered in the same way. The choice weighs heat near the grill, the house, maintenance, and budget, and the counter is detailed for the care it will receive.",
    },
    {
      question: "Who connects the water, electricity, and gas?",
      answer:
        "The design sets the positions and the routes, using what the villa can already supply. Qualified trades make the connections and obtain any approval their work requires.",
    },
    {
      question: "How much storage does an outdoor kitchen need?",
      answer:
        "Enough closed storage for what you do not want in the sun, close to the counter you actually use. Open shelves look lighter and collect dust. The balance comes from the way you cook, not from a standard run of cabinets.",
    },
    {
      question: "Should the kitchen be designed with the pergola?",
      answer:
        "When they share a terrace, they should read as one composition: the same line, the same shade, and a clear path between cooking and sitting. They can be drawn together. The pergola and garden pages describe that wider outdoor room.",
    },
  ],
  linkLabel: "Outdoor kitchens",
  linkText: "Cooking, storage, and the grill planned as one outdoor room.",
} as const satisfies ServicePageContent;

export const landscapingService = {
  path: "/services/landscaping",
  seoTitle: "Villa Garden Landscaping & Renovation in Dubai",
  description:
    "Villa garden renovation in Dubai, including layout, porcelain paving, decking, planters, planting, irrigation, and lighting. Arrange a consultation.",
  eyebrow: "Landscaping",
  heading: "Villa garden landscaping and renovation in Dubai.",
  lead: "A garden renovation is the ground the rest of the outdoor room stands on. Paving, planting, levels, and light need a calm order before a pergola or kitchen can belong there.",
  body: "Outdoor Haus treats the garden as architecture. Paths, terraces, and green are arranged together, and coordinated with shade and the kitchen when those are part of the same work.",
  image: "/images/services/landscaping.jpg",
  fallback: "/placeholders/service-landscape.png",
  imageAlt:
    "Design concept of a garden with a lawn, stone paths, raised planters, olive trees, and a fire seat at the far end.",
  imageClassName: "object-[55%_center]",
  supportingImage: "/images/projects/garden-courtyard.jpg",
  supportingFallback: "/placeholders/study-02.png",
  supportingAlt:
    "Design concept of a garden courtyard with a stone path, two fountains, olive trees, and planted beds.",
  supportingClassName: "object-center",
  studyHeading: "The garden, given a calm order.",
  imageNote:
    "These images are design concepts of a villa garden, shown for illustration and not a completed renovation.",
  showSupportingImage: true,
  considerations: [
    {
      title: "Renovation",
      body: "The first decisions are what stays, what changes level, and how the garden meets the house and the existing architecture.",
    },
    {
      title: "Porcelain paving",
      body: "Large-format paving is used where a terrace needs a clean, durable ground that can take sun and daily use.",
    },
    {
      title: "Planters",
      body: "Built edges hold planting and give the outdoor room a clear boundary, instead of pots scattered after the fact.",
    },
    {
      title: "Planting",
      body: "Species and placement follow the light on the site, and the irrigation they will actually receive.",
    },
    {
      title: "Decking",
      body: "Timber or another deck surface is used where a change of ground is the right edge between house and garden.",
    },
    {
      title: "Lighting",
      body: "Paths, trees, and places to sit are lit as part of the plan, so the garden remains readable after dark.",
    },
    {
      title: "Irrigation",
      body: "Water is drawn with the planting. It is not added once the paving is already finished.",
    },
    {
      title: "A coordinated outdoor space",
      body: "Kitchen, shade, and garden are considered as one composition when they share the same villa.",
    },
  ],
  sections: [
    {
      id: "renovation",
      heading: "Renovating the garden as a whole.",
      paragraphs: [
        [
          text(
            "A renovation begins with what stays: planting worth keeping, levels that already work, and the line where the house meets the ground. Paths, terraces, and planted edges are then given one order, so shade or a kitchen has somewhere to belong.",
          ),
        ],
        [
          text(
            "Paving and decking are chosen for the ground, the use, and the care they will receive. Large-format porcelain, stone, timber, or another outdoor surface may be right for a terrace in the sun, or for the step from house to garden. The ",
          ),
          link("/services/outdoor-tiling", "outdoor tiling"),
          text(
            " page describes how those surfaces are detailed. Planters are built as edges that hold soil, rather than pots added once the paving is finished.",
          ),
        ],
      ],
    },
    {
      id: "care",
      heading: "Planting, water, light, and care.",
      paragraphs: [
        [
          text(
            "Planting follows the light on that garden and the water it will actually receive. Irrigation is drawn with the beds, not cut through finished paving. Paths, trees, and places to sit are lit so the garden stays readable after dark.",
          ),
        ],
        [
          text(
            "A Dubai garden is designed with its care in mind: dust, irrigation, and the condition of timber or planting. Materials and planting are chosen so that care is clear and manageable. Where shade or cooking is part of the same villa, the work is coordinated with the ",
          ),
          link("/services/pergolas", "pergola"),
          text(" and the "),
          link("/services/outdoor-kitchens", "outdoor kitchen"),
          text("."),
        ],
      ],
    },
  ],
  faqs: [
    {
      question: "Can you renovate a garden that is already planted?",
      answer:
        "Yes. The first decisions are what remains, what changes level, and how the garden meets the house. A renovation does not have to clear the plot.",
    },
    {
      question: "Where does porcelain paving make sense, and where does decking?",
      answer:
        "Porcelain suits a terrace that needs a clean, durable ground for sun and daily use. Stone and other outdoor surfaces are considered for the same reasons. Decking suits a change of level or a different edge against the house. Many gardens use more than one, chosen for the ground, the use, the upkeep, and the budget.",
    },
    {
      question: "How are planters and planting decided?",
      answer:
        "Built planters give the outdoor room a clear edge and a place for soil. Planting is chosen for the light on that garden and for the irrigation it will receive.",
    },
    {
      question: "Should irrigation and lighting be part of the same work?",
      answer:
        "They should be planned with the paving, even if some fittings are installed later. Adding them after the ground is finished means cutting into work that was meant to stay whole.",
    },
    {
      question: "How much maintenance does a Dubai garden ask for?",
      answer:
        "Dust, irrigation, and pruning are part of living with a garden in this climate. The design chooses materials and planting so that care is straightforward, and the consultation explains what that care involves.",
    },
  ],
  linkLabel: "Landscaping",
  linkText: "Paving, planting, and levels arranged so the garden has a calm order.",
} as const satisfies ServicePageContent;

export const outdoorTilingService = {
  path: "/services/outdoor-tiling",
  seoTitle: "Outdoor Tiling & Porcelain Paving Dubai",
  description:
    "Outdoor tiling and porcelain paving for Dubai villa gardens, patios, and terraces. Finishes, drainage, and joints planned with the garden. Arrange a consultation.",
  eyebrow: "Outdoor tiling",
  heading: "Outdoor Tiling & Porcelain Paving in Dubai",
  lead: "A terrace finds its calm in the ground: the size of the tile, the line of the joints, and the way water leaves the surface.",
  body: "Porcelain is one outdoor surface for gardens, patios, and terraces. The finish, the format, and the build-up are chosen for the site, for how it is used, and for the care it will receive.",
  image: "/images/projects/garden-courtyard.jpg",
  fallback: "/placeholders/study-02.png",
  imageAlt:
    "Design concept of a garden courtyard paved with large square tiles, pebble joints, planted beds, and two fountains.",
  imageClassName: "object-center",
  supportingImage: "/images/services/landscaping.jpg",
  supportingFallback: "/placeholders/service-landscape.png",
  supportingAlt:
    "Design concept of large-format terrace paving beside a lawn, with raised planters, steps, and a fire seat.",
  supportingClassName: "object-[55%_center]",
  studyHeading: "The ground, drawn with the garden.",
  imageNote:
    "These images are design concepts of outdoor paving, shown for illustration and not a completed installation.",
  showSupportingImage: false,
  considerations: [
    {
      title: "Formats",
      body: "Large-format tiles can calm a broad terrace. A smaller format can follow a path or a change of level. The size is chosen with the joints and with the rooms that open onto the garden.",
    },
    {
      title: "Finish",
      body: "Tone, texture, and grip are chosen together. A surface walked on wet, including a pool edge, needs a different finish from a covered patio.",
    },
    {
      title: "Substrate",
      body: "The base has to be sound before a finish is set. Levels and thickness are resolved with the slab that is already there.",
    },
    {
      title: "Drainage",
      body: "A fall takes water away from the house and off the surface. Channels and outlets are drawn with the paving, rather than cut through it later.",
    },
    {
      title: "Movement joints",
      body: "Joints are placed where a long run needs to move, and where the terrace meets the house, a step, or another material.",
    },
    {
      title: "Pattern",
      body: "Joint lines, a border, or a change of material can mark a path, a threshold, or the edge between paving and lawn.",
    },
    {
      title: "With the garden",
      body: "Paving is coordinated with planters, planting, shade, and the kitchen when they share the same villa.",
    },
  ],
  sections: [
    {
      id: "surfaces",
      heading: "A floor for sun, water, and daily use.",
      paragraphs: [
        [
          text(
            "Outdoor porcelain is considered for villa gardens, patios, and terraces because a dense surface can take sun and daily use. Stone and other outdoor tiles are considered in the same conversation. The choice weighs the design, how the material lives in this climate, the care it asks, and the budget.",
          ),
        ],
        [
          text(
            "Format follows the place. A large tile can quiet a broad terrace. A smaller one can turn a path or take up a change of level. Texture matters where people walk with wet feet: a finish with grip is specified for that condition, and a smoother surface may belong under cover. Porcelain is not, by itself, a non-slip material.",
          ),
        ],
        [
          text(
            "Dust, washing, and the condition of the joints remain part of an outdoor floor. Porcelain is often straightforward to clean. Some stones ask for more attention. The consultation explains the care the chosen surface will actually receive.",
          ),
        ],
      ],
    },
    {
      id: "build-up",
      heading: "The ground beneath the tile.",
      paragraphs: [
        [
          text(
            "The visit looks at the existing slab, the levels, and where water already goes. A sound base, a fall away from the house, and joints that allow movement are drawn before the tiles are set. The build-up follows that terrace. It is not one specification for every villa.",
          ),
        ],
        [
          text(
            "Joint lines can run with the house, cross toward a lawn, or mark the step from an interior floor to the terrace. A change of format, a border, or a metal edge can make that transition clear. The pattern is coordinated with the ",
          ),
          link("/services/landscaping", "garden"),
          text(", the "),
          link("/services/pergolas", "pergola"),
          text(", and the "),
          link("/services/outdoor-kitchens", "outdoor kitchen"),
          text(
            " when they share the villa, so drainage, thresholds, and planting edges are settled together. Installation is then coordinated around that drawing.",
          ),
        ],
      ],
    },
  ],
  faqs: [
    {
      question: "Is porcelain a good surface for a Dubai terrace?",
      answer:
        "It often is, because it is dense and copes with sun and daily use. Stone and other outdoor tiles are considered for the same reasons. Design, durability, climate, maintenance, and budget decide the surface for that terrace.",
    },
    {
      question: "Are outdoor tiles non-slip?",
      answer:
        "Grip depends on the finish and on where the tile is walked. A textured surface is considered beside a pool or wherever the terrace is often wet. A smoother finish may suit a covered patio. Slip resistance is specified for that place, rather than assumed from the material name.",
    },
    {
      question: "How much care does outdoor porcelain need?",
      answer:
        "Dust, washing, and the joints are part of an outdoor floor. Porcelain is usually cleaned rather than treated, and the consultation explains what that care involves for the surface you choose. Some stones ask for more attention.",
    },
    {
      question: "Can new tiles be laid over paving that is already there?",
      answer:
        "Often, when the base is sound and the levels still let water leave the terrace. Some floors need the old surface removed so the falls and the thickness can be set properly. The visit establishes which of those the slab requires.",
    },
    {
      question: "How is the tiling coordinated with the rest of the garden?",
      answer:
        "The floor is drawn with the planting edges, the kitchen, and the shade when they share the villa. Thresholds, steps, drainage, and the line of the joints are settled together. A written scope follows before installation begins.",
    },
  ],
  linkLabel: "Outdoor tiling",
  linkText: "Porcelain and other outdoor surfaces detailed for the terrace, the patio, and the garden.",
} as const satisfies ServicePageContent;

export const servicePages = [
  pergolaService,
  outdoorKitchenService,
  landscapingService,
  outdoorTilingService,
] as const;

export function serviceMetadata(page: ServicePageContent): Metadata {
  const title = `${page.seoTitle} | ${site.name}`;

  return {
    title: page.seoTitle,
    description: page.description,
    alternates: { canonical: page.path },
    openGraph: {
      title,
      description: page.description,
      url: page.path,
      locale: "en_AE",
      type: "website",
      siteName: site.name,
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: "Outdoor Haus. Thoughtfully designed outdoor rooms in Dubai.",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: page.description,
      images: ["/twitter-image"],
    },
  };
}
