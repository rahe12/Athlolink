# Jenkins CI

This project uses the root `Jenkinsfile` for dependency installation, an npm security audit, and a Next.js production build.

## Jenkins setup

1. Install the **Pipeline** and **Docker Pipeline** plugins.
2. Make sure the Jenkins agent can run Docker commands and pull `node:20-alpine`.
3. Create a Pipeline or Multibranch Pipeline job that checks out this repository. Jenkins discovers the root `Jenkinsfile` automatically.

The CI build does not need `.env.local`, database credentials, or vault keys. The app reads `JWT_SECRET` at runtime, so the production build does not need it. Configure runtime secrets separately for any deployment job; do not add them to this pipeline or commit them to the repository.

The security stage fails the build when npm reports a high or critical vulnerability. The pipeline then runs `npm run build` to confirm the app compiles.
