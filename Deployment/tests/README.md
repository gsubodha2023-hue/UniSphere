# UniSphere Deployment Tests

## Overview

This automated test suite verifies the deployment
script's control flow using isolated mock commands.

The tests do not connect to Azure, access Docker Hub,
or modify real Docker containers.

## Requirements

- Linux or WSL
- Python 3
- Bash
- Standard Linux utilities, including flock

Docker installation is not required.

## Run Tests

From the Deployment directory:

```bash
python3 tests/run_tests.py
```

## Test Coverage

| ID | Test case |
| --- | --- |
| TC01 | Missing image tag |
| TC02 | Invalid image tag |
| TC03 | Missing environment file |
| TC04 | Missing deployment state |
| TC05 | Invalid previous version |
| TC06 | Healthy same-version deployment |
| TC07 | Successful new-version deployment |
| TC08 | Image pull failure |
| TC09 | Deployment failure and rollback |
| TC10 | Health failure and rollback |
| TC11 | Rollback failure handling |
| TC12 | Runtime mismatch for same version |
| TC13 | Concurrent deployment protection |
| TC14 | Runtime mismatch before new release |
| TC15 | Environment version mismatch |
| TC16 | Previous rollback image missing |
| TC17 | MongoDB unhealthy |
| TC18 | Existing application unhealthy |

## Isolation

The test runner creates a temporary working directory
and uses simulated sudo, curl and sleep commands.

All deployment state and environment values used
during testing are synthetic.

## Limitations

These tests verify script logic rather than actual
Docker or Azure integration.

Real container rollback, Docker Compose interpolation,
image digest consistency and Jenkins execution require
separate integration testing.


## Latest Local Test Results

- Total test cases: 18
- Passed: 18
- Failed: 0
- Environment: Ubuntu WSL
- Testing method: Isolated mock commands

Failed deployment scenarios verify preservation of
the original environment configuration.
