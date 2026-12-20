import { BadgeCheck, Building2, FileImage, Landmark, MapPin, UserRound } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { founder, layoutLocations, officeAddress, workLocations } from "@/lib/company";
import { layoutDocuments, workProjects } from "@/lib/media/manifest";

export function Credibility() {
  const residential = workProjects.filter((work) => work.category === "RESIDENTIAL").length;
  const commercial = workProjects.length - residential;

  const records = [
    {
      icon: Building2,
      label: "Company work on file",
      title: `${workProjects.length} named works`,
      detail: `${residential} residence visualisations and ${commercial} commercial complex visualisation, filed under the names and locations supplied with the assets.`,
    },
    {
      icon: MapPin,
      label: "Work locations in the archive",
      title: workLocations.join(", "),
      detail: "Locations read directly from the supplied asset filenames for the named works.",
    },
    {
      icon: FileImage,
      label: "Layouts on file",
      title: "Oonjal Vinayagar Nagar & Selva Vinayagar Nagar",
      detail: `${layoutDocuments.length} supplied documents — two brochures and a plot plan — referencing ${layoutLocations[0]} and ${layoutLocations[1]} as printed.`,
    },
    {
      icon: UserRound,
      label: "Founder",
      title: founder.name,
      detail: `${founder.role}. A professional roadmap from 1994 to 2022 is published with source notes on the founder’s journey page.`,
    },
    {
      icon: Landmark,
      label: "Office",
      title: "Chitlapakkam, Tambaram",
      detail: officeAddress,
    },
  ];

  return (
    <Section className="border-y border-[var(--line)] bg-[var(--sand)]">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr] lg:gap-20">
          <div className="self-start">
            <p className="editorial-kicker text-[var(--bronze)]">On record</p>
            <h2 className="display-serif type-title mt-6 text-[var(--charcoal)]">
              What the record <em className="text-[var(--bronze)]">shows.</em>
            </h2>
            <p className="type-lead mt-6 max-w-md text-[var(--muted-stone)]">
              Everything below comes directly from company-supplied material. No
              performance statistics, awards, prices or testimonials are published
              without approved evidence.
            </p>
            <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-[var(--bronze)]/35 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--bronze)]">
              <BadgeCheck size={14} /> Verified from supplied material
            </p>
          </div>

          <ul className="border-t border-[#c9bfae]">
            {records.map((record) => {
              const Icon = record.icon;
              return (
                <li
                  key={record.label}
                  className="grid gap-2 border-b border-[#c9bfae] py-6 sm:grid-cols-[170px_1fr] sm:gap-8"
                >
                  <div className="flex items-center gap-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--muted-stone)]">
                    <Icon size={16} className="text-[var(--bronze)]" />
                    {record.label}
                  </div>
                  <div>
                    <p className="display-serif text-2xl leading-snug text-[var(--charcoal)]">
                      {record.title}
                    </p>
                    <p className="mt-1.5 text-[13px] leading-6 text-[var(--muted-stone)]">
                      {record.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </Container>
    </Section>
  );
}
