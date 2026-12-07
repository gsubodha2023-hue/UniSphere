pipeline {
    agent none

    options {
        timestamps()
        disableConcurrentBuilds()
        skipDefaultCheckout(true)
        buildDiscarder(logRotator(numToKeepStr: '20'))
    }

    environment {
        REPO_URL = 'https://github.com/gsubodha2023-hue/UniSphere.git'
        STATE_DIR = '/home/user/unisphere-scm-state'
        MAX_ATTEMPTS = '3'
    }

    stages {

        stage('Check GitHub Revisions') {
            agent {
                label 'rootless-docker'
            }

            steps {
                script {

                    env.SOURCE_CHANGED = 'false'
                    env.SHOULD_TRIGGER = 'false'
                    env.CI_RESULT = 'NOT_REQUIRED'

                    def revisions = sh(
                        script: '''
                            set -eu

                            git ls-remote --heads "$REPO_URL" refs/heads/main refs/heads/backend
                        ''',
                        returnStdout: true
                    ).trim()

                    def branches = [:]

                    revisions.readLines().each { line ->

                        def parts = line.tokenize()

                        if (parts.size() == 2) {
                            branches[parts[1]] = parts[0]
                        }
                    }

                    env.FRONTEND_SHA =
                        branches['refs/heads/main'] ?: ''

                    env.BACKEND_SHA =
                        branches['refs/heads/backend'] ?: ''

                    if (!env.FRONTEND_SHA.matches('[a-f0-9]{40}')) {
                        error('Invalid frontend revision')
                    }

                    if (!env.BACKEND_SHA.matches('[a-f0-9]{40}')) {
                        error('Invalid backend revision')
                    }

                    echo "Frontend SHA: ${env.FRONTEND_SHA}"
                    echo "Backend SHA: ${env.BACKEND_SHA}"

                    echo 'GitHub revision verification PASSED!'
                }
            }
        }

        stage('Compare Successful Revisions') {
            agent {
                label 'rootless-docker'
            }

            steps {
                script {

                    def baselineFile =
                        "${env.STATE_DIR}/last-successful-revisions.txt"

                    def retryFile =
                        "${env.STATE_DIR}/retry-state.txt"

                    def currentState =
                        "${env.FRONTEND_SHA}\n${env.BACKEND_SHA}"

                    if (!fileExists(baselineFile)) {
                        error('Successful revision baseline is missing!')
                    }

                    def successfulState =
                        readFile(baselineFile).trim()

                    def savedRevisions =
                        successfulState.readLines()

                    if (savedRevisions.size() != 2) {
                        error('Invalid successful revision baseline!')
                    }

                    if (!savedRevisions[0].matches('[a-f0-9]{40}')) {
                        error('Invalid saved frontend revision!')
                    }

                    if (!savedRevisions[1].matches('[a-f0-9]{40}')) {
                        error('Invalid saved backend revision!')
                    }

                    if (successfulState == currentState) {

                        env.SOURCE_CHANGED = 'false'
                        env.SHOULD_TRIGGER = 'false'

                        echo 'NO SOURCE CHANGES DETECTED.'
                        echo 'CI trigger not required.'

                        sh '''
                            rm -f "$STATE_DIR/retry-state.txt"
                        '''

                    } else {

                        env.SOURCE_CHANGED = 'true'

                        echo 'SOURCE CHANGES DETECTED!'

                        echo "Successful revisions:\n${successfulState}"
                        echo "Current revisions:\n${currentState}"

                        int attempts = 0

                        if (fileExists(retryFile)) {

                            def retryState =
                                readFile(retryFile).trim().readLines()

                            if (retryState.size() != 3) {
                                error('Invalid retry state!')
                            }

                            if (!retryState[0].matches('[a-f0-9]{40}')) {
                                error('Invalid retry frontend SHA!')
                            }

                            if (!retryState[1].matches('[a-f0-9]{40}')) {
                                error('Invalid retry backend SHA!')
                            }

                            if (!retryState[2].matches('[0-9]+')) {
                                error('Invalid retry count!')
                            }

                            if (
                                retryState[0] == env.FRONTEND_SHA &&
                                retryState[1] == env.BACKEND_SHA
                            ) {
                                attempts = retryState[2].toInteger()
                            }
                        }

                        if (attempts >= env.MAX_ATTEMPTS.toInteger()) {

                            env.SHOULD_TRIGGER = 'false'
                            env.CI_RESULT = 'RETRY_LIMIT_REACHED'

                            echo 'MAXIMUM CI ATTEMPTS REACHED.'
                            echo 'Manual investigation required.'

                        } else {

                            env.SHOULD_TRIGGER = 'true'

                            env.ATTEMPT_NUMBER =
                                (attempts + 1).toString()

                            echo "CI attempt: ${env.ATTEMPT_NUMBER}/${env.MAX_ATTEMPTS}"
                        }
                    }
                }
            }
        }

        stage('Record CI Attempt') {

            when {
                beforeAgent true

                expression {
                    env.SHOULD_TRIGGER == 'true'
                }
            }

            agent {
                label 'rootless-docker'
            }

            steps {
                sh '''
                    set -eu
                    umask 077

                    printf '%s\\n' \
                        "$FRONTEND_SHA" \
                        "$BACKEND_SHA" \
                        "$ATTEMPT_NUMBER" \
                        > "$STATE_DIR/retry-state.tmp"

                    mv "$STATE_DIR/retry-state.tmp" \
                       "$STATE_DIR/retry-state.txt"

                    echo "CI attempt recorded."
                '''
            }
        }

        stage('Trigger CI and Wait for Result') {

            when {
                expression {
                    env.SHOULD_TRIGGER == 'true'
                }
            }

            steps {
                script {

                    echo 'Scheduling UniSphere CI Pipeline...'

                    def ciBuild = build(
                        job: 'UniSphere-GitHub-CI',
                        wait: true,
                        propagate: false
                    )

                    env.CI_BUILD_NUMBER =
                        ciBuild.number.toString()

                    env.CI_RESULT =
                        ciBuild.result

                    echo "CI Build Number: ${env.CI_BUILD_NUMBER}"
                    echo "CI Build Result: ${env.CI_RESULT}"
                }
            }
        }

        stage('Update Revision State') {

            when {
                beforeAgent true

                expression {
                    env.SHOULD_TRIGGER == 'true'
                }
            }

            agent {
                label 'rootless-docker'
            }

            steps {
                script {

                    if (env.CI_RESULT == 'SUCCESS') {

                        def latest = sh(
                            script: '''
                                set -eu

                                git ls-remote --heads "$REPO_URL" refs/heads/main refs/heads/backend
                            ''',
                            returnStdout: true
                        ).trim()

                        def branches = [:]

                        latest.readLines().each { line ->

                            def parts = line.tokenize()

                            if (parts.size() == 2) {
                                branches[parts[1]] = parts[0]
                            }
                        }

                        if (
                            branches['refs/heads/main'] != env.FRONTEND_SHA ||
                            branches['refs/heads/backend'] != env.BACKEND_SHA
                        ) {

                            env.CI_RESULT = 'REVISIONS_CHANGED'

                            echo 'GitHub revisions changed during CI.'
                            echo 'Successful baseline not updated.'

                        } else {

                            sh '''
                                set -eu
                                umask 077

                                printf '%s\\n' \
                                    "$FRONTEND_SHA" \
                                    "$BACKEND_SHA" \
                                    > "$STATE_DIR/last-successful-revisions.tmp"

                                mv "$STATE_DIR/last-successful-revisions.tmp" \
                                   "$STATE_DIR/last-successful-revisions.txt"

                                rm -f "$STATE_DIR/retry-state.txt"

                                echo "Successful revision baseline updated."
                                echo "Retry state cleared."
                            '''
                        }

                    } else {

                        echo "CI did not succeed: ${env.CI_RESULT}"

                        echo 'Successful baseline preserved.'

                        if (
                            env.ATTEMPT_NUMBER.toInteger() >=
                            env.MAX_ATTEMPTS.toInteger()
                        ) {

                            echo 'Retry limit reached.'
                            echo 'Manual investigation required.'

                        } else {

                            echo 'CI will be retried on the next monitor cycle.'
                        }
                    }
                }
            }
        }

        stage('Monitor Summary') {

            steps {
                script {

                    echo '========================================'
                    echo 'UniSphere SCM Monitor V2 Summary'
                    echo '========================================'

                    echo "Frontend: ${env.FRONTEND_SHA}"
                    echo "Backend: ${env.BACKEND_SHA}"

                    echo "Source Changed: ${env.SOURCE_CHANGED}"
                    echo "CI Triggered: ${env.SHOULD_TRIGGER}"
                    echo "CI Result: ${env.CI_RESULT}"

                    if (env.SHOULD_TRIGGER == 'true') {

                        echo "CI Build: ${env.CI_BUILD_NUMBER}"

                        echo "Attempt: ${env.ATTEMPT_NUMBER}/${env.MAX_ATTEMPTS}"
                    }

                    echo '========================================'

                    if (
                        env.CI_RESULT != 'SUCCESS' &&
                        env.CI_RESULT != 'NOT_REQUIRED'
                    ) {
                        error("SCM Monitor requires attention: ${env.CI_RESULT}")
                    }
                }
            }
        }
    }

    post {

        success {
            echo 'SCM Monitor V2 completed successfully!'
        }

        failure {
            echo 'SCM Monitor V2 requires attention!'
            echo 'Check Console Output for details.'
        }
    }
}
