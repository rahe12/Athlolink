# AthloLink DevOps Project Plan

## 1. Project selection

**Application:** AthloLink, a Next.js platform for athlete profiles, scouting, academy workflows, and athlete development.

**Problem:** Athlete information and performance evidence can be scattered across profiles, documents, videos, and separate organizations. AthloLink provides a shared application where athletes can present their profiles and scouts/academies can discover athletes and manage opportunities.

**Target users:** Athletes, scouts, coaches, academy administrators, and platform administrators.

**Assignment goal:** Demonstrate a repeatable software delivery workflow for AthloLink: plan a change, store it in GitHub, automatically build and test it in Jenkins, package it in Docker, deploy it to a staging environment, and check its health and logs.

## 2. Scope and acceptance criteria

The assignment focuses on delivery automation and evidence. It does not claim that every application feature or external service is production-ready.

The demonstration is complete when:

1. The AthloLink GitHub repository has a root `Jenkinsfile` and a clear branch/commit history.
2. A change pushed to `main` is detected by the Jenkins Pipeline job through SCM polling (or a webhook if Jenkins later becomes reachable from GitHub).
3. Jenkins installs dependencies, runs the security audit, runs automated tests, and builds the application; a failure in any required stage makes the build fail.
4. A passing build produces a Docker image and deploys it to a designated staging environment.
5. The running staging app responds successfully at `/api/health`, and its logs can be inspected.
6. The report includes the commit, Jenkins run, test result, deployed app, and health/log evidence, with secrets removed from screenshots.

## 3. Proposed architecture and flow

```mermaid
flowchart LR
  Dev[Developer] -->|commit and push| GH[GitHub: AthloLink]
  GH -->|SCM polling / optional webhook| J[Jenkins Pipeline job: main]
  J --> Deps[npm ci]
  Deps --> Audit[npm audit]
  Audit --> Tests[Automated tests]
  Tests --> Build[Next.js production build]
  Build --> Image[Docker image]
  Image --> Deploy[Staging deployment]
  Deploy --> App[AthloLink container]
  App --> Health[/api/health]
  App --> DB[(Neon PostgreSQL)]
  App --> Store[(S3-compatible media storage)]
  Health --> Feedback[Logs, health result, and backlog feedback]
  Feedback --> Dev
```

This is the target design. Automated tests and pipeline deployment still need to be implemented and demonstrated before those stages can be marked complete.

## 4. Implementation backlog

| Priority | Work item | Completion evidence |
| --- | --- | --- |
| P0 | Configure one Jenkins Pipeline job from SCM for `rahe12/Athlolink`, branch `main`, script path `Jenkinsfile`. Add a repository credential only if needed. | The job loads the root `Jenkinsfile` and runs successfully. |
| P1 | Add a small automated test suite and `npm test`; add a Jenkins test stage before the production build. **Implemented; Jenkins run still needs to be captured.** | Jenkins displays passing test output and fails when a test fails. |
| P1 | Confirm the CI pipeline passes on a GitHub commit. | Green Jenkins run linked to the source commit. |
| P1 | Build the multi-stage Docker image from Jenkins after the production build, tagging it with the Jenkins build number. | Jenkins package stage and `docker image inspect` output. |
| P2 | Select a staging target and automate deployment after successful CI. | Jenkins deployment stage and running staging app. |
| P2 | Verify `/api/health`, capture container status, and review application logs. | Health response and log/status screenshots. |
| P3 | Assemble the report and evidence against the marking checklist. | Markdown report with planning, implementation, results, and limitations. |

## 5. Risks and handling

- Keep GitHub tokens and application secrets in Jenkins credentials or the deployment environment, never in Git or screenshots.
- Run deployment against staging for the assignment; production deployment requires a separate, deliberate configuration.
- Use a read-only repository token for Jenkins checkout if the GitHub repository is private. For a local Jenkins instance, SCM polling is simpler than a GitHub webhook because GitHub cannot reach a `localhost` URL.
- AthloLink depends on external PostgreSQL and S3-compatible services. Do not put their secrets into the Jenkins build; configure them only for the running environment.
- Report incomplete services or placeholder behavior honestly; a successful build does not prove every application workflow is production-ready.
