# Jenkins CI

This project uses the root `Jenkinsfile` to install dependencies, run automated tests and an npm security audit, build the Next.js app, and package it as a Docker image tagged with the Jenkins build number.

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

Commit and push the root `Jenkinsfile` first. In Jenkins, select **New Item → Pipeline**. Under **Pipeline**, choose **Pipeline script from SCM**, select **Git**, and enter:

- Repository URL: `https://github.com/rahe12/Athlolink.git`
- Branch specifier: `*/main`
- Script path: `Jenkinsfile`

If the repository is private, add Jenkins **Username with password** credentials using your GitHub username and a read-only personal access token as the password. For this local Jenkins instance, enable **Poll SCM** with `H/5 * * * *` to check for changes about every five minutes. A GitHub webhook is an option only when Jenkins is reachable from GitHub; `localhost` is not reachable from GitHub.

Save the job and select **Build Now** for the first run. Later commits to `main` will be detected by SCM polling.

The CI build does not need `.env.local`, database credentials, or vault keys. The app reads `JWT_SECRET` at runtime, so the production build does not need it. Configure runtime secrets separately for any deployment job; do not add them to this pipeline or commit them to the repository.

The security stage fails the build when npm reports a high or critical vulnerability. The pipeline then runs `npm run build` to confirm the app compiles.

