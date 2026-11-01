# Current milestone position — 2 November 2026

Engineering and frontend/operations increments are committed. The build/security blocker is resolved; real 3D, CRM/notification SQL, operational screens, journal/SEO and measured performance improvements are implemented. See [EXECUTION_LOG.md](EXECUTION_LOG.md) and [current acceptance](execution/ACCEPTANCE_UPDATE.md).

Next dependencies are the owner-confirmed missing isolated Supabase test project, approved inventory/editorial/business information, migration and hosted scheduler verification, production domain and rollout approval. Continue authenticated QA and production rollout from [OPERATIONS_RUNBOOK.md](OPERATIONS_RUNBOOK.md) when access exists. Advanced motion and journal discovery polish remain PARTIAL; none is implied complete by a commit.

The original planning estimates remain below as historical context, not a new proposal or a completion promise.

---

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
