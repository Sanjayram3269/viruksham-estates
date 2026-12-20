// Verified company facts drawn from the supplied roadmap image and company assets.
// Do not add prices, statistics, dates, approvals or biographical claims here without approval.

export const officeAddress =
  "10, Gandhi St, State Bank Of India Colony, Chitlapakkam, Tambaram, Tamil Nadu 600064";

export const mapUrl =
  "https://www.google.com/maps/search/?api=1&query=10%2C%20Gandhi%20St%2C%20State%20Bank%20Of%20India%20Colony%2C%20Chitlapakkam%2C%20Tambaram%2C%20Tamil%20Nadu%20600064";

export const founder = {
  name: "R. Sathish Kumar",
  role: "Proprietor, Viruksham Estates",
} as const;

export type RoadmapIcon =
  | "briefcase"
  | "users"
  | "building"
  | "landmark"
  | "scale"
  | "community"
  | "compass";

export interface RoadmapMilestone {
  year: string;
  title: string;
  tag: string;
  icon: RoadmapIcon;
  body: string;
}

// Years, titles and phrases below follow the founder roadmap supplied for the website update.
export const roadmapMilestones: RoadmapMilestone[] = [
  {
    year: "1994",
    title: "Industry professional",
    tag: "The foundation",
    icon: "briefcase",
    body: "The supplied roadmap begins in 1994 with an industry-professional chapter, described with the phrase “Engineering Excellence”. It marks the earliest milestone in the founder’s professional timeline.",
  },
  {
    year: "2005",
    title: "Network marketing",
    tag: "Building connections",
    icon: "users",
    body: "The roadmap identifies a move into network marketing in 2005, framed around “Building Connections”. Relationships and networks become a visible chapter in the story.",
  },
  {
    year: "2009",
    title: "GEMSS Real Estates",
    tag: "Property enters the story",
    icon: "building",
    body: "In 2009, the roadmap records GEMSS Real Estates with the line “Turns Dreams into Reality”. This is the first real-estate business explicitly named in the supplied timeline.",
  },
  {
    year: "2019",
    title: "Shivshakthi Sai Constructions",
    tag: "Construction chapter",
    icon: "landmark",
    body: "The 2019 milestone names Shivshakthi Sai Constructions and the promise “Built on Trust, Focused on Quality”. The roadmap presents this as another chapter in the wider professional journey.",
  },
  {
    year: "2020",
    title: "Advocate — Bar Council of Delhi",
    tag: "Legal perspective",
    icon: "scale",
    body: "The roadmap lists an advocate milestone associated with the Bar Council of Delhi in 2020, with the phrase “Strategic Minds, Strong Defense”. This page records the wording supplied in the roadmap and does not independently verify professional registration.",
  },
  {
    year: "2021",
    title: "Treasurer, AIADMK — Tambaram East",
    tag: "Community and public life",
    icon: "community",
    body: "The 2021 entry records the role “Treasurer, AIADMK, Tambaram East”, accompanied by “Party Driven, People Focused”. It is included as shown on the founder’s supplied roadmap, not as an independently verified current position.",
  },
  {
    year: "2022",
    title: "Digital Assets Advisor",
    tag: "Exploring new asset classes",
    icon: "compass",
    body: "The roadmap adds a Digital Assets Advisor chapter in 2022 with the line “Unlock your Potential”. It signals an additional professional interest alongside the earlier chapters.",
  },
];

/** Work locations read directly from the supplied asset filenames. */
export const workLocations = [
  "Chitlapakkam",
  "East Tambaram",
  "Madambakkam",
  "Iyyappanthangal",
] as const;

/** Layout locations read directly from the supplied brochures and plan. */
export const layoutLocations = [
  "Avalur Panchayat, Walajabad Taluk",
  "Seeyamangalam Village, Walajabad",
] as const;

export const workingPrinciples = [
  {
    number: "01",
    title: "Architectural integrity",
    description:
      "A clear relationship between proportion, material and everyday function.",
  },
  {
    number: "02",
    title: "Transparent trust",
    description:
      "Straightforward information and considered guidance through each step.",
  },
  {
    number: "03",
    title: "Enduring value",
    description:
      "A long-view perspective on location, community and the life of a place.",
  },
] as const;
