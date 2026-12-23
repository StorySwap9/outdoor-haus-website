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
  seoTitle: "Pergola Design & Installation Dubai",
  description:
    "Custom aluminium pergolas in Dubai, from fixed and motorized louvers to solid roofs and integrated LED lighting. Request a complimentary site consultation.",
  eyebrow: "Pergolas",
  heading: "Pergola Design & Installation in Dubai",
  lead: "Enjoy your garden for longer with a custom pergola designed around your villa, lifestyle and budget.",
  body: "We design, supply and install fixed louvered, motorized louvered and solid-roof pergolas across Dubai. Every pergola includes integrated LED lighting, with materials and finishes selected for outdoor use.",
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
  studyHeading: "Pergola Design Inspiration",
  imageNote:
    "These images are design concepts of a pergola, shown for illustration and not a completed installation.",
  showSupportingImage: true,
  materials: {
    heading: "Pergola Materials & Design Options",
    introduction: "We help you compare pergola materials and roof options for your villa. Availability and final specifications depend on the project and supplier confirmation.",
    options: [
      { title: "Aluminium Pergolas", body: "Powder-coated aluminium offers a contemporary appearance and low-maintenance finishes for modern residential outdoor spaces. The coating and detailing are selected for the exposure and design." },
      { title: "Steel Pergola Structures", body: "Steel can suit engineered structural solutions and larger spans, depending on the structural design. Appropriate corrosion protection and careful connection detailing are essential." },
      { title: "Timber-Look Finishes", body: "Aluminium or composite timber-look finishes can bring a warm, natural architectural appearance where suitable. Weather resistance and maintenance requirements guide the choice." },
      { title: "Roofing & Shading Options", body: "Fixed louvers offer a straightforward shading solution, while motorized adjustable louvers let you vary sunlight and ventilation. Solid roofs can provide additional shelter when designed with appropriate drainage. Integrated LED lighting is planned with the frame; final specifications depend on the site and supplier confirmation." },
    ],
  },
  process: {
    heading: "Our Pergola Design & Installation Process",
    introduction: "We guide you through each stage, from consultation and design to installation and handover. We agree the scope and quotation before work begins.",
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
      body: "We position the pergola to provide shade where you need it most, taking the sun's direction into account.",
    },
    {
      title: "Architectural integration",
      body: "We design the proportions, height and column positions to complement your villa.",
    },
    {
      title: "Structure",
      body: "We assess the span, supports and fixings for the proposed structure and site conditions.",
    },
    {
      title: "Finishes",
      body: "Choose from suitable aluminium, steel and timber-look finishes, depending on the project.",
    },
    {
      title: "Roofing",
      body: "Compare fixed louvers, adjustable louvers and solid roofs based on the shade and shelter you need.",
    },
    {
      title: "Lighting",
      body: "Integrated LED lighting makes your outdoor space more inviting after sunset.",
    },
    {
      title: "Dubai villa conditions",
      body: "We select materials and details with Dubai's heat, dust and wind in mind.",
    },
  ],
  sections: [
    {
      id: "climate",
      heading: "Fixed, motorized and solid-roof pergolas",
      paragraphs: [
        [
          text(
            "We offer fixed louvers for a practical shading solution, motorized louvers for adjustable sunlight and ventilation, and solid roofs for greater shelter. We help you compare the options based on your terrace, priorities and budget.",
          ),
        ],
        [
          text(
            "We consider sun exposure, roof orientation and airflow when designing your pergola. Powder-coated aluminium and other suitable materials are selected for durability, appearance and maintenance. Integrated lighting is planned from the start.",
          ),
        ],
      ],
    },
    {
      id: "consultation",
      heading: "Pergola installation and site consultation",
      paragraphs: [
        [
          text(
            "During our site visit, we assess dimensions, levels, access, drainage and potential fixing locations. We coordinate any required structural assessment and ensure solid-roof drainage is considered before installation.",
          ),
        ],
        [
          text("We also discuss how your pergola will work with your "),
          link("/services/outdoor-kitchens", "outdoor kitchen"),
          text(" and "),
          link("/services/landscaping", "garden"),
          text(". Before construction, we agree the design, scope and quotation with you."),
        ],
      ],
    },
  ],
  faqs: [
    {
      question: "How much does a pergola cost in Dubai?",
      answer:
        "Pergola prices depend on size, roof type, structural requirements and optional features such as motorized louvers or side shading. We cater to different budgets without compromising on quality. Send us approximate dimensions and a photo for an initial estimate.",
    },
    {
      question: "Can a pergola be added to a terrace that is already built?",
      answer:
        "Yes, provided the existing structure and site conditions are suitable. During our visit, we assess the terrace and identify appropriate supports and fixings.",
    },
    {
      question: "Is aluminium a better finish than timber in Dubai?",
      answer:
        "Powder-coated aluminium is generally a low-maintenance choice for Dubai's climate. We also consider timber-look and engineered steel options where suitable for the design.",
    },
    {
      question: "What kind of roof suits a Dubai pergola?",
      answer:
        "Fixed louvers provide shade, motorized louvers allow you to adjust the openings, and solid roofs provide more shelter with appropriate drainage. We'll help you choose based on your needs.",
    },
    {
      question: "How are lighting and drainage included?",
      answer:
        "Integrated LED lighting is included in our pergola scope. We also plan drainage for solid roofs and confirm electrical requirements as part of the design.",
    },
    {
      question: "What happens in a pergola consultation?",
      answer:
        "We discuss your ideas, budget and how you want to use your terrace. We take site measurements, review technical requirements and prepare an agreed scope and quotation.",
    },
  ],
  linkLabel: "Pergolas",
  linkText: "Custom pergolas and shade solutions with integrated lighting.",
} as const satisfies ServicePageContent;

