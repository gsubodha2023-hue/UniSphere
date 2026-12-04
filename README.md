### Backend CI Automation

Backend source changes are independently detected by the
Jenkins SCM Monitor pipeline.

The CI pipeline performs Docker image building, health checks,
Trivy vulnerability scanning and security quality gate validation.
