// Central media manifest for all company-supplied Viruksham Estates assets.
// Every path below resolves to a file under public/viruksham-asset/.
// Nothing in this file invents project specifications, status, pricing or dates.

const root = "/viruksham-asset/";
const construction = root + "Construction%20Site%20Photos/";
const layouts = root + "Layout%20Sketch%20%26%20Broucher/";
const launch = root + "Site%20Launch%20Photos/";
const launchVideos = root + "Site%20Launch%20Videos/";
const officeVideo = root + "Office%20Video/Viruksham%20Office%20Video.mp4";

export type MediaKind =
  | "architectural-visualisation"
  | "documentary-photograph"
  | "layout-brochure"
  | "layout-sketch"
  | "video";

export type MediaVerification = "supplied" | "association-unconfirmed";

export interface MediaAsset {
  id: string;
  originalFilename: string;
  src: string;
  kind: MediaKind;
  subject: string;
  placement: string;
  width: number | null;
  height: number | null;
  aspectRatio: string;
  recommendedCrop: string;
  alt: string;
  relatedWork?: string;
  relatedDocument?: string;
  relatedVideo?: string;
  verification: MediaVerification;
  note?: string;
}

export interface WorkProject {
  id: string;
  slug: string;
  title: string;
  location: string;
  category: "RESIDENTIAL" | "COMMERCIAL";
  categoryLabel: string;
  coverAssetId: string;
  visualLabel: string;
  summary: string;
  statusNote: string;
}

export interface LayoutDocument {
  id: string;
  assetId: string;
  title: string;
  kindLabel: string;
  location: string;
  src: string;
  width: number;
  height: number;
  aspectRatio: string;
  note: string;
}

export interface DocumentaryPhoto {
  id: string;
  assetId: string;
  src: string;
  width: number;
  height: number;
  caption: string;
  alt: string;
}

export interface CompanyFilm {
  id: string;
  assetId: string;
  title: string;
  eyebrow: string;
  description: string;
  src: string;
  duration: string;
  posterAssetId: null;
  note: string;
}

