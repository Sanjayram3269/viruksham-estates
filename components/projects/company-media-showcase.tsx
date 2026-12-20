import Image from "next/image";
import type { ReactNode } from "react";
import { ArrowUpRight, Camera, Clapperboard, FileImage, Play, Sparkles } from "lucide-react";
import { Container } from "@/components/ui/container";

const root = "/viruksham-asset/";
const construction = root + "Construction%20Site%20Photos/";
const launch = root + "Site%20Launch%20Photos/";
const layouts = root + "Layout%20Sketch%20%26%20Broucher/";
const videos = root + "Site%20Launch%20Videos/";
const officeVideo = root + "Office%20Video/Viruksham%20Office%20Video.mp4";

const projects = [
  { title: "Commercial Complex", place: "Chitlapakkam", src: construction + "Commercial%20Complex%20%40%20Chitlapakkam.jpeg", alt: "Viruksham Estates commercial complex site photograph", type: "Commercial" },
  { title: "Gopal House", place: "East Tambaram", src: construction + "Gopal%20House%20%40%20East%20Tambaram.png", alt: "Gopal House construction photograph in East Tambaram", type: "Residential" },
  { title: "Madambakkam", place: "Madambakkam", src: construction + "Madambakkam.png", alt: "Viruksham Estates project photograph in Madambakkam", type: "Residential" },
  { title: "Ramesh House", place: "Chitlapakkam", src: construction + "Ramesh%20House%20%40%20Chitlapakkam.png", alt: "Ramesh House construction photograph in Chitlapakkam", type: "Residential" },
  { title: "Sathish House", place: "Chitlapakkam", src: construction + "Sathish%20House%20%40%20Chitlapakkam.png", alt: "Sathish House construction photograph in Chitlapakkam", type: "Residential" },
  { title: "Varun House", place: "Chitlapakkam", src: construction + "Varun%20House%20%40%20Chitlapakkam.png", alt: "Varun House construction photograph in Chitlapakkam", type: "Residential" },
  { title: "Velmurugan House", place: "Iyyappanthangal", src: construction + "Velmurugan%20House%20%40%20Iyyappanthangal.png", alt: "Velmurugan House construction photograph in Iyyappanthangal", type: "Residential" },
];

const brochures = [
  { title: "Oonjal Vinayagar Nagar", kind: "Layout brochure", src: layouts + "Oonjal%20Vinayagar%20nagar%20layout%20Broucher.jpeg" },
  { title: "Selva Vinayagar Nagar", kind: "Layout brochure", src: layouts + "Selva%20Vinayagar%20nagar%20layout%20Broucher.jpeg" },
  { title: "Selvavinayagar Nagar", kind: "Layout sketch", src: layouts + "Selvavinayagar%20nagar%20Sketch.jpeg" },
];

const launchPhotos = [1,2,3,4,5].map((n) => ({
  src: launch + `Site%20Launch%20Photo%20${n}.jpeg`,
  alt: `Viruksham Estates site launch documentary photograph ${n}`,
}));

function SectionIntro({ eyebrow, title, copy, number }: { eyebrow: string; title: ReactNode; copy: string }) {
  return (
    <div className="mb-10 flex flex-col justify-between gap-6 md:mb-14 md:flex-row md:items-end">
      <div className="max-w-3xl">
        <div className="mb-5 flex items-center gap-3"><span className="h-px w-10 bg-[#a8cf24]" /><span className="editorial-kicker text-white/55">{eyebrow}</span></div>
        <h2 className="display-serif text-4xl leading-[1.02] text-[#f4f1ea] sm:text-5xl lg:text-6xl">{title}</h2>
      </div>
      <p className="max-w-sm text-sm leading-7 text-white/55">{copy}</p>
    </div>
  );
}

