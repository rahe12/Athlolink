# Jenkins CI

This project uses the root `Jenkinsfile` for dependency installation, an npm security audit, and a Next.js production build.

## Run Jenkins locally with Docker

From the project root, start the local Jenkins stack:

```powershell
docker compose -f jenkins/compose.yml up --build -d
docker compose -f jenkins/compose.yml logs -f jenkins
```

Open `http://localhost:18080`, complete the first-run wizard, and create your Jenkins admin account. Choose **Install suggested plugins** in the first-run wizard. Then open **Manage Jenkins → Plugins → Available plugins** and install **Docker Pipeline** (the Git and Pipeline plugins should be present from the suggested set). Restart Jenkins if asked. The image includes the Docker CLI, and the Docker socket mount lets Jenkins launch the `node:20-alpine` build agent used by the root `Jenkinsfile`.

To read the one-time setup password:

```powershell
docker compose -f jenkins/compose.yml exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```

The Jenkins container can control Docker on this computer through the mounted socket. Only build repositories you trust. Jenkins data persists in the `jenkins_home` volume.

## Create the project job

Commit and push the root `Jenkinsfile` first. In Jenkins, create a **Multibranch Pipeline**, connect your Git repository (add Jenkins credentials if it is private), and scan the repository. Jenkins will discover branches containing the root `Jenkinsfile`.

The CI build does not need `.env.local`, database credentials, or vault keys. The app reads `JWT_SECRET` at runtime, so the production build does not need it. Configure runtime secrets separately for any deployment job; do not add them to this pipeline or commit them to the repository.

The security stage fails the build when npm reports a high or critical vulnerability. The pipeline then runs `npm run build` to confirm the app compiles.