export const mediaAssets: MediaAsset[] = [
  {
    id: "commercial-complex-chitlapakkam",
    originalFilename: "Commercial Complex @ Chitlapakkam.jpeg",
    src: construction + "Commercial%20Complex%20%40%20Chitlapakkam.jpeg",
    kind: "architectural-visualisation",
    subject: "Commercial complex architectural visualisation",
    placement: "Homepage hero, featured works, projects archive, work profile",
    width: 1344,
    height: 766,
    aspectRatio: "1344:766 (about 16:9)",
    recommendedCrop: "Centre-weighted 16:9 or 4:3; keep the entrance tower and street planting in frame",
    alt: "Company-supplied architectural visualisation of a two-storey commercial complex at Chitlapakkam with warm timber cladding and a street frontage",
    relatedWork: "commercial-complex-chitlapakkam",
    verification: "supplied",
  },
  {
    id: "gopal-house-east-tambaram",
    originalFilename: "Gopal House @ East Tambaram.png",
    src: construction + "Gopal%20House%20%40%20East%20Tambaram.png",
    kind: "architectural-visualisation",
    subject: "Gopal House residential architectural visualisation",
    placement: "Featured works, work profile, documentary strip",
    width: 1536,
    height: 1024,
    aspectRatio: "3:2",
    recommendedCrop: "Landscape 3:2 or 4:3; centre on the façade",
    alt: "Company-supplied architectural visualisation of Gopal House, a three-storey residence with a yellow and white façade and timber balcony screens",
    relatedWork: "gopal-house-east-tambaram",
    verification: "supplied",
  },
  {
    id: "madambakkam",
    originalFilename: "Madambakkam.png",
    src: construction + "Madambakkam.png",
    kind: "architectural-visualisation",
    subject: "Residential architectural visualisation at Madambakkam",
    placement: "Featured works, work profile",
    width: 1536,
    height: 1024,
    aspectRatio: "3:2",
    recommendedCrop: "Landscape 3:2; centre on the front elevation",
    alt: "Company-supplied architectural visualisation of a multi-storey residence at Madambakkam with timber-textured cladding and planted balconies",
    relatedWork: "madambakkam",
    verification: "supplied",
  },
  {
    id: "ramesh-house-chitlapakkam",
    originalFilename: "Ramesh House @ Chitlapakkam.png",
    src: construction + "Ramesh%20House%20%40%20Chitlapakkam.png",
    kind: "architectural-visualisation",
    subject: "Ramesh House residential architectural visualisation",
    placement: "Featured works, work profile",
    width: 1536,
    height: 1024,
    aspectRatio: "3:2",
    recommendedCrop: "Landscape 3:2; keep the corner elevation and gate",
    alt: "Company-supplied architectural visualisation of Ramesh House, a three-storey residence with a brick-toned panel and vertical timber fins",
    relatedWork: "ramesh-house-chitlapakkam",
    verification: "supplied",
  },
  {
    id: "sathish-house-chitlapakkam",
    originalFilename: "Sathish House @ Chitlapakkam.png",
    src: construction + "Sathish%20House%20%40%20Chitlapakkam.png",
    kind: "architectural-visualisation",
    subject: "Sathish House residential architectural visualisation",
    placement: "Featured works, work profile",
    width: 1536,
    height: 1024,
    aspectRatio: "3:2",
    recommendedCrop: "Landscape 3:2; centre on the blue corner elevation",
    alt: "Company-supplied architectural visualisation of Sathish House, a blue and white corner residence with curved balconies",
    relatedWork: "sathish-house-chitlapakkam",
    verification: "supplied",
  },
  {
    id: "varun-house-chitlapakkam",
    originalFilename: "Varun House @ Chitlapakkam.png",
    src: construction + "Varun%20House%20%40%20Chitlapakkam.png",
    kind: "architectural-visualisation",
    subject: "Varun House residential architectural visualisation",
    placement: "Featured works, work profile",
    width: 1536,
    height: 1024,
    aspectRatio: "3:2",
    recommendedCrop: "Landscape 3:2; keep the stone-clad volume and balconies",
    alt: "Company-supplied architectural visualisation of Varun House, a residence with stone cladding, timber accents and a covered balcony",
    relatedWork: "varun-house-chitlapakkam",
    verification: "supplied",
  },
  {
    id: "velmurugan-house-iyyappanthangal",
    originalFilename: "Velmurugan House @ Iyyappanthangal.png",
    src: construction + "Velmurugan%20House%20%40%20Iyyappanthangal.png",
    kind: "architectural-visualisation",
    subject: "Velmurugan House residential architectural visualisation",
    placement: "Featured works, work profile",
    width: 1536,
    height: 1024,
    aspectRatio: "3:2",
    recommendedCrop: "Landscape 3:2; keep the stacked balconies and entrance",
    alt: "Company-supplied architectural visualisation of Velmurugan House, a three-storey residence with stacked balconies and a striped gate",
    relatedWork: "velmurugan-house-iyyappanthangal",
    verification: "supplied",
  },
  {
    id: "launch-photo-1",
    originalFilename: "Site Launch Photo 1.jpeg",
    src: launch + "Site%20Launch%20Photo%201.jpeg",
    kind: "documentary-photograph",
    subject: "Visitors standing on a newly paved plot during a site launch",
    placement: "Homepage company-in-motion strip, projects archive, about page, founder journey context",
    width: 1280,
    height: 960,
    aspectRatio: "4:3",
    recommendedCrop: "Landscape 4:3 or 16:10; keep the group and plot markers",
    alt: "Documentary photograph of visitors standing on a newly paved plot beside a compound wall at a Viruksham Estates site launch",
    verification: "supplied",
    note: "Do not infer the event date, project name or attendees' roles from the photograph.",
  },
  {
    id: "launch-photo-2",
    originalFilename: "Site Launch Photo 2.jpeg",
    src: launch + "Site%20Launch%20Photo%202.jpeg",
    kind: "documentary-photograph",
    subject: "Seated gathering under a ceremonial canopy at a site launch",
    placement: "Homepage company-in-motion strip, about page, founder journey context",
    width: 1280,
    height: 960,
    aspectRatio: "4:3",
    recommendedCrop: "Landscape 4:3; keep the canopy and seated group",
    alt: "Documentary photograph of a seated gathering under a pink and yellow ceremonial canopy at a Viruksham Estates site launch",
    verification: "supplied",
    note: "Attendees are not identified. Confirm consent before wider public use.",
  },
  {
    id: "launch-photo-3",
    originalFilename: "Site Launch Photo 3.jpeg",
    src: launch + "Site%20Launch%20Photo%203.jpeg",
    kind: "documentary-photograph",
    subject: "Paved plot, plot markers and parked vehicles at a site launch",
    placement: "Projects archive, about page, layout section backdrop",
    width: 1280,
    height: 960,
    aspectRatio: "4:3",
    recommendedCrop: "Landscape 4:3 or 16:9; keep the plot markers in view",
    alt: "Documentary photograph of a paved plot with yellow markers and parked vehicles beside a compound wall at a Viruksham Estates site launch",
    verification: "supplied",
    note: "Do not infer the project name or plot specifications from the photograph.",
  },
  {
    id: "launch-photo-4",
    originalFilename: "Site Launch Photo 4.jpeg",
    src: launch + "Site%20Launch%20Photo%204.jpeg",
    kind: "documentary-photograph",
    subject: "Guests gathered under a canopy with a speaker at a site launch",
    placement: "Homepage company-in-motion strip, founder journey context, contact hero",
    width: 1280,
    height: 960,
    aspectRatio: "4:3",
    recommendedCrop: "Landscape 4:3 or 16:10; centre on the gathering",
    alt: "Documentary photograph of guests gathered under a ceremonial canopy listening to a speaker at a Viruksham Estates site launch",
    verification: "supplied",
    note: "The speaker is not identified in the supplied material.",
  },
  {
    id: "launch-photo-5",
    originalFilename: "Site Launch Photo 5.jpeg",
    src: launch + "Site%20Launch%20Photo%205.jpeg",
    kind: "documentary-photograph",
    subject: "Portrait-format view of guests at a site launch gathering",
    placement: "Projects archive documentary gallery",
    width: 960,
    height: 1280,
    aspectRatio: "3:4",
    recommendedCrop: "Portrait 3:4; crop above the foreground obstruction at the bottom edge",
    alt: "Portrait documentary photograph of guests seated under a canopy at a Viruksham Estates site launch",
    verification: "supplied",
    note: "The lower edge has a foreground obstruction; use a 3:4 crop anchored to the top.",
  },
  {
    id: "oonjal-vinayagar-nagar-brochure",
    originalFilename: "Oonjal Vinayagar nagar layout Broucher.jpeg",
    src: layouts + "Oonjal%20Vinayagar%20nagar%20layout%20Broucher.jpeg",
    kind: "layout-brochure",
    subject: "Oonjal Vinayagar Nagar layout brochure",
    placement: "Projects archive documents, document preview dialog",
    width: 1206,
    height: 1600,
    aspectRatio: "3:4",
    recommendedCrop: "Document preview: contain entire page on a neutral surface",
    alt: "Company-supplied Oonjal Vinayagar Nagar layout brochure cover with a house image and Tamil text",
    relatedDocument: "oonjal-vinayagar-nagar",
    verification: "supplied",
    note: "The supplied brochure contains promotional and pricing statements. They are not repeated as verified facts on this website.",
  },
  {
    id: "selva-vinayagar-nagar-brochure",
    originalFilename: "Selva Vinayagar nagar layout Broucher.jpeg",
    src: layouts + "Selva%20Vinayagar%20nagar%20layout%20Broucher.jpeg",
    kind: "layout-brochure",
    subject: "Selva Vinayagar Nagar layout brochure",
    placement: "Projects archive documents, document preview dialog",
    width: 706,
    height: 1128,
    aspectRatio: "706:1128",
    recommendedCrop: "Document preview: contain entire page on a neutral surface",
    alt: "Company-supplied Selva Vinayagar Nagar layout brochure with a house visual and Tamil text",
    relatedDocument: "selva-vinayagar-nagar-brochure",
    verification: "supplied",
    note: "The supplied brochure includes pricing, contact numbers and promotional offers. Confirm all terms with the company before relying on them.",
  },
  {
    id: "selvavinayagar-nagar-sketch",
    originalFilename: "Selvavinayagar nagar Sketch.jpeg",
    src: layouts + "Selvavinayagar%20nagar%20Sketch.jpeg",
    kind: "layout-sketch",
    subject: "Selva Vinayagar Nagar plot layout sketch",
    placement: "Projects archive documents, document preview dialog",
    width: 1491,
    height: 1055,
    aspectRatio: "1491:1055 (about 1.41:1)",
    recommendedCrop: "Landscape; show the full plan and plot table",
    alt: "Company-supplied plot layout plan for Selva Vinayagar Nagar showing numbered plots and a plot area table",
    relatedDocument: "selva-vinayagar-nagar-sketch",
    verification: "supplied",
    note: "A working layout drawing supplied for reference. Plot dimensions and availability must be confirmed with the company.",
  },
  {
    id: "viruksham-office-video",
    originalFilename: "Viruksham Office Video.mp4",
    src: officeVideo,
    kind: "video",
    subject: "Viruksham Estates office film",
    placement: "About page office feature, contact page, projects archive film section",
    width: null,
    height: null,
    aspectRatio: "landscape video (displayed in a 16:9 player frame)",
    recommendedCrop: "Native video player, object-contain, user-controlled playback",
    alt: "Viruksham Estates office film",
    relatedVideo: "office-film",
    verification: "supplied",
    note: "No verified poster still has been supplied. The first video frame loads with metadata.",
  },
  {
    id: "site-launch-video-1",
    originalFilename: "Site Launch Video 1.mp4",
    src: launchVideos + "Site%20Launch%20Video%201.mp4",
    kind: "video",
    subject: "Site launch documentary footage 1",
    placement: "Projects archive film section",
    width: null,
    height: null,
    aspectRatio: "landscape video (displayed in a 16:9 player frame)",
    recommendedCrop: "Native video player, object-contain, user-controlled playback",
    alt: "Site launch documentary footage 1 supplied by Viruksham Estates",
    relatedVideo: "site-launch-film-1",
    verification: "association-unconfirmed",
    note: "The specific project shown in this footage is not confirmed. It is presented only as company site-launch footage.",
  },
  {
    id: "site-launch-video-2",
    originalFilename: "Site Launch Video 2.mp4",
    src: launchVideos + "Site%20Launch%20Video%202.mp4",
    kind: "video",
    subject: "Site launch documentary footage 2",
    placement: "Projects archive film section",
    width: null,
    height: null,
    aspectRatio: "landscape video (displayed in a 16:9 player frame)",
    recommendedCrop: "Native video player, object-contain, user-controlled playback",
    alt: "Site launch documentary footage 2 supplied by Viruksham Estates",
    relatedVideo: "site-launch-film-2",
    verification: "association-unconfirmed",
    note: "The specific project shown in this footage is not confirmed. It is presented only as company site-launch footage.",
  },
];

