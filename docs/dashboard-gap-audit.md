# AthloLink dashboard gap audit

This audit compares the supplied master brief with the current app and the inspected PostgreSQL schema. “In place” means implemented in the current code, not yet confirmed with an authenticated user for every role.

## What is implemented

- Shared role-aware dashboard shell with responsive sidebar, mobile drawer, top bar, profile controls, notifications, and refresh.
- Athlete profile editing for fields present in `athlete_profiles`; real measurements are labeled by recorded provenance.
- Athlete opportunities and applications backed by `opportunities` and `opportunity_submissions`.
- Scout athlete search with real profile/combine filters, shortlist pipeline actions, inquiries, opportunity management, and application review.
- Academy roster management through existing `primary_org_id` and `organization_members` relationships; academy inquiries, coaches, opportunities, and account sections.
- Admin user controls, verification queue access, opportunities, and existing finance/integrity/audit tools.
- Global search now queries active opportunities, organizations, and (for staff roles) athlete profiles. It no longer returns hardcoded sample opportunities.
- Athletes can search actual listed academies/clubs and scouting agencies; academies can search discoverable athletes and listed scouting agencies.
- Existing account image upload is backed by the configured S3-compatible storage utility. The brief says Cloudinary, but this project is configured for S3-compatible storage; no second media service has been added.

## Page-by-page gaps

| Role / page | Current state | Remaining work |
| --- | --- | --- |
| Athlete — Overview | Real profile, metrics and application records are displayed; profile-view counts now use daily unique visitor events. | No numeric athlete trust score exists; the UI must not imply one. |
| Athlete — My Profile | Core identity/basketball fields and avatar are editable. The My Profile section now includes an identity summary, physical measurements, and a direct Edit profile action. | Skills, school/contact preferences, profile biography sections, current team history, and document management are not all exposed. |
| Athlete — Performance Metrics | Current combine metrics and season stats are shown. | Historical development charts are missing; show them only when dated history exists. Current schema has test rows, but the UI does not yet plot each drill over time. |
| Athlete — ProClips | Athletes can upload, play, rename, and delete highlight videos backed by `athlete_intro_videos` and configured object storage. | Upload size and format depend on the configured object storage limits and CORS settings. |
| Athlete — Verification | Athletes upload identity documents for platform-admin manual review; coaches manually review measurement evidence and season-stat endorsements. | No OCR, biometric, liveness, or CV verification provider is configured. Upload is not automatic verification; L3/L4 are unavailable. |
| Athlete — Discover Scouts / Academies | Newly added database-backed organization directories. | They list organization records; there are no individual scout profiles or direct contact pages. |
| Athlete — Opportunities / Applications | Database-backed listing and apply/review workflow. | Full authenticated acceptance testing remains. |
| Athlete — Messages | Athlete inbox, contact search, conversation creation, replies, and unread counts are implemented with participant ownership checks. | Conversation notifications are not yet added to the global notification center. |
| Scout — Overview | Pipeline counts and real discoverable athletes are present. | A dedicated overview page with recent activity and incoming-application totals needs completion. |
| Scout — Discover Athletes | Advanced server-side filters, pagination, profile completion, and comparison are present. | Gender, evidence, and trust-score filters cannot be queried because those fields/relationships are absent. Scout profile inspection is incomplete. |
| Scout — Watchlist / Pipeline | `scout_shortlists` backs saved prospects, notes and stages. | “Committed” is not a valid pipeline enum value; the schema uses `placed`. Stage history is not a dedicated recruitment-history table. |
| Scout — Opportunities / Applications | Creation, editing, close/reopen, and application review exist. | Authenticated acceptance testing remains. |
| Scout — Messages / Settings / Profile | Dashboard messaging and account settings are available. | A full scout-profile model is not present. |
| Academy — Overview | Summary data is present in the academy workspace. | It needs a dedicated overview with sourced activity and upcoming opportunity rollups. |
| Academy — Roster | Add existing athletes, remove members, view passports, and see roster stats are supported through existing organization links. | Add/edit flow is email-based; the brief’s in-app athlete discovery and roster-add journey is still missing. Age is intentionally not exposed from exact DOB. |
| Academy — Development | Coaches can manage sessions/readiness/goals; academy view is limited. | Academy-level longitudinal charts need real historical records and a dedicated view. |
| Academy — Verification | KYC review, endorsements, and organization-scoped metric evidence review are available. | Measurement verification remains separate from identity KYC. |
| Academy — Discover Scouts / Athletes / Messages | Database-backed directories and dashboard messaging are available. | Individual scout profile pages are missing. |
| Admin — Overview / Users / Verification / Opportunities | Existing database-backed sections and API operations are present; platform admins can review metric evidence. | Need full role-by-role route authorization review and acceptance testing. |
| Admin — Reports / Analytics / Moderation / Settings | Some analytics, audit, fraud/integrity and system settings tools exist. | No complete trend/geography/report suite is wired to dashboard navigation; moderation workflows need defined source records and actions. |
| Global Search | Now searches live athletes (staff only), organizations, and active opportunities. | Search result destinations for organizations are broad directory pages; individual organization detail routes do not exist. |
| Shared experience | Responsive dashboard shell and global notification center exist. | Some reusable design-system pieces (standard table, empty/error states, pagination, confirmation dialog, page-specific headers) remain duplicated or incomplete. Mobile and keyboard/accessibility review remains. |

## Schema blockers and migration

Verification is not automatic except for account/profile creation (L0). L1 is granted after a platform admin manually reviews a passport or national ID. L2 requires a coach to manually review saved season statistics and record a note. Document upload and video upload alone do not grant a verified tier. OCR, biometric checks, and CV combine analysis are not configured.

The existing schema supports users, organization membership/rosters, athlete profiles, combine tests, intro videos, KYC documents, opportunities, submissions, scout shortlists/inquiries, notifications and audit logs. The additive migration `migrations/002_athlete_dashboard_workflows.sql` adds conversation/message tables, athlete metric-proof requests, and profile-view events. Numeric athlete trust scores, gender, and individual scout profiles remain absent and are not shown as implemented.

The single additive migration is applied by `npm run migrate` after the base schema. Existing draft proposals in `docs/proposed-dashboard-messaging-migration.sql` and `docs/proposed-metric-verification-migration.sql` are superseded by that migration.

## Remaining delivery and QA

1. Complete the remaining existing-schema pages: scout and academy overviews, academy discovery and development, admin reports/trends, and global-search destinations.
2. Apply the additive migration to the target database before deploying this application version.
3. Run authenticated acceptance checks for every role, API ownership/authorization checks, storage upload flows, empty/error states, mobile layouts, links, and existing authentication. Build success alone does not prove these paths work.

## Use case diagram

See [use-case-diagram.md](use-case-diagram.md) for the role-level AthloLink use case diagram and athlete-specific audit.