export const outdoorKitchenService = {
  path: "/services/outdoor-kitchens",
  seoTitle: "Outdoor Kitchen Design & Installation Dubai",
  description:
    "Custom outdoor kitchens and built-in BBQ areas for Dubai villas. Weather-resistant cabinetry, countertops, appliances and coordinated installation.",
  eyebrow: "Outdoor kitchens",
  heading: "Outdoor Kitchen Design & Installation in Dubai",
  lead: "Make outdoor cooking and entertaining more enjoyable with an outdoor kitchen designed for your villa.",
  body: "From compact built-in BBQ areas to fully equipped entertaining kitchens, we coordinate cabinetry, countertops, appliances and installation. We help you choose the right configuration and materials for your lifestyle and budget.",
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
  studyHeading: "Outdoor Kitchen Design Inspiration",
  imageNote:
    "These images are design concepts of an outdoor kitchen, shown for illustration and not a completed installation.",
  showSupportingImage: true,
  considerations: [
    {
      title: "Layout",
      body: "We plan preparation, cooking and serving areas around how you entertain.",
    },
    {
      title: "BBQ integration",
      body: "Built-in grills are coordinated with countertop depth, ventilation and appliance clearances.",
    },
    {
      title: "Countertops",
      body: "We recommend suitable outdoor countertop materials based on heat exposure, use and maintenance.",
    },
    {
      title: "Storage",
      body: "Practical storage keeps cooking essentials organized and close at hand.",
    },
    {
      title: "Weather-resistant materials",
      body: "We select finishes and cabinetry suited to outdoor exposure in Dubai.",
    },
    {
      title: "Utilities",
      body: "We coordinate water, power and gas connections before installation.",
    },
  ],
  sections: [
    {
      id: "layout",
      heading: "Outdoor kitchen layouts, BBQs and finishes",
      paragraphs: [
        [
          text(
            "We plan your kitchen around the way you cook and entertain, with enough preparation space, circulation and convenient access to appliances and storage.",
          ),
        ],
        [
          text(
            "We compare outdoor-rated cabinetry and countertop materials, including porcelain and suitable stone. Your choices depend on appearance, heat exposure, maintenance and budget. We also plan ventilation and safe clearances around cooking appliances.",
          ),
        ],
      ],
    },
    {
      id: "utilities",
      heading: "Outdoor kitchen installation and utilities",
      paragraphs: [
        [
          text(
            "We assess the existing water, electricity and gas provisions during the site visit. Qualified trades carry out the required connections and coordinate applicable approvals.",
          ),
        ],
        [
          text("We can design your outdoor kitchen alongside your "),
          link("/services/pergolas", "pergola"),
          text(" and "),
          link("/services/landscaping", "garden"),
          text(" for a coordinated outdoor living area. You receive an agreed scope and quotation before work begins."),
        ],
      ],
    },
  ],
  consultationCta: {
    heading: "Planning an Outdoor Kitchen for Your Dubai Villa?",
    description: "Share your terrace dimensions, preferred appliances and ideas. We'll help plan a kitchen around your space and budget.",
    buttonLabel: "Request an Outdoor Kitchen Consultation",
  },
  faqs: [
    {
      question: "How much does an outdoor kitchen cost in Dubai?",
      answer:
        "The price depends on kitchen size, cabinetry, countertops, appliances and utility connections. We'll help you compare a compact BBQ setup with a more fully equipped kitchen and prepare an estimate for your preferred design.",
    },
    {
      question: "Can the kitchen face the pool or the lawn?",
      answer:
        "Yes. We consider pool splash, drainage, circulation and appliance clearances when planning the layout.",
    },
    {
      question: "Are porcelain countertops suitable outdoors?",
      answer:
        "Yes, outdoor-rated porcelain can be a good option. We assess the specific product, heat exposure near appliances and installation requirements before recommending it.",
    },
    {
      question: "Who connects the water, electricity, and gas?",
      answer:
        "Qualified trades make the necessary connections and coordinate applicable approvals. We plan the utility locations during the design stage.",
    },
    {
      question: "How much storage does an outdoor kitchen need?",
      answer:
        "The right amount depends on your cooking habits and available space. We plan practical closed storage for utensils and other essentials, with finishes suited to outdoor use.",
    },
    {
      question: "Should the kitchen be designed with the pergola?",
      answer:
        "Yes, if both share the same space. Coordinating the kitchen and pergola helps create a comfortable cooking and dining area with suitable shade, ventilation and lighting.",
    },
  ],
  linkLabel: "Outdoor kitchens",
  linkText: "Custom outdoor kitchens, built-in BBQs and entertaining spaces.",
} as const satisfies ServicePageContent;

