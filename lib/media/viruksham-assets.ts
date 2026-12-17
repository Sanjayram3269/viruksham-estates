const root = "/viruksham-asset/";
const construction = root + "Construction%20Site%20Photos/";
const launch = root + "Site%20Launch%20Photos/";
const layouts = root + "Layout%20Sketch%20%26%20Broucher/";
const launchVideos = root + "Site%20Launch%20Videos/";

export const virukshamMedia = {
  hero: { src: construction + "Commercial%20Complex%20%40%20Chitlapakkam.jpeg", alt: "Company-supplied commercial complex site photograph", kind: "project-photograph" },
  construction: [
    { src: construction + "Commercial%20Complex%20%40%20Chitlapakkam.jpeg", title: "Commercial Complex", location: "Chitlapakkam" },
    { src: construction + "Gopal%20House%20%40%20East%20Tambaram.png", title: "Gopal House", location: "East Tambaram" },
    { src: construction + "Madambakkam.png", title: "Madambakkam", location: "Madambakkam" },
    { src: construction + "Ramesh%20House%20%40%20Chitlapakkam.png", title: "Ramesh House", location: "Chitlapakkam" },
    { src: construction + "Sathish%20House%20%40%20Chitlapakkam.png", title: "Sathish House", location: "Chitlapakkam" },
    { src: construction + "Varun%20House%20%40%20Chitlapakkam.png", title: "Varun House", location: "Chitlapakkam" },
    { src: construction + "Velmurugan%20House%20%40%20Iyyappanthangal.png", title: "Velmurugan House", location: "Iyyappanthangal" },
  ],
  siteLaunch: [1, 2, 3, 4, 5].map((n) => launch + `Site%20Launch%20Photo%20${n}.jpeg`),
  layoutsAndBrochures: [
    layouts + "Oonjal%20Vinayagar%20nagar%20layout%20Broucher.jpeg",
    layouts + "Selva%20Vinayagar%20nagar%20layout%20Broucher.jpeg",
    layouts + "Selvavinayagar%20nagar%20Sketch.jpeg",
  ],
  videos: {
    office: root + "Office%20Video/Viruksham%20Office%20Video.mp4",
    siteLaunch: [1, 2].map((n) => launchVideos + `Site%20Launch%20Video%20${n}.mp4`),
  },
} as const;