// Compatibility facade over the central manifest in ./manifest.
import {
  companyFilms,
  documentaryPhotos,
  getAsset,
  layoutDocuments,
  mediaAssets,
  workProjects,
} from "./manifest";

export const virukshamMedia = {
  hero: {
    src: getAsset("commercial-complex-chitlapakkam").src,
    alt: getAsset("commercial-complex-chitlapakkam").alt,
    kind: getAsset("commercial-complex-chitlapakkam").kind,
  },
  construction: workProjects.map((work) => ({
    src: getAsset(work.coverAssetId).src,
    title: work.title,
    location: work.location,
  })),
  siteLaunch: documentaryPhotos.map((photo) => photo.src),
  layoutsAndBrochures: layoutDocuments.map((doc) => doc.src),
  videos: {
    office: getAsset("viruksham-office-video").src,
    siteLaunch: companyFilms
      .filter((film) => film.id.startsWith("site-launch"))
      .map((film) => film.src),
  },
  assets: mediaAssets,
} as const;
