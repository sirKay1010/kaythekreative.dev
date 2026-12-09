// Single source of truth for site copy and data.
// Anything marked PLACEHOLDER is waiting on real assets or wording from Kay.

export type Side = "engineer" | "kreative";

export const site = "https://kaythekreative.dev";

export const person = {
  name: "Kayode Kolawole",
  short: "Kay",
  email: "sirkay1001@gmail.com",
  // African and Africa-based, never one country or city: Kay creates wherever Kay is
  location: "Africa",
  availability: "Available for contract work, remote or on-site",
  cv: "/resume.pdf",
};

export const taglines = {
  landing: "I build things that work and kreate things that move.",
  turnOver: "Same Kay, turned over. Pick a side.",
  engineer: "I build things that work.",
  kreative: "Kreative with a K.",
};

export type SocialShape = "k" | "github" | "linkedin" | "instagram" | "youtube" | "mail";

export type Social = {
  label: string;
  shape: SocialShape;
  href: string;
  placeholder?: boolean;
};

export const socials: Record<Side, Social[]> = {
  engineer: [
    { label: "Kay", shape: "k", href: "/" },
    { label: "GitHub", shape: "github", href: "https://github.com/sirKay1010" },
    { label: "LinkedIn", shape: "linkedin", href: "https://www.linkedin.com/in/kayode-kolawole/" },
    { label: "Email", shape: "mail", href: "mailto:sirkay1001@gmail.com?subject=%5BBuild%5D%20" },
  ],
  kreative: [
    { label: "Kay", shape: "k", href: "/" },
    { label: "Instagram", shape: "instagram", href: "https://www.instagram.com/sir.kayy__" },
    // PLACEHOLDER: swap for Kay's real YouTube / TikTok / Vimeo
    { label: "YouTube", shape: "youtube", href: "https://www.youtube.com/", placeholder: true },
    { label: "Email", shape: "mail", href: "mailto:sirkay1001@gmail.com?subject=%5BKreate%5D%20" },
  ],
};

// ---------- Engineer side ----------

export type Offer = { code: string; title: string; body: string; proof: string };

// Contract work only. GTQR at GTBank is Kay's full-time job, not a contract offer.
export const engineerOffers: Offer[] = [
  {
    code: "01",
    title: "Websites with a point of view",
    body:
      "Product sites, launch pages and portfolios for startups, brands and creatives. Designed, built and shipped fast, without the template look.",
    proof: "OrderUp, House of Shalie",
  },
  {
    code: "02",
    title: "AI assistants with guardrails",
    body:
      "WhatsApp and web assistants that answer from your knowledge base and stay inside the lines: policy layers, escalation, rate limits.",
    proof: "Policy layer at Platr",
  },
  {
    code: "03",
    title: "An extra pair of hands",
    body:
      "Contract engineering inside your team on .NET, Blazor, React or Next.js. Features, tests, deployment scripts, the unglamorous bits included.",
    proof: "Inside teams at Platr and KoladTech",
  },
];

// The engineer hero. The name line types itself out while the portrait forms; the verb in
// the headline cycles through these, and the first one is what the page says without motion.
export const engineerHero = {
  name: "Kayode Kolawole",
  tag: "/ENG",
  line: "Software engineer · Africa-based · Remote ✅",
  verbs: ["build", "create", "code"],
  intro:
    "Software engineer who blends creativity with code to build modern, meaningful applications. Right now exploring and bringing AI into the mix.",
};

// The engineer hero's numbers: general, never about one product.
export const engineerStats = [
  { value: "4+", label: "products shipped since 2024" },
  { value: "5+", label: "years building for production" }, // since 2021
  { value: "4", label: "teams built with since 2021" },
  { value: "2", label: "countries, and remote anywhere" }, // Nigeria and The Gambia
];

