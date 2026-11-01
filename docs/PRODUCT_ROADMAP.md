# Acceptance exit roadmap

See [final report](FINAL_ACCEPTANCE_REPORT.md) and [complete checklist](IMPLEMENTATION_CHECKLIST.md). Existing public/CMS work should be extended incrementally.

| Phase | Priority | Main work / dependency | Planning estimate |
|---|---|---|---|
| A audit | P0 | Report/checklist delivered; authenticated verification awaits test access | 1–2 additional days for live verification |
| B design system | P0 | CTA contrast, palette hierarchy, reusable motion and accessibility | 2–4 engineer/designer days |
| C public website | P0 | Accurate DB catalogue, enquiry selection/spam controls, journal and content | 5–10 days plus content approvals |
| D motion / 3D | P0 | Illustrative scene, controls/fallbacks, responsive performance | 4–8 days |
| E admin / CRM | P1 | Advanced project actions, notes/assignment/followups, settings/analytics | 7–12 days |
| F notifications | P1 | Durable events/outbox/worker, retries/preferences and provider delivery | 5–8 days plus provider setup |
| G backend | P1 | Live RLS, transactional audits, data integrity and isolated tests | 3–5 days |
| H performance / SEO | P1 | SEO routes, optimized assets, measured Lighthouse and keyboard audit | 2–4 days |
| I release | P0 | Authenticated evidence, regression and deployment smoke checks | 3–5 days |

Estimates are provisional engineering effort, not promised calendar dates; work overlaps and business approvals/test access affect elapsed time. No feature is complete solely because its UI exists.
