// Single source of truth for site copy and data.
// Anything marked PLACEHOLDER is waiting on real assets or wording from Kay.

import type { HeroPhoto } from "@/components/kreative/HeroPicture";
import type { Greeting } from "./studio/types";

export type Side = "engineer" | "kreative";

export const site = "https://kaythekreative.dev";

export const person = {
  name: "Kayode Kolawole",
  short: "Kay",
  location: "The Gambia", // the country alone, for the landing's clock
  // the brand's one answer for where Kay is: every bio and location line uses it
  place: "Africa-based, currently in The Gambia and open to remote work",
  availability: "Available for contract work, remote or on-site",
  cv: "/resume.pdf",
};

// Each side has its own address (Kay, 30 December 2026), and its own word at the front of an email's subject,
// so what comes in sorts itself. The forms use the same words (useFormspree.ts has where they are sent)
export const mail: Record<Side, { address: string; subject: string }> = {
  engineer: { address: "sirkay1001@gmail.com", subject: "[Build]" },
  kreative: { address: "kaythekreative1@gmail.com", subject: "[Shoot]" },
};
export const mailTo = (side: Side) => `mailto:${mail[side].address}?subject=${encodeURIComponent(`${mail[side].subject} `)}`;

export const taglines = {
  landing: "I build things that work and frame things that matter.",
  turnOver: "Same Kay, turned over. Pick a side.",
  engineer: "I build things that work.",
  kreative: "Kreative with a K.",
};

// The main line, moving (MainLine.tsx): its two "things" change together, in pairs, in this order.
// Screen readers and reduced motion get the first pair only: taglines.landing.
export const mainLine = {
  build: "I build",
  work: "that work and frame",
  matter: "that matter.",
  pairs: [
    ["things", "things"],
    ["products", "memories"],
    ["websites", "moments"],
    ["apps", "stories"],
  ] as const,
};

// Each side's line and plain label, under the brand's one name, kaythekreative
export const sideNames = {
  engineer: { line: "The Kreative Engineer", label: "Software engineer" },
  kreative: { line: "Kreative with a K", label: "Photographer and filmmaker" },
};

export type SocialShape = "k" | "github" | "linkedin" | "instagram" | "youtube" | "mail";

export type Social = {
  label: string;
  shape: SocialShape;
  href: string;
  placeholder?: boolean; // not shown until it has a real address
};