export function CompanyMediaShowcase() {
  return (
    <div className="overflow-hidden bg-[#202820] text-[#f4f1ea]">
      <section className="relative py-20 sm:py-28 lg:py-32">
        <div className="pointer-events-none absolute inset-0 architecture-grid opacity-[.07]" />
        <Container className="relative">
          <div className="mb-12 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div><p className="editorial-kicker text-[#b7d96a]">The work, in its own setting</p><h2 className="display-serif mt-5 max-w-3xl text-5xl leading-[.98] sm:text-6xl lg:text-7xl">Made real. <span className="italic text-[#b7d96a]">Seen here.</span></h2></div>
            <p className="max-w-sm text-sm leading-7 text-white/55">A closer look at selected construction photographs and places connected with the Viruksham story.</p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-12">
            {projects.map((item, index) => (
              <a key={item.title} href={item.src} target="_blank" rel="noreferrer" aria-label={`Open photograph: ${item.title}`} className={`media-card group relative block overflow-hidden rounded-[1.35rem] border border-white/10 bg-white/[.04] ${index === 0 ? "sm:col-span-2 xl:col-span-7" : index === 1 || index === 2 ? "xl:col-span-5" : "xl:col-span-4"}`}>
                <div className={`relative overflow-hidden ${index === 0 ? "aspect-[16/9]" : "aspect-[5/4]"}`}>
                  <Image src={item.src} alt={item.alt} fill sizes={index === 0 ? "(max-width: 768px) 100vw, 60vw" : "(max-width: 768px) 100vw, 33vw"} className="media-image object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#101610]/85 via-[#101610]/5 to-transparent opacity-90 transition-opacity duration-500 group-hover:opacity-100" />
                  <span className="absolute left-5 top-5 rounded-full border border-white/20 bg-black/20 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[.18em] text-white/85 backdrop-blur-xl">{item.type}</span>
                  <span className="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur-xl transition duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:bg-white/20"><ArrowUpRight size={17} /></span>
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                    <p className="text-[10px] uppercase tracking-[.18em] text-white/60">{item.place}</p>
                    <h3 className="display-serif mt-1 text-2xl text-white sm:text-3xl">{item.title}</h3>
                  </div>
                </div>
              </a>
            ))}
          </div>
          <p className="mt-5 text-[11px] leading-6 text-white/40">Photographs are presented as supplied. Project-specific availability, completion status and specifications should be confirmed with the Viruksham team.</p>
        </Container>
      </section>

      <section className="border-y border-white/10 bg-[#f4f1ea] py-20 text-[#242822] sm:py-28">
        <Container>
          <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div><p className="editorial-kicker text-[#477044]">Plans & reference material</p><h2 className="display-serif mt-5 text-4xl leading-[1.03] sm:text-5xl lg:text-6xl">The detail behind <span className="italic text-[#477044]">the place.</span></h2></div>
            <p className="max-w-sm text-sm leading-7 text-[#77776d]">Browse the supplied layout brochures and sketch. Open any item to inspect the original image at full size.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {brochures.map((item, index) => (
              <a key={item.title} href={item.src} target="_blank" rel="noreferrer" className="group overflow-hidden rounded-[1.25rem] border border-[#ded8cd] bg-white shadow-[0_12px_35px_rgba(35,40,32,.06)] transition duration-500 hover:-translate-y-1 hover:shadow-[0_22px_55px_rgba(35,40,32,.12)]">
                <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-[#e9e5dc] p-4 sm:p-6">
                  <Image src={item.src} alt={`${item.title} ${item.kind}`} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-contain p-3 transition duration-700 group-hover:scale-[1.035]" />
                  <span className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-white/60 bg-white/75 text-[#344332] shadow-sm backdrop-blur-xl"><FileImage size={16}/></span>
                </div>
                <div className="flex items-center justify-between gap-3 p-5">
                  <div><p className="text-[9px] font-bold uppercase tracking-[.17em] text-[#71816b]">{item.kind}</p><h3 className="display-serif mt-1 text-xl text-[#283329]">{item.title}</h3></div>
                  <ArrowUpRight size={18} className="shrink-0 text-[#477044] transition group-hover:-translate-y-1 group-hover:translate-x-1"/>
                </div>
              </a>
            ))}
          </div>
          <p className="mt-5 text-[11px] leading-6 text-[#77776d]">Brochures and sketches are provided for reference. Verify current approvals, terms, pricing and availability with the company before relying on them.</p>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container>
          <SectionIntro eyebrow="Moments on the ground" title={<>A story shaped <span className="italic text-[#b7d96a]">together.</span></>} copy="A documentary glimpse of site-launch moments and the people who have been part of them." />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-6 sm:gap-4">
            {launchPhotos.map((photo, index) => (
              <a key={photo.src} href={photo.src} target="_blank" rel="noreferrer" aria-label={`Open site launch photograph ${index+1}`} className={`media-card group relative block overflow-hidden rounded-2xl border border-white/10 ${index === 0 ? "col-span-2 aspect-[16/10] sm:col-span-3 sm:row-span-2 sm:aspect-auto" : "aspect-[4/5] sm:col-span-1"}`}>
                <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 640px) 50vw, 25vw" className="media-image object-cover"/>
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent opacity-60 transition group-hover:opacity-100"/>
                <span className="absolute bottom-3 left-3 rounded-full border border-white/25 bg-black/20 px-3 py-1 text-[9px] uppercase tracking-[.14em] text-white backdrop-blur-lg">Launch moment 0{index+1}</span>
              </a>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-t border-white/10 bg-[#19221b] py-20 sm:py-28">
        <Container>
          <div className="mb-10 max-w-3xl">
            <p className="editorial-kicker text-[#b7d96a]">Moving pictures</p>
            <h2 className="display-serif mt-5 text-4xl leading-[1.03] text-[#f4f1ea] sm:text-5xl lg:text-6xl">A little more <span className="italic text-[#b7d96a]">in motion.</span></h2>
            <p className="mt-5 max-w-xl text-sm leading-7 text-white/55">Watch the office introduction and selected site-launch footage. Playback is user-controlled.</p>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <article className="overflow-hidden rounded-[1.35rem] border border-white/10 bg-white/[.045] p-3 shadow-[0_20px_60px_rgba(0,0,0,.2)]">
              <div className="overflow-hidden rounded-xl bg-black">
                <video className="aspect-video w-full object-cover" controls playsInline preload="metadata" poster={launchPhotos[0].src}>
                  <source src={officeVideo} type="video/mp4"/>
                  Your browser does not support the video element.
                </video>
              </div>
              <div className="flex items-center justify-between gap-4 px-2 pb-2 pt-5"><div><p className="text-[9px] uppercase tracking-[.18em] text-[#b7d96a]">Company introduction</p><h3 className="display-serif mt-1 text-2xl">Inside Viruksham</h3></div><Clapperboard className="text-white/45" size={22}/></div>
            </article>
            {[1,2].map((n) => (
              <article key={n} className="overflow-hidden rounded-[1.35rem] border border-white/10 bg-white/[.045] p-3 shadow-[0_20px_60px_rgba(0,0,0,.2)]">
                <div className="overflow-hidden rounded-xl bg-black">
                  <video className="aspect-video w-full object-cover" controls playsInline preload="metadata" poster={launchPhotos[n].src}>
                    <source src={videos + `Site%20Launch%20Video%20${n}.mp4`} type="video/mp4"/>
                    Your browser does not support the video element.
                  </video>
                </div>
                <div className="flex items-center justify-between gap-4 px-2 pb-2 pt-5"><div><p className="text-[9px] uppercase tracking-[.18em] text-[#b7d96a]">Documentary footage</p><h3 className="display-serif mt-1 text-2xl">Site launch · 0{n}</h3></div><Play className="text-white/45" size={22}/></div>
              </article>
            ))}
          </div>
        </Container>
      </section>
    </div>
  );
}