export const landscapingService = {
  path: "/services/landscaping",
  seoTitle: "Villa Landscaping & Garden Renovation Dubai",
  description:
    "Villa landscaping and garden renovation in Dubai, from paving and decking to planting, planters, irrigation and lighting. Request a consultation.",
  eyebrow: "Landscaping",
  heading: "Villa Landscaping & Garden Renovation in Dubai",
  lead: "Transform your garden into a beautiful, practical space for relaxing, dining and spending time outdoors.",
  body: "We design and build villa gardens across Dubai, from paving and decking to planting, planters, irrigation and lighting. Whether you are refreshing an existing garden or planning a full renovation, we work with your priorities and budget.",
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
  studyHeading: "Garden Design Inspiration",
  imageNote:
    "These images are design concepts of a villa garden, shown for illustration and not a completed renovation.",
  showSupportingImage: true,
  considerations: [
    {
      title: "Renovation",
      body: "We assess what can be retained and what needs to be changed to get the most from your garden.",
    },
    {
      title: "Porcelain paving",
      body: "We select outdoor porcelain and other paving options for a durable, attractive finish.",
    },
    {
      title: "Planters",
      body: "Custom planters help define spaces and integrate greenery into the design.",
    },
    {
      title: "Planting",
      body: "We choose plants based on sun exposure, water requirements and maintenance.",
    },
    {
      title: "Decking",
      body: "We select suitable decking materials to complement your terrace and garden.",
    },
    {
      title: "Lighting",
      body: "Garden lighting improves visibility on paths and creates a welcoming atmosphere in the evening.",
    },
    {
      title: "Irrigation",
      body: "We plan irrigation alongside planting and paving to simplify garden maintenance.",
    },
    {
      title: "Complete Outdoor Living",
      body: "We coordinate landscaping with pergolas, kitchens and outdoor features for a cohesive result.",
    },
  ],
  sections: [
    {
      id: "renovation",
      heading: "Villa garden design and renovation",
      paragraphs: [
        [
          text(
            "We start by assessing your existing garden and discussing how you would like to use it. We can retain suitable features and redesign paths, terraces, planting beds and seating areas to make better use of the space.",
          ),
        ],
        [
          text(
            "We recommend paving and decking materials based on your style, site conditions and maintenance preferences. Explore our ",
          ),
          link("/services/outdoor-tiling", "outdoor tiling"),
          text(
            " service for more information. We can also incorporate built-in planters to create a cohesive garden layout.",
          ),
        ],
      ],
    },
    {
      id: "care",
      heading: "Planting, irrigation and garden lighting",
      paragraphs: [
        [
          text(
            "We select plants suited to the available sunlight, irrigation and local conditions. We plan irrigation and garden lighting before paving is installed, so the finished space is practical and enjoyable both day and night.",
          ),
        ],
        [
          text(
            "We recommend materials and planting with maintenance in mind. For a wider renovation, we can coordinate the garden with your ",
          ),
          link("/services/pergolas", "pergola"),
          text(" and "),
          link("/services/outdoor-kitchens", "outdoor kitchen"),
          text("."),
        ],
      ],
    },
  ],
  consultationCta: {
    heading: "Planning a Villa Garden Renovation in Dubai?",
    description: "Tell us about your existing garden, what you want to retain and how you want to use the space. We'll help you explore a coordinated design.",
    buttonLabel: "Request a Garden Consultation",
  },
  faqs: [
    {
      question: "How much does villa landscaping cost in Dubai?",
      answer:
        "The cost depends on garden size, site conditions, paving, planting, irrigation, lighting and any new structures. We prioritise the work around your budget and explain the scope before construction.",
    },
    {
      question: "Can you renovate a garden that is already planted?",
      answer:
        "Yes. We assess your existing planting, paving and other features. Wherever practical, we retain what works and improve the areas that need attention.",
    },
    {
      question: "Where does porcelain paving make sense, and where does decking?",
      answer:
        "Porcelain is a durable option for outdoor terraces and pathways. Decking can add a warmer look or define a seating area. We'll guide you through suitable materials based on use, maintenance and budget.",
    },
    {
      question: "How are planters and planting decided?",
      answer:
        "We choose planter sizes and locations as part of the layout, and select plants based on sunlight, soil conditions and irrigation requirements.",
    },
    {
      question: "Should irrigation and lighting be part of the same work?",
      answer:
        "Yes. Planning irrigation and lighting before installing paving avoids unnecessary rework and helps us achieve a cleaner finish.",
    },
    {
      question: "How much maintenance does a Dubai garden ask for?",
      answer:
        "Maintenance depends on the plants and materials selected. We help you choose manageable options and explain the ongoing watering, cleaning and pruning requirements.",
    },
  ],
  linkLabel: "Landscaping",
  linkText: "Villa garden renovation, planting, paving, lighting and irrigation.",
} as const satisfies ServicePageContent;

