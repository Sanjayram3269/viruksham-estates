import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { MediaGallery } from "@/components/media/media-gallery";
import { documentaryPhotos } from "@/lib/media/manifest";

/**
 * Company documentary band for the About page.
 * Uses only supplied site-launch photographs (no founder portrait or project claim).
 */
export function AboutGallery() {
  const photos = documentaryPhotos.slice(0, 4).map((photo) => ({
    id: photo.id,
    src: photo.src,
    width: photo.width,
    height: photo.height,
    title: photo.caption,
    meta: "Documentary photograph",
    alt: photo.alt,
    note: "Company-supplied site-launch photograph. The event date, project name and attendees are not stated in the supplied material.",
  }));

  return (
    <Section className="border-t border-[var(--line)] bg-[var(--sand)] py-20 sm:py-24">
      <Container>
        <div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="editorial-kicker text-[var(--bronze)]">From the ground</p>
            <h2 className="display-serif type-title mt-5 text-[var(--charcoal)]">
              Moments from <em className="text-[var(--bronze)]">company life.</em>
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-7 text-[var(--muted-stone)]">
            Supplied site-launch photographs, shown as company documentary context.
            Dates, project names and attendee identities are not stated in the
            supplied material.
          </p>
        </div>
        <MediaGallery items={photos} variant="photos" />
      </Container>
    </Section>
  );
}