export const workProjects: WorkProject[] = [
  {
    id: "commercial-complex-chitlapakkam",
    slug: "commercial-complex-chitlapakkam",
    title: "Commercial Complex",
    location: "Chitlapakkam",
    category: "COMMERCIAL",
    categoryLabel: "Commercial",
    coverAssetId: "commercial-complex-chitlapakkam",
    visualLabel: "Architectural visualisation",
    summary:
      "A company-supplied architectural visualisation of a commercial complex at Chitlapakkam, with a two-storey frontage, timber-toned cladding and a lit entrance tower.",
    statusNote:
      "The supplied material does not state completion status, specifications, approvals or availability for this work. Confirm the current position with the Viruksham Estates team.",
  },
  {
    id: "gopal-house-east-tambaram",
    slug: "gopal-house-east-tambaram",
    title: "Gopal House",
    location: "East Tambaram",
    category: "RESIDENTIAL",
    categoryLabel: "Residential",
    coverAssetId: "gopal-house-east-tambaram",
    visualLabel: "Architectural visualisation",
    summary:
      "A company-supplied architectural visualisation for Gopal House at East Tambaram, showing a stepped three-storey residence with timber screens and planted balconies.",
    statusNote:
      "The supplied material does not state completion status, specifications or availability for this work. Confirm the current position with the Viruksham Estates team.",
  },
  {
    id: "madambakkam",
    slug: "madambakkam",
    title: "Madambakkam Residence",
    location: "Madambakkam",
    category: "RESIDENTIAL",
    categoryLabel: "Residential",
    coverAssetId: "madambakkam",
    visualLabel: "Architectural visualisation",
    summary:
      "A company-supplied architectural visualisation of a residence at Madambakkam, with horizontal cladding, a planted terrace and balconies screened by planting.",
    statusNote:
      "The supplied asset is named only by its location. The supplied material does not state completion status, specifications or availability.",
  },
  {
    id: "ramesh-house-chitlapakkam",
    slug: "ramesh-house-chitlapakkam",
    title: "Ramesh House",
    location: "Chitlapakkam",
    category: "RESIDENTIAL",
    categoryLabel: "Residential",
    coverAssetId: "ramesh-house-chitlapakkam",
    visualLabel: "Architectural visualisation",
    summary:
      "A company-supplied architectural visualisation for Ramesh House at Chitlapakkam, featuring a brick-toned panel, vertical timber fins and a corner balcony.",
    statusNote:
      "The supplied material does not state completion status, specifications or availability for this work. Confirm the current position with the Viruksham Estates team.",
  },
  {
    id: "sathish-house-chitlapakkam",
    slug: "sathish-house-chitlapakkam",
    title: "Sathish House",
    location: "Chitlapakkam",
    category: "RESIDENTIAL",
    categoryLabel: "Residential",
    coverAssetId: "sathish-house-chitlapakkam",
    visualLabel: "Architectural visualisation",
    summary:
      "A company-supplied architectural visualisation for Sathish House at Chitlapakkam, with a blue and white corner elevation and curved balcony railings.",
    statusNote:
      "The supplied material does not state completion status, specifications or availability for this work. Confirm the current position with the Viruksham Estates team.",
  },
  {
    id: "varun-house-chitlapakkam",
    slug: "varun-house-chitlapakkam",
    title: "Varun House",
    location: "Chitlapakkam",
    category: "RESIDENTIAL",
    categoryLabel: "Residential",
    coverAssetId: "varun-house-chitlapakkam",
    visualLabel: "Architectural visualisation",
    summary:
      "A company-supplied architectural visualisation for Varun House at Chitlapakkam, combining stone cladding, timber accents and a wide covered balcony.",
    statusNote:
      "The supplied material does not state completion status, specifications or availability for this work. Confirm the current position with the Viruksham Estates team.",
  },
  {
    id: "velmurugan-house-iyyappanthangal",
    slug: "velmurugan-house-iyyappanthangal",
    title: "Velmurugan House",
    location: "Iyyappanthangal",
    category: "RESIDENTIAL",
    categoryLabel: "Residential",
    coverAssetId: "velmurugan-house-iyyappanthangal",
    visualLabel: "Architectural visualisation",
    summary:
      "A company-supplied architectural visualisation for Velmurugan House at Iyyappanthangal, with stacked balconies, vertical timber cladding and a striped gate.",
    statusNote:
      "The supplied material does not state completion status, specifications or availability for this work. Confirm the current position with the Viruksham Estates team.",
  },
];