export const socials: Record<Side, Social[]> = {
  engineer: [
    { label: "Kay", shape: "k", href: "/" },
    { label: "GitHub", shape: "github", href: "https://github.com/sirKay1010" },
    { label: "LinkedIn", shape: "linkedin", href: "https://www.linkedin.com/in/kayode-kolawole/" },
    { label: "Email", shape: "mail", href: mailTo("engineer") },
  ],
  kreative: [
    { label: "Kay", shape: "k", href: "/" },
    { label: "Instagram", shape: "instagram", href: "https://www.instagram.com/sir.kayy__" },
    // PLACEHOLDER: swap for Kay's real YouTube / TikTok / Vimeo
    { label: "YouTube", shape: "youtube", href: "https://www.youtube.com/", placeholder: true },
    { label: "Email", shape: "mail", href: mailTo("kreative") },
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
  // Kay chose his full name for the cover (December 2026), over "Kay"
  name: "Kayode Kolawole",
  tag: "/ENG",
  line: `Software engineer · ${person.place}`,
  verbs: ["build", "create", "code"],
  intro:
    "I'm a software engineer. I blend creativity with code to build modern, meaningful applications, and right now I'm bringing AI into the mix.",
};

// The engineer hero's numbers: general, never about one product.
export const engineerStats = [
  { value: "4+", label: "products shipped since 2024" },
  { value: "5+", label: "years building for production" }, // since 2021
  { value: "6", label: "teams built with since 2021" }, // the five in `experience`, and GGE, which Kay is adding (his count, 31 December 2026)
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
  openLabel: "Fig. 01, About me: opens Detail A, the portrait enlarged with a few words about me",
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
    "I care about the part people touch as much as the part they never see, which is why the other half of me works behind a camera.",
  ],
  facts: [
    ["Goes by", "Kay"],
    ["Based", person.place],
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
    // no figures for GTQR on the site at all (Kay, 30 December 2026)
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
      "Portfolio for a photographer, filmmaker and creative director, built as a house: come in through the front door, and every kind of work has its own room.",
    stack: ["Astro", "TypeScript", "Tailwind CSS", "Sanity", "GSAP"],
    details: [
      "Designed and built the portfolio for a creative director",
      "A front door to click, and a hallway to the rooms behind it",
      "Films in the cinema, photography pegged up in the darkroom, writing in the study",
      "A light cord that changes the colours of the whole house",
    ],
    href: "https://houseofshalie.com",
    image: "/work/house-of-shalie-door.webp",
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

// The blank sheet at the end of Selected work: held for the visitor, to work with Kay (his idea).
export const workReserved = {
  stamp: "Reserved for you",
  kind: "Your project",
  title: "This sheet is yours",
  body: "I've kept it blank for what we build together. A product, a site with a point of view, or an assistant that stays inside the lines.",
  cta: "Start a build →",
};

// The heading over the logo strip under the engineering cover. The logos are the studio's (/studio/brands)
export const engineerBrands = { title: "Clients and teams" };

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

// The heading over the logo strip under the kreative hero. The logos are the studio's (/studio/brands)
export const kreativeBrands = { title: "Brands I've worked with" };

// The cards in "What I'm booked for". Kay changes their words in the studio, under Booking (getOffers in work.ts), and
// these are what shows until he does. `proof` is who it was for: empty, it doesn't show. K is always both sides
export const kreativeOffers: Offer[] = [
  {
    code: "A",
    title: "Brand and product content",
    body: "Photo and short-form video for launches, menus, products and socials. Made to be posted, not just admired.",
    proof: "",
  },
  {
    code: "B",
    title: "Portraits and personal brands",
    body: "Portraits that look like the person on a good day. For founders, artists, profiles and press kits.",
    proof: "",
  },
  {
    code: "C",
    title: "Events and behind the scenes",
    body: "Coverage that catches the in-between moments, delivered fast enough to post while people still care.",
    proof: "",
  },
  {
    code: "K",
    title: "The full Kay",
    body: "I shoot your brand and build your website, so the pictures and the product finally belong to each other.",
    proof: "Both sides, one invoice",
  },
];

// what a shoot still being worked on says on its card in the story (it was the whole of /kreative
// once, while the side was being made)
export const kreativeInProgress = { title: "Kreativity in progress.", soon: "Coming soon" };

// ---------- Kreative side (at /kreative) ----------

// where the call sheet's golden hour is worked out for
// what is being asked for, in the booking form (Kay, 29 December 2026: "What to bring" said nothing)
export const callSheetKinds = { asks: "Do you need photos, video or both?", options: ["Photos", "Video", "Both"] };

export const callSheetSun = { place: "Banjul", lat: 13.45, lon: -16.58 };

export const kreativeHome = "/kreative";

export const kreativeHero = {
  title: taglines.kreative,
  // The line under Kay, in both views, until he writes another in the studio, under Hero (getHeroes in work.ts)
  line: "Photographer and filmmaker, framing memories, moments and stories",
  // the brand's place line, across the viewfinder's three readouts, a dot between them
  readout: ["Africa-based", "Currently in The Gambia", "Open to remote work"],
  // Kay, cut out of the photo so the sun shows behind him. Kay chooses another in the studio, under
  // Hero; this is the one when he hasn't. `face` and `sax` are where the camera focuses, as parts
  // of the picture: middle x, middle y, width.
  photo: {
    src: "/kay/kay-sax.webp",
    w: 832,
    h: 1532,
    alt: "Kay with a saxophone, looking down at the keys",
    cut: true,
    close: 1,
    face: [0.505, 0.2, 0.34],
    sax: [0.77, 0.59, 0.34],
  } as HeroPhoto,
};

// The work, in two: photography and filmmaking. Each is a place in the story under the hero (the
// tracking bar switches between them) and a page of its own at /kreative/<slug>. The pills
// that drift through the place are its sets (photography's are albums), and a pill opens the page
// on that set. The story places the pills itself, so sets can be added, renamed or taken away
// here (and, later, from the files) without touching it. Up to six drift through the story; the
// page shows every one. The id is the set's address (?set=golden-hour): keep it when renaming.
export type Link = { href: string; label: string };
export type WorkSet = {
  id: string;
  title: string;
  sub: string;
  cover?: string; // a shot's id; otherwise its first
  other?: Link; // the same shoot's other half: "Watch the video"
  soon?: boolean; // a shoot still being worked on: a "Kreativity in progress" card, and nothing to open yet
};

export type Shot = {
  id: string;
  title: string;
  set: string; // a WorkSet's id
  ratio: string; // "w/h", drives the wall's layout
  tone: number; // PLACEHOLDER colours until there is a picture
  src: string | null; // the photo, or a video's poster: in /public, or in the store, with {w} where its width goes
  video: string | null; // in /public, or "mux:" and its id
  // what the studio's own pictures add (src/lib/work.ts)
  w?: number; // how wide the picture really is
  alt?: string;
  colour?: string; // its average, until it has loaded
  from?: number; // the second a video's loop starts at, as it floats by on a pill
  seconds?: number; // how long a video is
  pick?: boolean; // circled in the studio: on the wall before an album is chosen
  shoot?: string; // the shoot a video belongs to (?shoot=vintage)
  other?: Link; // the same shoot's other half: "See the photos"
};

// the name of the place where the work lives: over the tabs, in the story and on the work pages
export const kreativePlace = "My kreative place";

// the first shoot on the photography page, the frames circled in the studio: its name, and the small tag by it (Kay's words)
export const kreativePicks = { title: "Favorites", tag: "Selected" };

// what floats through a place in the story: its first sets, up to this many cards of shoots still to
// come on top of them, and up to this many of an album's photos on its card
export const storyPills = 6;
export const storySoon = 2;
export const storyPictures = 10;

export type Work = {
  slug: string;
  name: string; // on the tracking bar
  kind: string; // and small beside it, what it is plainly
  open: string; // the button that opens the page
  heading: string; // at the top of the page
  title: string; // a mood, not a claim about a shoot
  things: string[]; // over the button: "The a, the b, the c and ..."
  rest: string; // and how that line ends
  light: [string, string, string]; // the colours of its out-of-focus lights (Kay keeps these: no footage behind)
  ground: string; // and the glow behind them
  moving: boolean; // its shots play: a play mark on each
  sets: WorkSet[];
  shots: Shot[];
  shoots?: { id: string; title: string; year?: number; credits?: Partial<Record<string, string>> }[]; // the shoots its videos come from, and who made them (the studio's credits)
};

// PLACEHOLDER: every shot and set below is a stand-in. The real ones come from the studio
// (/studio, through src/lib/work.ts) and take over a page as soon as it has something to show.
const standIns = (slug: string, rows: [title: string, set: string, ratio: string, tone: number][]): Shot[] =>
  rows.map(([title, set, ratio, tone], i) => ({ id: `${slug}-${i + 1}`, title, set, ratio, tone, src: null, video: null }));

export const kreativeWork: Work[] = [
  {
    slug: "photography",
    name: "Stills",
    kind: "Photography",
    open: "See the photography",
    heading: "Selected frames",
    title: "Golden Hour",
    things: ["portraits", "golden hour shots", "candids"],
    rest: "and all things in between",
    light: ["#ffb070", "#ff5e3e", "#f2b562"],
    ground: "#7a2a1a",
    moving: false,
    // PLACEHOLDER: the albums are stand-ins until Kay names his own
    sets: [
      { id: "golden-hour", title: "Golden hour", sub: "photo series" },
      { id: "portraits", title: "Portraits", sub: "2026" },
      { id: "street-light", title: "Street light", sub: "after dark" },
      { id: "market-day", title: "Market day", sub: "on the street" },
      { id: "blue-hour", title: "Blue hour", sub: "photo series" },
    ],
    shots: standIns("photography", [
      ["Golden hour", "golden-hour", "4/5", 0],
      ["Street light", "street-light", "3/2", 5],
      ["Side light", "portraits", "2/3", 4],
      ["Low sun", "golden-hour", "1/1", 3],
      ["Market day", "market-day", "4/5", 2],
      ["Blue hour", "blue-hour", "16/9", 1],
      ["Window seat", "portraits", "3/4", 0],
      ["Last bus", "street-light", "4/5", 5],
      ["Stall to stall", "market-day", "3/4", 4],
      ["Off guard", "portraits", "3/2", 4],
      ["Lights coming on", "blue-hour", "3/2", 1],
      ["Press kit", "portraits", "2/3", 3],
      ["The way home", "golden-hour", "1/1", 2],
      ["Change, counted", "market-day", "1/1", 2],
      ["Night market", "street-light", "4/5", 1],
      ["Before the rain", "blue-hour", "4/5", 5],
    ]),
  },
  {
    slug: "filmmaking",
    name: "Stills in motion",
    kind: "Filmmaking",
    open: "See the filmmaking",
    heading: "Selected cuts",
    title: "Rolling",
    things: ["films", "reels", "brand ads"],
    rest: "and everything behind the scenes",
    light: ["#f2b562", "#ffd29a", "#ff5e3e"],
    ground: "#5a3418",
    moving: true,
    sets: [
      { id: "films", title: "Films", sub: "short films and events" },
      { id: "reels", title: "Reels", sub: "vertical, for the feed" },
      { id: "brand-ads", title: "Brand ads", sub: "launches, menus, products" },
    ],
    shots: standIns("filmmaking", [
      ["Soundcheck", "films", "16/9", 1],
      ["The menu", "brand-ads", "9/16", 2],
      ["Call time", "reels", "9/16", 5],
      ["First dance", "films", "16/9", 4],
      ["Launch day", "brand-ads", "16/9", 4],
      ["Unboxed", "reels", "9/16", 3],
      ["Golden hour, moving", "films", "16/9", 2],
      ["First pour", "brand-ads", "9/16", 0],
      ["Up close", "reels", "9/16", 5],
      ["The crowd", "films", "16/9", 0],
      ["Coming soon", "brand-ads", "16/9", 1],
      ["Doors open", "reels", "9/16", 2],
      ["Half speed", "films", "16/9", 3],
      ["From the pass", "brand-ads", "9/16", 4],
    ]),
  },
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
    reach: person.place,
    coords: "13.4° N · 16.6° W", // roughly Greater Banjul
    place: "The Gambia",
    titleBlock: { title: "The Kreative Engineer", drawn: "K. Kolawole", sheet: "01 of 02" },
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
    reach: person.place,
    end: "I frame things that matter.",
  },
};

// The landing's one instruction, under the gauge at the top: the turning shows itself, so it only
// says how to go in
export const landingHint = {
  desktop: "Click a side",
  mobile: "Tap a side",
};

// The landing's pause: it stops the motion that runs by itself (the mark turning, its sway, the
// light and the grain). Phones show only the icon, so the word is read out with "the motion".
export const landingStill = {
  pause: "Pause",
  play: "Play",
  said: " the motion",
};

// ---------- The two views ----------

// The welcome (Welcome.tsx), on a first visit only. These are Kay's own words, tidied, and what shows until he
// writes others in the studio, under Welcome (getWelcome in work.ts). In the note a new line begins at each \n.
// By itself, the first "kreativity" turns its c over into a k, "click" reads "tap" on phones, and the simple
// view's name is in bold (WelcomeNote.tsx).
export const welcome: Greeting = {
  look: "note",
  title: "Welcome to my portfolio.",
  note: [
    "It's meant to be fun and interactive,",
    "showing how I add kreativity, but with a K, to everything I do.",
    "If you'd rather go straight to the point, click Simple view in the menu at any time.",
    "Otherwise, enjoy the kreative experience.",
  ].join("\n"),
  read: "Read my note",
  more: "Read more",
  simple: "Simple",
  simpleLine: "Quick and calm",
  kreative: "Kreative",
  kreativeLine: "Full motion",
};
export const welcomeSaid = {
  fold: "Fold it away", // the link under the tiles, once the note is open
  less: "Read less", // the short look's
  alt: "Kay, drawn in particles, standing on the line between two sides: cyan pixels on the left, warm light on the right",
};

// what each view is called, in the menu and in the welcome
export const viewNames = { simple: "Simple view", kreative: "Kreative experience" };

// the menu at the top right of each side (SideMenu). The way to the other view is named by viewNames and
// told by viewNotes, and turning it over by the other side's label
export const sideMenu = {
  name: "Menu",
  out: { label: "Step out", note: "Back to where the two sides meet" },
  turn: "Turn it over",
  theme: { label: "Theme", dark: "Dark", light: "Light" },
};

// what the other view is, in a sentence, in the menu
export const viewNotes = {
  simple: "The same pages and words, kept plain and quick.",
  kreative: "The full site, with all the fun and motion.",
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

// The privacy note (/privacy), a draft for Kay to approve or rewrite. Every line says what the code does, so change it
// when that changes: the forms (useFormspree.ts), the counting (Visits.tsx), and what the browser keeps (view.ts, ThemeSwitch, kit.tsx)
export const privacyNote = {
  title: "Privacy note",
  about: "What I do with your name, email and message when you write to me, what this website counts, and what your browser remembers.",
  changed: "2026-12-30",
  intro: "On a shoot, you'd sign a release for me. This is the same form the other way round: what I do with what you give me, signed by me.",
  parts: [
    {
      id: "when-you-write-to-me",
      title: "When you write to me",
      body: "The forms ask for your name, your email and what you have in mind. The call sheet also takes a day, a place and, if you want the website too, a few words about it. I use all of it to answer you and to plan the work.\n\nI don't sell it, and I won't put you on a mailing list.",
    },
    {
      id: "where-it-goes",
      title: "Where it goes",
      body: "A service called Formspree takes the form and sends it to my email, which is with Google. Formspree keeps a copy in my account there. This website doesn't keep one.",
    },
    {
      id: "if-youre-only-looking-around",
      title: "If you're only looking around",
      body: "I count visits, to see what people look at: which pages, roughly where from, on what kind of device, and which website sent them. Vercel does the counting. It uses no cookies, and it can't tell that you're the same person tomorrow, or follow you to another website.\n\nThere are no adverts here.",
    },
    {
      id: "what-your-browser-remembers",
      title: "What your browser remembers",
      body: "One cookie, for the view you picked, for a year. Your browser also keeps whether you like it light or dark, and whether you paused the motion. None of it says who you are.",
    },
    {
      id: "who-delivers-it",
      title: "Who delivers it",
      body: "As with any website, the companies that deliver this one see your internet address when they send you a page, a photo or a film. Here those are Vercel, Cloudflare and Mux. Links to places like Instagram and GitHub take you to their websites, which have their own rules.",
    },
    {
      id: "if-you-change-your-mind",
      title: "If you change your mind",
      body: "Ask me what I have from you, or ask me to delete it, and I will.",
    },
  ],
};
// how the pages and the forms point to it
export const privacyLinks = { foot: "Privacy", form: "What I do with your details" };

export const seamLinks = {
  engineer: "Software engineer",
  kreative: "Photographer and filmmaker",
  start: "Back to the start",
};
