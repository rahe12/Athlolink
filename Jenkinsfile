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
    timeout(time: 60, unit: 'MINUTES')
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
        sh 'npm ci --no-audit --no-fund --fetch-retries=5 --fetch-retry-mintimeout=20000 --fetch-retry-maxtimeout=120000 --fetch-timeout=300000 --cache .npm-cache'
      }
    }

    stage('Automated tests') {
      steps {
        sh 'npm test'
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

    stage('Package Docker image') {
      agent {
        docker {
          image 'docker:cli'
          args '-u root'
        }
      }
      steps {
        sh 'docker build --tag athlolink:${BUILD_NUMBER} .'
        sh 'docker image inspect "athlolink:${BUILD_NUMBER}" --format "image={{.Id}}"'
      }
    }
  }
}