export const layoutDocuments: LayoutDocument[] = [
  {
    id: "oonjal-vinayagar-nagar",
    assetId: "oonjal-vinayagar-nagar-brochure",
    title: "Oonjal Vinayagar Nagar",
    kindLabel: "Layout brochure",
    location: "Avalur Panchayat, Walajabad Taluk, Kancheepuram District",
    src: layouts + "Oonjal%20Vinayagar%20nagar%20layout%20Broucher.jpeg",
    width: 1206,
    height: 1600,
    aspectRatio: "3:4",
    note: "Location as printed on the supplied brochure. Pricing, approval and promotional statements printed on the brochure are not verified here.",
  },
  {
    id: "selva-vinayagar-nagar-brochure",
    assetId: "selva-vinayagar-nagar-brochure",
    title: "Selva Vinayagar Nagar",
    kindLabel: "Layout brochure",
    location: "Seeyamangalam Village, Walajabad",
    src: layouts + "Selva%20Vinayagar%20nagar%20layout%20Broucher.jpeg",
    width: 706,
    height: 1128,
    aspectRatio: "706:1128",
    note: "Location as printed on the supplied brochure. Pricing, contact numbers and offers printed on the brochure must be confirmed with the company.",
  },
  {
    id: "selvavinayagar-nagar-sketch",
    assetId: "selvavinayagar-nagar-sketch",
    title: "Selva Vinayagar Nagar plot plan",
    kindLabel: "Layout sketch",
    location: "Seeyamangalam Village, Walajabad",
    src: layouts + "Selvavinayagar%20nagar%20Sketch.jpeg",
    width: 1491,
    height: 1055,
    aspectRatio: "1491:1055",
    note: "A working layout drawing supplied for reference. Plot areas and availability shown on the plan must be confirmed with the company.",
  },
];