// Kay in particles (portrait.ts): small in the engineer hero, where clicking him opens the
// about card, a detail drawing of him enlarged, which the particles fly out to (AboutKay.tsx).
export const engineerPortrait = {
  fig: "Fig. 01",
  view: "Front elevation",
  rotation: "Rotation",
  alt: "Kay's portrait drawn in cyan pixels: the afro, a steady look, the patterned shirt. It turns its head toward your cursor.",
  tag: "A", // the detail callout on the small figure
  open: "About me",
  openLabel: "About Kay: opens Detail A, his portrait enlarged with a few words about him",
};

export const engineerAbout = {
  detail: "Detail A",
  heading: "Kay, enlarged",
  scale: "Scale 2:1",
  close: "Close",
  kicker: "About",
  name: "Kayode Kolawole.",
  aka: "Kay, to most people.",
  // PLACEHOLDER: a first draft, built only from Kay's own details on this site. Kay to rewrite.
  body: [
    "I've been building software since 2021, from a staff registration app at FCDA in Abuja to banking software at GTBank in The Gambia, with teams in both countries along the way. On my own time I build websites with a point of view and AI assistants that stay inside the lines.",
    "I care about the part people touch as much as the part they never see, which is why the other half of me works behind a camera, as kaythekreative.",
  ],
  facts: [
    ["Goes by", "Kay"],
    ["Based", "African, based in Africa · Remote ✅"],
    ["Now", "Software Engineer, GTBank Gambia"],
    ["Studied", "B.Eng. Computer Engineering, University of Ilorin"],
    ["Off the clock", "Photographer and filmmaker"],
  ],
  turnOver: "Turn it over",
};

export type Project = {
  slug: string;
  title: string;
  kind: string;
  year: string;
  role: string;
  summary: string;
  stack: string[];
  stat?: { value: string; label: string };
  /** "What I built": short lines for the project's detail panel */
  details?: string[];
  href?: string;
  image?: string;
  confidential?: boolean;
};

export const projects: Project[] = [
  {
    slug: "gtqr",
    title: "GTQR",
    kind: "Fintech platform",
    year: "2026",
    role: "Lead engineer, GTBank Gambia",
    summary:
      "The bank's merchant QR-payments platform: a staff portal for onboarding merchants and a merchant portal for tracking and reconciling payments.",
    stack: [".NET 10", "ASP.NET Core", "EF Core", "SQL Server", "xUnit"],
    // GTQR results only as relative measures Kay has given (e.g. "40%" / "faster onboarding"),
    // never raw counts. PLACEHOLDER until he shares one.
    details: [
      "Led it end to end: architecture, security, automated testing, deployment and UAT",
      "A staff portal for onboarding merchants",
      "A merchant portal for tracking and reconciling payments",
    ],
    confidential: true,
  },
  {
    slug: "orderup",
    title: "OrderUp",
    kind: "Startup product",
    year: "2026",
    role: "Design and build, end to end",
    summary:
      "Food-ordering startup coming to The Gambia. Built end to end, from research to deployment: web apps and pre-launch site.",
    stack: ["Astro", "TypeScript"],
    details: [
      "Engineered the product end to end, from product research to deployment",
      "Designed and built the web apps",
      "Designed and built the pre-launch site, with an illustrated, animated hero",
      "A customer waitlist and a seller sign-up flow",
    ],
    href: "https://orderuphq.com",
    image: "/work/orderup.webp",
  },
  {
    slug: "house-of-shalie",
    title: "House of Shalie",
    kind: "Portfolio website",
    year: "2026",
    role: "Design and build",
    summary:
      "Portfolio website for a creative director. Currently behind a hand-drawn 'under construction' house with a hidden back door.",
    stack: ["Astro", "TypeScript", "Tailwind CSS", "Sanity", "GSAP"],
    details: [
      "Designed and built the portfolio for a creative director",
      "For now, a hand-drawn 'under construction' house with a hidden back door",
    ],
    href: "https://houseofshalie.com",
    image: "/work/houseofshalie.webp",
  },
  {
    slug: "jusgiveaway",
    title: "JusGiveaway",
    kind: "Consumer product",
    year: "2025",
    role: "Front end lead, small team",
    summary:
      "A gamified giveaway platform: mini-games, an in-app coin economy, rankings, referral rewards and real-time updates.",
    stack: ["C#", "Blazor", "Firebase", "Tailwind CSS"],
    stat: { value: "v2.7", label: "and still shipping" },
    // from Kay's own write-up on the old site; he led the front end in a small team
    details: [
      "Led the front end in Blazor and C#, on Firebase Realtime Database for live updates",
      "A responsive, mobile-first interface in Tailwind CSS, installable as a web app",
      "Guided onboarding with Shepherd.js",
      "Google Analytics across environments",
    ],
    href: "https://jusgiveaway.com",
    image: "/jusGiveaway-project-image.webp",
  },
  {
    slug: "david-bukola-foundation",
    title: "David Bukola Foundation",
    kind: "Client website",
    year: "2024",
    role: "Full-stack build",
    summary:
      "Charity platform with fundraising, volunteer registration and project showcases, deployed with Docker on a VPS.",
    stack: ["Next.js", "Firebase", "Tailwind CSS", "Docker"],
    // from Kay's own write-up on the old site
    details: [
      "Built with Next.js and Tailwind CSS, with Firestore for live data",
      "Fundraising, volunteer registration and project showcases",
      "Contact forms validated on the client and the server",
      "Containerised with Docker and deployed on a VPS",
    ],
    href: "https://davidbukolafoundation.org",
    image: "/davidBukolaFoundation-project-image.webp",
  },
];

