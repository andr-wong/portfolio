export const RESUME_URL = '/andrew-wong-resume.pdf';

export type StatItem = { n: number | string; suffix: string; cap: string };
// Evidence, not a self-rating: each skill cites the projects (keys of
// BENTO.projects / BENTO.building) that actually used it, plus an
// optional note for work that isn't on this page (e.g. coursework).
export interface Skill {
  name: string;
  usedIn: string[];
  note?: string;
}

export type TimelineEntry = [string, string];
export type NowEntry = [string, string];
export type PrincipleEntry = [string, string];

export interface ProjectData {
  tag: string;
  name: string;
  desc: string;
  stack: string[];
  url?: string;
  host?: string;
  award?: string;
  live?: boolean;
  github?: string;
  // One line, outcome first, only from a source that backs it up.
  result?: string;
}

export interface ContactInfo {
  email: string;
  github: string;
  linkedin: string;
}

export interface InterestItem {
  tag: string;
  name: string;
  desc: string;
  chips: string[];
}

export const BENTO = {
  name: ['Andrew', 'Wong'] as const,
  status: '● Open to graduate roles, 2026',
  tagline:
    "Final-year CS student at the University of Adelaide. When I see a process being done by hand that shouldn't be, I tend to end up writing the software for it: event platforms, civic tooling, and the small apps that quietly retire a WhatsApp chain.",
  location: { city: 'Adelaide, SA', meta: 'Adelaide, SA · UTC+9:30' },
  stats: [
    { n: 3, suffix: 'yr', cap: 'writing production code' },
    { n: 10, suffix: '', cap: 'projects shipped or completed' },
    { n: 3, suffix: '', cap: 'apps live in production' },
    { n: '2nd', suffix: '', cap: 'CSC × UPC Hackathon 2025' },
  ] as StatItem[],
  skills: [
    { name: 'TypeScript / JS', usedIn: ['mapster', 'headcount', 'hcf', 'reimbursements', 'sst', 'trip', 'churchApp'] },
    { name: 'Supabase / Postgres', usedIn: ['mapster', 'headcount', 'hcf', 'reimbursements'] },
    { name: 'React / Next.js', usedIn: ['hcf', 'reimbursements', 'churchApp'] },
    { name: 'LLM & vision APIs', usedIn: ['mapster', 'reimbursements'] },
    { name: 'Cloudflare Workers / D1', usedIn: ['sst', 'trip'] },
    { name: 'Maps · GL / OSRM', usedIn: ['mapster', 'hcf'] },
    { name: 'Python', usedIn: ['mapster'], note: 'ML coursework' },
    { name: 'SvelteKit', usedIn: ['mapster'] },
    { name: 'C++ · R', usedIn: [], note: 'coursework' },
  ] as Skill[],
  projects: {
    mapster: {
      tag: 'PRJ_001',
      award: '2nd · CSC × UPC 2025',
      result: '2nd place at CSC × UPC Hackathon 2025, with 100+ live events from six sources.',
      name: 'Mapster',
      desc: "Adelaide's events, pulled onto one map. 100+ listings from six live sources (Eventbrite, Ticketmaster, Adelaide Festival Centre, SA Tourism, and more), deduped against each other so the same gig doesn't show up six times. Also reads paper posters: point OpenAI Vision at a photo of a flyer stapled to a pole, get a structured event out the other end. Built the map, the Ticketmaster integration, and the scraper dedup logic myself, with the HackerCodex team, in one hackathon weekend.",
      stack: ['SvelteKit', 'FastAPI', 'Supabase', 'Mapbox GL', 'OpenAI'],
      github: 'https://github.com/andr-wong',
    } as ProjectData,
    headcount: {
      tag: 'PRJ_002',
      name: 'Headcount',
      result: 'Replaced a hand-typed WhatsApp count; in use at Hope Church since 2024.',
      live: true,
      desc: "Two Sunday services, attendance tracked by someone typing it into WhatsApp by hand. Built the app that replaced it: paste-to-import for the exact message formats staff already used, so nobody had to change how they worked. Kept growing since launch: two counters can now see each other's tallies live so nobody double-counts a row, there's a searchable lookup for returning visitors, and pastors get a stats view broken down by week, month, and year.",
      stack: ['Vanilla JS', 'Supabase', 'Edge Fns'],
      url: 'https://headcount.andrwong.com',
      host: 'headcount.andrwong.com',
      github: 'https://github.com/andr-wong',
    } as ProjectData,
    hcf: {
      tag: 'PRJ_003',
      name: 'HCF Router',
      result: 'A weekly by-hand passenger and driver match, now worked out by the app.',
      desc: 'Someone used to sit down every week and manually match passengers to drivers. Now Dijkstra\'s algorithm does it: high-priority passengers seated first, everyone else route-optimised by total distance. Addresses save between runs, groups and destinations are configurable, and the whole thing renders on a live map with autocomplete on the address fields.',
      stack: ['Next.js', 'MapLibre', 'OSRM', 'Supabase', 'Mapbox Geocoding', 'Zustand'],
    } as ProjectData,
    reimbursements: {
      tag: 'PRJ_004',
      name: 'Reimbursement Portal',
      result: 'Built to turn a ~20 minute claim into a photo and a tap.',
      live: true,
      desc: "Claiming a reimbursement at Hope Church used to mean emailing different people, then someone hand-typing every cost and GST amount into a spreadsheet. Now you photograph the receipt. Claude reads the date, store, total and GST off it, a check catches GST that doesn't add up before anything is sent, and the portal fills in the church's exact Excel claim form and emails it to whoever handles that department. Department, organiser and event are suggested from past claims, so most receipts need a single tap.",
      stack: ['Next.js', 'Supabase', 'Claude Vision', 'ExcelJS', 'Resend'],
      url: 'https://hcf-reimbursement-portal.vercel.app',
      host: 'hcf-reimbursement-portal.vercel.app',
    } as ProjectData,
    sst: {
      tag: 'PRJ_005',
      name: 'Sunday Setup Checklist',
      result: 'One shared list for the whole setup team, live on every phone.',
      desc: "The Sunday setup team worked off a static checklist, so nobody could tell what someone else had already done. Now everyone opens the same link on their phone and a tick shows up on every screen straight away, even after a phone sleeps or drops offline. The list clears itself at midnight every Monday, the top of the page says which bins go out this week, and anyone on the team can change the tasks by editing one Markdown file on GitHub.",
      stack: ['Cloudflare Workers', 'Durable Objects', 'TypeScript', 'Playwright'],
    } as ProjectData,
    trip: {
      tag: 'PRJ_006',
      name: 'Trip Planner',
      result: 'Travelled with it for all 53 days; 65 of its 268 commits were made on the road.',
      desc: "53 days across Asia, travelling solo. Instead of juggling screenshots and booking emails, I built the app I travelled with: an offline-first PWA with the itinerary hour by hour, every train seat and flight gate, a push reminder before each flight's online check-in, and state that syncs across devices without overwriting edits. Family got their own invite-only view with flights, hotels, weather and my \"I'm safe\" check-ins. I kept updating it from the road, 268 commits in all.",
      stack: ['Vanilla JS', 'Cloudflare Pages', 'D1', 'Web Push', 'Service Worker'],
    } as ProjectData,
  },
  building: {
    churchApp: {
      tag: 'WIP_001',
      name: 'Hope Adelaide App',
      desc: "Hope Church pays around $150 a month for a hosted church app it can't really change. With a co-developer, I'm building the replacement: an iOS and Android app for 400 to 500 members that covers everything the current one does, plus the features it can't. The church owns it, so changes ship when the church needs them instead of whenever a vendor gets round to it.",
      stack: ['Expo', 'React Native', 'TypeScript', 'Zustand'],
    } as ProjectData,
    parking: {
      tag: 'WIP_002',
      name: 'Parking Finder',
      desc: "Every trip into the Adelaide CBD starts the same way: open Wilson, open UPark+, compare rates for however long I'm staying, which can be anywhere from one hour to sixteen. I'm building the tool that does that comparison for me and picks the cheapest car park for the exact stay. It's for my own trips first; if it holds up, it might become an app other people can use.",
      stack: [],
    } as ProjectData,
  },
  timeline: [
    ['2026', 'Final year. Shipped the reimbursement portal. Open to grad roles.'],
    ['2025', 'Mapster, 2nd at CSC × UPC Hackathon.'],
    ['2024', 'Retail at JB Hi-Fi & Myer. Shipped Headcount.'],
    ['2023', 'Switched Mech Eng → Computer Science, UofA.'],
  ] as TimelineEntry[],
  now: [
    ['reading', 'The Pragmatic Programmer'],
    ['cooking', 'Cantonese, on a budget'],
    ['weekend', 'Mapbox styles & church'],
    ['study', "BCS · UofA · '26"],
  ] as NowEntry[],
  contact: {
    email: 'andrwong101@gmail.com',
    github: 'https://github.com/andr-wong',
    linkedin: 'https://linkedin.com/in/andrwong',
  } as ContactInfo,
};