export const documentaryPhotos: DocumentaryPhoto[] = [
  {
    id: "launch-photo-1",
    assetId: "launch-photo-1",
    src: launch + "Site%20Launch%20Photo%201.jpeg",
    width: 1280,
    height: 960,
    caption: "Visitors on the paved plot",
    alt: "Documentary photograph of visitors standing on a newly paved plot beside a compound wall at a Viruksham Estates site launch",
  },
  {
    id: "launch-photo-2",
    assetId: "launch-photo-2",
    src: launch + "Site%20Launch%20Photo%202.jpeg",
    width: 1280,
    height: 960,
    caption: "Gathering under the canopy",
    alt: "Documentary photograph of a seated gathering under a pink and yellow ceremonial canopy at a Viruksham Estates site launch",
  },
  {
    id: "launch-photo-3",
    assetId: "launch-photo-3",
    src: launch + "Site%20Launch%20Photo%203.jpeg",
    width: 1280,
    height: 960,
    caption: "Plot markers and parked vehicles",
    alt: "Documentary photograph of a paved plot with yellow markers and parked vehicles beside a compound wall at a Viruksham Estates site launch",
  },
  {
    id: "launch-photo-4",
    assetId: "launch-photo-4",
    src: launch + "Site%20Launch%20Photo%204.jpeg",
    width: 1280,
    height: 960,
    caption: "Guests and speaker under the canopy",
    alt: "Documentary photograph of guests gathered under a ceremonial canopy listening to a speaker at a Viruksham Estates site launch",
  },
  {
    id: "launch-photo-5",
    assetId: "launch-photo-5",
    src: launch + "Site%20Launch%20Photo%205.jpeg",
    width: 960,
    height: 1280,
    caption: "A portrait view of the gathering",
    alt: "Portrait documentary photograph of guests seated under a canopy at a Viruksham Estates site launch",
  },
];

