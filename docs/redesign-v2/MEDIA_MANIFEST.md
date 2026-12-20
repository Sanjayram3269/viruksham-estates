# Viruksham Estates — Media Manifest (v2)

Machine-readable version: [`media-manifest.json`](./media-manifest.json) (generated from `lib/media/manifest.ts`).
Source root: `public/viruksham-asset/` (company-supplied files, unmodified).

## Summary

| Group | Count | Pages |
| --- | --- | --- |
| Architectural visualisations | 7 | Home, Projects, Project profiles |
| Documentary photographs (site launch) | 5 | Home, Projects, About, Founder's Journey, Journal, Contact |
| Layout documents (brochures, sketch) | 3 | Projects archive, document preview dialog |
| Films | 3 | Projects archive, About, Contact |

Total: 18 assets. Full alt text, aspect ratio, recommended crop, placement and verification notes are in the JSON manifest and in `lib/media/manifest.ts`.

## Project assignments

| Slug | Project | Location | Category | Cover asset | On-page label |
| --- | --- | --- | --- | --- | --- |
| `commercial-complex-chitlapakkam` | Commercial Complex | Chitlapakkam | Commercial | Commercial Complex @ Chitlapakkam.jpeg | Architectural visualisation |
| `gopal-house-east-tambaram` | Gopal House | East Tambaram | Residential | Gopal House @ East Tambaram.png | Architectural visualisation |
| `madambakkam` | Madambakkam Residence | Madambakkam | Residential | Madambakkam.png | Architectural visualisation |
| `ramesh-house-chitlapakkam` | Ramesh House | Chitlapakkam | Residential | Ramesh House @ Chitlapakkam.png | Architectural visualisation |
| `sathish-house-chitlapakkam` | Sathish House | Chitlapakkam | Residential | Sathish House @ Chitlapakkam.png | Architectural visualisation |
| `varun-house-chitlapakkam` | Varun House | Chitlapakkam | Residential | Varun House @ Chitlapakkam.png | Architectural visualisation |
| `velmurugan-house-iyyappanthangal` | Velmurugan House | Iyyappanthangal | Residential | Velmurugan House @ Iyyappanthangal.png | Architectural visualisation |

Titles and locations come from the supplied filenames. Category comes from the folder name (`Construction Site Photos` → architectural visualisation of built work). No project dates, prices, sizes or statuses are invented.

## Document assignments

| Document | Location (from brochure/sketch) | Asset |
| --- | --- | --- |
| Oonjal Vinayagar Nagar (brochure) | Avalur Panchayat, Walajabad Taluk, Kancheepuram District | `oonjal-vinayagar-nagar-brochure` |
| Selva Vinayagar Nagar (brochure) | Seeyamangalam Village, Walajabad | `selva-vinayagar-nagar-brochure` |
| Selva Vinayagar Nagar plot plan (sketch) | Seeyamangalam Village, Walajabad | `selvavinayagar-nagar-sketch` |

Each document opens in a native `<dialog>` preview with a verification note and a link to the original file. The brochures contain promotional and pricing statements that are not published as site facts.

## Film assignments

| Film | Asset | Duration | Project link |
| --- | --- | --- | --- |
| Inside the Viruksham office | Viruksham Office Video.mp4 | 01:23 | None (office context only) |
| Site launch film · 01 | Site Launch Video 1.mp4 | 00:26 | Unconfirmed — not linked |
| Site launch film · 02 | Site Launch Video 2.mp4 | 00:37 | Unconfirmed — not linked |

All players are user-controlled: no autoplay, no sound on load, `preload="metadata"`. No poster stills were supplied, so none are shown.

## Documentary photographs

| Photo | Caption used | File |
| --- | --- | --- |
| `launch-photo-1` | Visitors on the paved plot | Site Launch Photo 1.jpeg |
| `launch-photo-2` | Gathering under the canopy | Site Launch Photo 2.jpeg |
| `launch-photo-3` | Plot markers and parked vehicles | Site Launch Photo 3.jpeg |
| `launch-photo-4` | Guests and speaker under the canopy | Site Launch Photo 4.jpeg |
| `launch-photo-5` | A portrait view of the gathering | Site Launch Photo 5.jpeg |

Photo 5 is portrait (3:4) and has a foreground obstruction at the bottom edge; use a top-anchored crop.

## Unconfirmed associations (not used on the site)

- Site Launch Video 1 and 2 are not linked to any named project.
- Site Launch Photos 1–5 are not linked to any named project, event date or attendee identity. Photo 2 shows identifiable attendees; confirm consent before wider public use.
- No video poster stills are linked.
- `public/images/viruksham/*` holds duplicate copies of launch photos and is not referenced by the site.