// The blank sheet at the end of Selected work: held for the next build.
export const workReserved = {
  stamp: "Reserved",
  kind: "Your project",
  title: "This sheet is blank",
  body: "Held for the next build. A product, a site with a point of view, or an assistant that stays inside the lines.",
  cta: "Start a build →",
};

export type Role = { when: string; title: string; org: string; note: string };

export const experience: Role[] = [
  {
    when: "Apr 2026 to now",
    title: "Software Engineer",
    org: "GTBank (GTCO) Gambia",
    note: "Led GTQR end to end: architecture, security, automated testing, deployment and UAT.",
  },
  {
    when: "Nov 2025 to now",
    title: "Software Engineer, part-time",
    org: "Platr.ng",
    note: "Deterministic policy layer and guardrails for a WhatsApp AI system.",
  },
  {
    when: "Jan 2025 to Jan 2026",
    title: "Software Developer",
    org: "KoladTech",
    note: "Blazor and Firebase web apps with auth, access control and real-time features.",
  },
  {
    when: "Jan to Nov 2024",
    title: "Technology Support Engineer",
    org: "SystemSpecs Group",
    note: "Kept the internal productivity app fast and the database clean.",
  },
  {
    when: "Jul 2021 to May 2022",
    title: "IT Intern",
    org: "FCDA, Abuja",
    note: "Staff registration web app and network uptime for 500+ users.",
  },
];

export const stack = {
  Languages: ["C#", "TypeScript", "JavaScript", "Python", "SQL"],
  Backend: [".NET 10", "ASP.NET Core", "Blazor", "EF Core", "Node.js", "FastAPI", "Django"],
  Frontend: ["React", "Next.js", "Astro", "Tailwind CSS", "Framer Motion"],
  Data: ["SQL Server", "PostgreSQL", "Redis", "Firebase"],
  AI: ["RAG", "Agent workflows", "Guardrails", "OpenAI API"],
};

export const education = [
  "B.Eng. Computer Engineering, University of Ilorin",
  "Harvard CS50W and CS50x",
  "Oracle Cloud Infrastructure AI Foundations",
];

// ---------- Kreative side ----------