export const companyFilms: CompanyFilm[] = [
  {
    id: "office-film",
    assetId: "viruksham-office-video",
    title: "Inside the Viruksham office",
    eyebrow: "Office film",
    description:
      "A company-supplied film offering a look inside the Viruksham Estates office.",
    src: officeVideo,
    duration: "01:23",
    posterAssetId: null,
    note: "Playback is user-controlled. No verified poster still is supplied, so the first frame loads with metadata.",
  },
  {
    id: "site-launch-film-1",
    assetId: "site-launch-video-1",
    title: "Site launch film · 01",
    eyebrow: "Documentary footage",
    description:
      "Company-supplied footage from a site launch. The specific project shown is not confirmed in the supplied material.",
    src: launchVideos + "Site%20Launch%20Video%201.mp4",
    duration: "00:26",
    posterAssetId: null,
    note: "Project association is unconfirmed. Presented as company site-launch footage only.",
  },
  {
    id: "site-launch-film-2",
    assetId: "site-launch-video-2",
    title: "Site launch film · 02",
    eyebrow: "Documentary footage",
    description:
      "Company-supplied footage from a site launch. The specific project shown is not confirmed in the supplied material.",
    src: launchVideos + "Site%20Launch%20Video%202.mp4",
    duration: "00:37",
    posterAssetId: null,
    note: "Project association is unconfirmed. Presented as company site-launch footage only.",
  },
];

export function getAsset(id: string): MediaAsset {
  const asset = mediaAssets.find((item) => item.id === id);
  if (!asset) throw new Error(`Unknown media asset: ${id}`);
  return asset;
}

export function getWorkProject(slug: string): WorkProject | undefined {
  return workProjects.find((item) => item.slug === slug);
}

export function getWorkCover(work: WorkProject): MediaAsset {
  return getAsset(work.coverAssetId);
}

export function getWorkSlugs(): string[] {
  return workProjects.map((work) => work.slug);
}

/** Associations intentionally left unset because the supplied material does not confirm them. */
export const unconfirmedAssociations = [
  "Site Launch Video 1 and Site Launch Video 2 are not linked to any specific project, because the supplied material does not confirm which project they show.",
  "Site Launch Photos 1-5 are not linked to any named project, event date or attendee identity.",
  "No video poster stills are linked, because no verified stills were supplied for the films.",
];
