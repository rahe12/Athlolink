# AthloLink DevOps Project Checklist

This checklist maps the assignment rubric to the AthloLink application and its CI/CD workflow. A box is checked only when there is a concrete project artifact or run that can be shown as evidence.

## Workflow to demonstrate

```text
Plan → Commit and push → Jenkins Pipeline job checks main → Install and audit → Test → Build image → Deploy → Check health and logs → Feed issues back into the backlog
```

## Rubric checklist

### 1. Project planning and application selection — 3 marks

- [x] Describe AthloLink as the chosen real-world application: athlete profiles, scouting, academy workflows, and identity-document handling (see `README.md` and `docs/use-case-diagram.md`).
- [ ] State the user problem, target users, project goal, and measurable acceptance criteria.
- [ ] Add a short architecture/data-flow diagram covering the Next.js app, Neon PostgreSQL, S3-compatible storage, Docker, Jenkins, and GitHub.
- [ ] Capture a small backlog (features, risks, and planned CI/CD work) and identify what is in scope for this assignment.

**Evidence:** planning section in the report, architecture diagram, and backlog screenshot or markdown.

### 2. Source code management — 4 marks

- [x] Keep the source in the GitHub repository `rahe12/Athlolink` on `main`.
- [x] Keep the root `Jenkinsfile` and Docker/Jenkins configuration in version control.
- [x] Ignore local dependencies, build output, and `.env.local`; keep secrets out of commits.
- [ ] Demonstrate a feature branch or pull request and a review/merge into `main` (if time permits, use one small safe change).
- [ ] Confirm the Jenkins Pipeline job reads `rahe12/Athlolink` on `main`; an earlier job scanned `rahe12/admin` and did not find the project Jenkinsfile.

**Evidence:** repository page, commit history, branch/PR view, and `.gitignore`/`.dockerignore`.

### 3. Continuous integration — 5 marks

- [x] Jenkins pipeline installs locked dependencies with `npm ci`.
- [x] Pipeline runs `npm audit --audit-level=high`.
- [x] Pipeline runs the Next.js production build.
- [ ] Configure a Jenkins **Pipeline** job with **Pipeline script from SCM**, Git URL `https://github.com/rahe12/Athlolink.git`, branch `*/main`, and script path `Jenkinsfile`.
- [ ] Enable SCM polling (for example, `H/5 * * * *`) so this local Jenkins checks GitHub for changes; use Jenkins username/password credentials with a read-only token if the repository is private.
- [ ] Demonstrate a new GitHub commit being detected and built, then show the final result.

**Evidence:** Jenkins Pipeline job configuration (hide token values), stage view/console output, and a successful run linked to a commit.

### 4. Automated testing — 4 marks

- [x] Add an automated test framework and a `test` script to `package.json` (Node's built-in test runner; no new dependency).
- [x] Cover important application behavior with tests for progress, injury, and resource-link validation.
- [x] Add a Jenkins `Automated tests` stage before security audit and production build; test failures fail the pipeline.
- [ ] Save and show the test output from a Jenkins run.

**Current status:** Six tests pass locally with `npm test`. Capture a successful Jenkins run before marking this rubric section complete.

### 5. Containerization and deployment — 7 marks

- [x] Build AthloLink with the multi-stage root `Dockerfile`.
- [x] Add a Jenkins packaging stage that builds `athlolink:<build-number>` after the production build.
- [x] Run it using `docker-compose.yml` with port mapping and a container health check.
- [x] Keep local environment secrets outside the Docker build context and image.
- [ ] Demonstrate the app container running and healthy after deployment.
- [ ] Capture a successful Jenkins Docker packaging stage and verify the image exists locally.
- [ ] Automate a staging deployment after CI succeeds (for example, rebuild/restart the Compose app on a designated staging host or publish an image and deploy that image).
- [ ] Keep deployment credentials in Jenkins credentials or the deployment environment, not in Git or build logs.
- [ ] Document how to roll back to the last known good image/commit.

**Evidence:** Docker build output, `docker compose ps`, deployed app page, and the Jenkins deployment stage. Use a staging target for the assignment; do not put production secrets into Jenkins without a deliberate deployment plan.

### 6. Monitoring and feedback — 3 marks

- [x] The app exposes `/api/health`; Docker and Compose use it as a health check.
- [ ] Show the running container as healthy and capture a successful health response.
- [ ] Demonstrate how to inspect application logs and explain how a failure would be fed back into a GitHub issue/backlog item.
- [ ] (Optional improvement) Add a simple uptime/alerting check if a reachable staging environment is available.

**Evidence:** health endpoint response, `docker compose ps`, relevant logs, and one example issue/feedback item.

### 7. Documentation — 4 marks

- [x] Document local app and Jenkins startup in the project README files.
- [ ] Update the main README's Next.js version and clarify the verified setup commands.
- [ ] Add an assignment report linking planning, source control, CI, tests, image build/deployment, and monitoring evidence.
- [ ] Include screenshots/test output and explain limitations honestly (especially any features/services that are placeholders or not deployed).
- [ ] Keep secrets, access tokens, and identity documents out of screenshots and the report.

## Recommended implementation order

1. Create/configure one Jenkins Pipeline job from SCM for `rahe12/Athlolink` on `main` and verify it loads the root `Jenkinsfile`.
2. Add and locally verify a small automated test suite; then insert its stage before `Production build` in `Jenkinsfile`.
3. Choose a staging deployment target and add deployment only after the CI stages pass.
4. Verify the deployed health endpoint and collect logs/screenshots.
5. Complete the planning and report sections using the evidence above.

## Useful evidence commands

Run these from the project root and capture the results for the report:

```powershell
docker compose ps
docker compose logs --tail=100 athlolink
Invoke-WebRequest http://localhost:3001/api/health
```

The Jenkins controller uses a separate Compose file and port. Do not include its initial admin password or GitHub token in submitted evidence.
