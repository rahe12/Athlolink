# AthloLink use case diagram

This diagram summarizes the user journeys implemented in the current application.

```plantuml
@startuml
left to right direction
skinparam packageStyle rectangle

actor Athlete
actor Scout
actor Coach
actor "Academy administrator" as Academy
actor "Platform administrator" as Admin

rectangle AthloLink {
  usecase "Create account / sign in" as Auth
  usecase "Manage athlete profile" as Profile
  usecase "View passport and measurements" as Passport
  usecase "Upload identity documents for manual review" as KYC
  usecase "Review identity documents and record decision" as VerifyKyc
  usecase "Review and endorse saved season statistics" as EndorseStats
  usecase "View combine and season stats" as Stats
  usecase "Submit season statistics" as SubmitStats
  usecase "Manage highlight videos" as Videos
  usecase "Track training, goals and readiness" as Development
  usecase "Browse opportunities" as BrowseOpp
  usecase "Apply and track applications" as Apply
  usecase "Discover academies and scouts" as DiscoverOrgs
  usecase "View shot chart and achievements" as Insights
  usecase "Discover athletes" as DiscoverAthletes
  usecase "View athlete passport and engagement" as ViewAthlete
  usecase "Shortlist and contact prospects" as Pipeline
  usecase "Create opportunities and review applications" as ManageOpp
  usecase "Manage athlete roster" as Roster
  usecase "Manage coaches and training" as CoachWork
  usecase "Review identity verification" as Verify
  usecase "Manage users, opportunities and platform settings" as PlatformOps
  usecase "Send and receive direct messages" as Messages
  usecase "Submit and review measurement evidence" as MetricProof
}

Athlete --> Auth
Athlete --> Profile
Athlete --> Passport
Athlete --> KYC
Athlete --> SubmitStats
Athlete --> Stats
Athlete --> Videos
Athlete --> Development
Athlete --> BrowseOpp
Athlete --> Apply
Athlete --> DiscoverOrgs
Athlete --> Insights
Athlete --> Messages
Athlete --> MetricProof

Scout --> Auth
Scout --> DiscoverAthletes
Scout --> ViewAthlete
Scout --> Pipeline
Scout --> ManageOpp
Scout --> Messages

Coach --> Auth
Coach --> CoachWork
Coach --> Verify
Coach --> EndorseStats

Academy --> Auth
Academy --> Roster
Academy --> CoachWork
Academy --> DiscoverAthletes
Academy --> ViewAthlete
Academy --> ManageOpp
Academy --> Verify
Academy --> VerifyKyc
Academy --> Messages

Admin --> Auth
Admin --> Verify
Admin --> VerifyKyc
Admin --> PlatformOps
Admin --> Messages
Admin --> MetricProof

@enduml
```

## Athlete dashboard audit

Verification status is not automatic beyond account/profile creation. L1 requires platform-admin review of a passport or national ID. L2 requires an authorized coach to review existing season stats and enter a note. Uploading a document or combine clip does not verify it. OCR/biometric and CV verification tiers L3/L4 are unavailable until providers are connected.

The dashboard supports profile data, passport measurements, identity verification, combine results, season statistics, opportunities and applications, organization discovery, training and goals, achievements, events, a shot chart, and scout engagement. The dashboard now includes direct messaging, measurement evidence submission/review, athlete-owned video management, and unique profile view counts.

The **My Profile** navigation item previously opened only measurement cards, while profile editing was accessible from account settings. It now presents the athlete's identity summary and measurements and includes a direct **Edit profile** action. This reuses the existing profile editor and profile API.

The previous gaps have been addressed in the application and an additive database migration:

- Athletes can message scouts, coaches, and academy staff; staff can search athletes. Conversation participants are checked on every read and reply.
- Athletes can submit private evidence for physical measurements. Their coach/academy reviewers can verify or reject each request, and verification is recorded separately from identity KYC.
- Athletes can upload, play, rename, and delete highlight videos from their dashboard.
- Public athlete pages count distinct visitors once per athlete per day; an athlete's own views are excluded.

Apply `migrations/002_athlete_dashboard_workflows.sql` before deploying the new application code. The existing `npm run migrate` command now applies this additive migration after the base schema.
