pipeline {
  agent {
    docker {
      image 'node:20-alpine'
      // Match the app's Docker build environment. Docker Pipeline plugin is required.
      args '-u root'
    }
  }

  options {
    timestamps()
    timeout(time: 25, unit: 'MINUTES')
  }

  environment {
    CI = 'true'
    NEXT_TELEMETRY_DISABLED = '1'
  }

  stages {
    stage('Prepare Node') {
      steps {
        sh 'apk add --no-cache libc6-compat'
        sh 'node --version'
        sh 'npm --version'
      }
    }

    stage('Install dependencies') {
      steps {
        sh 'npm ci --no-audit --no-fund'
      }
    }

    stage('Security audit') {
      steps {
        sh 'npm audit --audit-level=high'
      }
    }

    stage('Production build') {
      steps {
        sh 'npm run build'
      }
    }
  }
}