export const BENTO_PERSONAL = {
  status: '● Off the clock',
  headline: ['The other', 'half.'] as const,
  headlinePress: 'The other half',
  tagline:
    "Coffee, code, and church on Sundays. Adelaide is home. Here's what I do when nothing's shipping: the books, the food, and the volunteering that quietly produced half the projects on the other page.",
  location: { city: 'Adelaide, SA', meta: 'Adelaide, AU · GMT+9:30' },
  stats: [
    { n: 3, suffix: '', cap: 'yrs on the sales floor' },
    { n: 6, suffix: '', cap: 'languages dabbled in' },
    { n: 3, suffix: '', cap: 'projects with a map' },
    { n: 1, suffix: '', cap: 'home in Adelaide' },
  ] as StatItem[],
  cook: {
    tag: 'OFF-CLOCK 01',
    name: 'Cooking on a budget',
    desc: "My first real web app scraped supermarket prices to find the cheapest ingredients per recipe. Cantonese home-style most nights, plus whatever's on special.",
    chips: ['Cantonese', 'price-scraper', 'cast iron'],
  } as InterestItem,
  maps: {
    tag: 'OFF-CLOCK 02',
    name: 'Maps & routes',
    desc: "I'll happily lose a Saturday to Mapbox styles. Three of my projects involve a map. This is not a coincidence.",
    chips: ['Mapbox', 'OSRM', 'cartography'],
  } as InterestItem,
  faith: {
    tag: 'OFF-CLOCK 03',
    name: 'Church community',
    desc: 'Hope Church Adelaide. Most of my software lands here first: Headcount and the transport router both live in this orbit.',
    chips: ['Hope Church', 'Sundays', 'volunteer'],
  } as InterestItem,
  now: [
    ['reading', 'The Pragmatic Programmer'],
    ['listening', 'Lo-fi house & film scores'],
    ['cooking', 'Cantonese, on special'],
    ['home', 'Adelaide · GMT+9:30'],
  ] as NowEntry[],
  principles: [
    ['on shipping', 'A tool is a tool when someone uses it on Sunday without asking me how.'],
    ['on stack', 'Pick the smallest thing that makes the next six months pleasant.'],
    ['on Adelaide', 'Quietly the best place to build software in.'],
  ] as PrincipleEntry[],
  retail: {
    label: 'Plot twist',
    line: "3 years on the sales floor: JB Hi-Fi, Myer, Macca's. Best engineering-communication training I've had.",
  },
  contactLine: 'Coffee, or code review.',
  contact: {
    email: 'andrwong101@gmail.com',
    github: 'https://github.com/andr-wong',
    linkedin: 'https://linkedin.com/in/andrwong',
  } as ContactInfo,
};