export const kreativeOffers: Offer[] = [
  {
    code: "A",
    title: "Brand and product content",
    body: "Photo and short-form video for launches, menus, products and socials. Made to be posted, not just admired.",
    proof: "PLACEHOLDER client",
  },
  {
    code: "B",
    title: "Portraits and personal brands",
    body: "Portraits that look like the person on a good day. For founders, artists, profiles and press kits.",
    proof: "PLACEHOLDER shoot",
  },
  {
    code: "C",
    title: "Events and behind the scenes",
    body: "Coverage that catches the in-between moments, delivered fast enough to post while people still care.",
    proof: "PLACEHOLDER event",
  },
  {
    code: "K",
    title: "The full Kay",
    body: "I shoot your brand and build your website, so the pictures and the product finally belong to each other.",
    proof: "Both sides, one invoice",
  },
];

// The screen at /kreative until the kreative side is ready
export const kreativeInProgress = {
  title: "Kreativity in progress.",
  body: "The photo and film side is still being shot, cut and coloured. The camera's rolling, and you can book me while it does.",
  book: "Book a shoot",
  instagram: "See what I'm shooting ↗",
  meanwhile: "The engineer side is open.",
  turn: "Turn it over",
};

// PLACEHOLDER: replace with Kay's own work. Ratios drive the gallery layout.
export const gallery = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  title: ["Golden hour", "Street light", "Portrait", "Behind the scenes", "Market day", "Blue hour"][i % 6],
  meta: ["Photo", "Film still", "Portrait", "BTS"][i % 4],
  ratio: ["4/5", "3/2", "2/3", "1/1", "4/5", "16/9", "3/4"][i % 7],
  tone: (i * 5) % 6,
}));

// Spotify-style chips that drift through the kreative hero scene
export const sceneChips = [
  { title: "Golden hour", sub: "photo series", depth: 0.9, y: 0.42 },
  { title: "Behind the scenes", sub: "short film", depth: 0.55, y: 0.6 },
  { title: "Portraits", sub: "2026", depth: 0.75, y: 0.3 },
];

// ---------- Landing ----------

// On phones the landing is a window onto a wider world. Leaning toward a side pans it, and
// these pieces sit out in that world, fading in as the view reaches them. Keep them short.
export const landingPeek = {
  engineer: {
    sheet: ["/ENG", "SHEET 01"],
    code: [
      "// kay.ts",
      "export const kay = {",
      '  side: "engineer",',
      '  stack: ["C#", "TypeScript"],',
      '  open: "contract work",',
      "};",
    ],
    stat: { value: "5+", label: "years building for production" }, // since 2021
    open: "Available for contract work",
    reach: "Remote · open to travel",
    // Africa top to bottom, Tunisia's tip to Cape Agulhas, with a dimension line between: the continent, not one place
    span: ["37° N", "35° S"],
    place: "Africa-based",
    titleBlock: { title: "Kay the Engineer", drawn: "K. Kolawole", sheet: "01 of 02" },
    end: taglines.engineer,
  },
  kreative: {
    photo: null as string | null, // PLACEHOLDER: a photo of Kay in /public, e.g. "/kay.jpg" (3:4)
    photoCaption: "Frame 01 · Kay",
    tagline: taglines.kreative,
    craft: "Photo and film",
    offers: "Brand content · Portraits · Events",
    handle: "@sir.kayy__",
    exif: "f/1.8 · 1/125 · ISO 400", // viewfinder flavour, not a claim about gear
    reach: "Africa-based · open to travel",
    end: "I kreate things that move.",
  },
};

// The landing's pause: it stops the motion that runs by itself (the mark turning, its sway, the
// light and the grain). Phones show only the icon, so the word is read out with "the motion".
export const landingStill = {
  pause: "Pause",
  play: "Play",
  said: " the motion",
};

// ---------- The pages that aren't pages ----------

// An address that isn't on the site, and a page that broke. Both stand on the landing's seam.
export const notFoundPage = {
  title: "Page not found",
  line: "This page fell through the seam.",
  sub: "It isn't on either side. Pick one, or go back to the start.",
};

export const errorPage = {
  title: "Something came apart",
  line: "Something came apart.",
  sub: "That one's on me, not you. Try again, or pick a side.",
  retry: "Try again",
};

export const seamLinks = {
  engineer: "Kay the Engineer",
  kreative: "Kay the kreative",
  start: "Back to the start",
};