export const outdoorTilingService = {
  path: "/services/outdoor-tiling",
  seoTitle: "Outdoor Porcelain Tiles & Tiling Dubai",
  description:
    "Outdoor porcelain tile supply and installation for Dubai villa patios, terraces and pool surrounds. Quality Italian brands and local supplier options.",
  eyebrow: "Outdoor tiling",
  heading: "Outdoor Tiling & Porcelain Paving in Dubai",
  lead: "Refresh your patio, terrace or garden with durable outdoor tiles that complement your villa and suit Dubai's climate.",
  body: "We supply and install outdoor porcelain tiles, working with suppliers of Italian brands such as Marazzi as well as local suppliers. Our range of sourcing options caters to different budgets without compromising on quality or workmanship.",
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
  studyHeading: "Explore Our Outdoor Services",
  imageNote:
    "These images are design concepts of outdoor paving, shown for illustration and not a completed installation.",
  showSupportingImage: false,
  considerations: [
    {
      title: "Tile Sizes & Layouts",
      body: "Choose larger tiles for an uninterrupted look or smaller formats for paths and more detailed layouts.",
    },
    {
      title: "Finish",
      body: "We select the colour, texture and appropriate slip resistance for each area, especially pool surrounds and wet surfaces.",
    },
    {
      title: "Surface Preparation",
      body: "We assess the condition of the existing base and determine the preparation required for the new tiles.",
    },
    {
      title: "Drainage",
      body: "Proper falls, channels and outlets help prevent water accumulation and direct it away from the villa.",
    },
    {
      title: "Movement joints",
      body: "We plan suitable movement joints to accommodate temperature changes and movement in the installation.",
    },
    {
      title: "Pattern",
      body: "Tile layouts, borders and transitions are planned to complement the villa and surrounding garden.",
    },
    {
      title: "Garden Integration",
      body: "We coordinate flooring with planting, shade structures and outdoor kitchens for a cohesive finish.",
    },
  ],
  sections: [
    {
      id: "surfaces",
      heading: "Choosing outdoor porcelain tiles for Dubai villas",
      paragraphs: [
        [
          text(
            "Outdoor-rated porcelain is a popular option for Dubai villas because it is durable and relatively easy to maintain. We compare suitable porcelain, stone and other outdoor tiles based on appearance, performance, maintenance and budget.",
          ),
        ],
        [
          text(
            "We recommend tile format and finish based on where it will be installed. Pool surrounds and areas exposed to water require appropriate slip resistance; porcelain is not automatically slip-resistant.",
          ),
        ],
        [
          text(
            "We explain how to maintain your selected tiles and joints. Porcelain typically requires routine cleaning, while some natural stones may need additional care.",
          ),
        ],
      ],
    },
    {
      id: "build-up",
      heading: "Professional Outdoor Tile Installation",
      paragraphs: [
        [
          text(
            "During our site assessment, we check the existing surface, levels and drainage. We identify the preparation, suitable installation method, falls and movement joints required for a durable, high-quality finish.",
          ),
        ],
        [
          text(
            "We plan the tile layout and transitions to complement your ",
          ),
          link("/services/landscaping", "garden"),
          text(" and "),
          link("/services/pergolas", "pergola"),
          text(" as well as your "),
          link("/services/outdoor-kitchens", "outdoor kitchen"),
          text(
            ". Drainage, thresholds and planting edges are coordinated before installation begins.",
          ),
        ],
      ],
    },
  ],
  consultationCta: {
    heading: "Planning Outdoor Tiling for Your Dubai Villa?",
    description: "Share the area, existing surface and preferred tile finish. We'll help you compare materials and plan the installation.",
    buttonLabel: "Request an Outdoor Tiling Consultation",
  },
  faqs: [
    {
      question: "How much does outdoor tiling cost in Dubai?",
      answer:
        "The cost depends on the tile, area, site preparation, drainage and installation details. We compare suitable options from Italian-brand and local suppliers to match your budget without compromising on quality.",
    },
    {
      question: "Is porcelain a good surface for a Dubai terrace?",
      answer:
        "Yes, when it is specifically suitable for outdoor use. Porcelain is durable and generally easy to maintain. We recommend the appropriate product and installation method for your terrace.",
    },
    {
      question: "Are outdoor tiles non-slip?",
      answer:
        "Not all outdoor tiles provide the same grip. We select suitable slip-resistant finishes for wet areas, including pool surrounds, based on the product specifications and intended use.",
    },
    {
      question: "How much care does outdoor porcelain need?",
      answer:
        "Outdoor porcelain typically needs regular sweeping and washing. We explain suitable cleaning methods and any joint maintenance required for your chosen finish.",
    },
    {
      question: "Can new tiles be laid over paving that is already there?",
      answer:
        "Sometimes. We inspect the existing surface, levels and drainage to determine whether it is suitable for tiling over or whether removal and preparation are required.",
    },
    {
      question: "How is the tiling coordinated with the rest of the garden?",
      answer:
        "We coordinate outdoor flooring with landscaping, pergolas and outdoor kitchens to create a cohesive outdoor space. We plan thresholds, steps, drainage and tile layouts together before agreeing the installation scope.",
    },
  ],
  linkLabel: "Outdoor tiling",
  linkText: "Outdoor porcelain tiling and paving for terraces, gardens and patios.",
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
