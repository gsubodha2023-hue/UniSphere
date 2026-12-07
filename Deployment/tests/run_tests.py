import os
import sys
import fcntl
import subprocess
from pathlib import Path

import tempfile
import shutil

source = Path(__file__).resolve().parent
workspace = tempfile.TemporaryDirectory(
    prefix="unisphere-deployment-test-"
)

root = Path(workspace.name)

# Prepare an isolated copy of the deployment script.
script_source = source.parent / "deploy.sh"
script_content = script_source.read_text()

original = 'DEPLOY_DIR="/opt/unisphere"'

assert script_content.count(original) == 1

script_content = script_content.replace(
    original,
    f'DEPLOY_DIR="{root}"'
)

(root / "deploy.sh").write_text(script_content)

shutil.copy2(
    source.parent / "docker-compose.yml",
    root / "docker-compose.yml"
)

# Install mock commands inside the isolated directory.
mock_dir = root / "bin"
mock_dir.mkdir()

mock = mock_dir / "mock-command"

shutil.copy2(source / "mock-command", mock)
mock.chmod(0o700)

for name in ["sudo", "curl", "sleep"]:
    (mock_dir / name).symlink_to("mock-command")


env = {
    "HOME": str(root),
    "LANG": "C.UTF-8"
}
env["PATH"] = str(root / "bin") + ":/usr/bin:/bin"
env["MOCK_TEST_DIR"] = str(root)

script = root / "deploy.sh"

assert f'DEPLOY_DIR="{root}"' in script.read_text()

for name in ["sudo", "curl", "sleep"]:
    assert (root / "bin" / name).exists()

passed = 0
failed = 0


def reset():
    for name in [
        ".env",
        ".deployed-version",
        ".deploy.lock",
        ".env.tmp",
        ".deployed-version.tmp",
        "mock.log"
    ]:
        (root / name).unlink(missing_ok=True)

    (root / ".env").write_text(
        "MONGO_ROOT_USERNAME=testuser\n"
        "MONGO_ROOT_PASSWORD=testpassword\n"
        "JWT_SECRET=test-secret\n"
        "CLIENT_URL=http://localhost:3000\n"
        "IMAGE_TAG=build-50\n"
    )

    (root / ".deployed-version").write_text("build-50\n")
    (root / "runtime-version").write_text("build-50\n")
    (root / "mock.log").write_text("")


def run_test(
    name,
    tag,
    scenario="success",
    expected_rc=0,
    expected_version="build-50",
    expected_runtime="build-50",
    expected_message=None,
    setup=None,
    no_up=False,
    no_pull=False,
    expected_up_count=None
):
    global passed, failed

    reset()

    if setup:
        setup()

    initial_env = (
        (root / ".env").read_text()
        if (root / ".env").exists()
        else None
    )

    test_env = env.copy()
    test_env["MOCK_SCENARIO"] = scenario

    args = ["bash", str(script)]

    if tag is not None:
        args.append(tag)

    result = subprocess.run(
        args,
        env=test_env,
        cwd=root,
        capture_output=True,
        text=True,
        timeout=20
    )

    output = result.stdout + result.stderr

    state_file = root / ".deployed-version"

    state = (
        state_file.read_text().strip()
        if state_file.exists()
        else None
    )

    runtime = (root / "runtime-version").read_text().strip()
    log = (root / "mock.log").read_text()

    env_file = root / ".env"

    environment = (
        env_file.read_text()
        if env_file.exists()
        else ""
    )

    up_count = log.count("docker compose up ")

    checks = [
        result.returncode == expected_rc,
        state == expected_version,
        runtime == expected_runtime
    ]

    if expected_message:
        checks.append(expected_message in output)

    if no_up:
        checks.append(up_count == 0)

    if no_pull:
        checks.append("docker compose pull " not in log)

    if expected_up_count is not None:
        checks.append(up_count == expected_up_count)

    if expected_rc != 0:
        current_env = (
            env_file.read_text()
            if env_file.exists()
            else None
        )
        checks.append(current_env == initial_env)

    elif env_file.exists():
        env_lines = environment.splitlines()

        image_lines = [
            line for line in env_lines
            if line.startswith("IMAGE_TAG=")
        ]

        checks.append(
            image_lines == [f"IMAGE_TAG={expected_version}"]
        )

        required_lines = [
            "MONGO_ROOT_USERNAME=testuser",
            "MONGO_ROOT_PASSWORD=testpassword",
            "JWT_SECRET=test-secret",
            "CLIENT_URL=http://localhost:3000"
        ]

        checks.extend(
            line in env_lines for line in required_lines
        )
    else:
        checks.append(False)

    if all(checks):
        passed += 1
        print(f"PASS: {name}")
    else:
        failed += 1
        print(f"FAIL: {name}")
        print("Return code:", result.returncode)
        print("Saved version:", state)
        print("Runtime version:", runtime)
        print("Recreation count:", up_count)
        print(output)
        print(log)


run_test(
    "TC01 Missing image tag",
    None,
    expected_rc=1,
    expected_message="Invalid or missing image version",
    no_up=True,
    no_pull=True
)

run_test(
    "TC02 Invalid image tag",
    "invalid tag",
    expected_rc=1,
    expected_message="Invalid or missing image version",
    no_up=True,
    no_pull=True
)

run_test(
    "TC03 Missing environment file",
    "build-51",
    expected_rc=1,
    setup=lambda: (root / ".env").unlink(),
    expected_message="Required environment file",
    no_up=True,
    no_pull=True
)

run_test(
    "TC04 Missing deployment state",
    "build-51",
    expected_rc=1,
    expected_version=None,
    setup=lambda: (root / ".deployed-version").unlink(),
    expected_message="Deployment state is missing",
    no_up=True,
    no_pull=True
)

run_test(
    "TC05 Invalid previous version",
    "build-51",
    expected_rc=1,
    expected_version="invalid version",
    setup=lambda: (root / ".deployed-version").write_text(
        "invalid version\n"
    ),
    expected_message="Previous deployment version is invalid",
    no_up=True,
    no_pull=True
)

run_test(
    "TC06 Healthy same version",
    "build-50",
    expected_message="Deployment skipped: build-50",
    no_up=True,
    no_pull=True
)

run_test(
    "TC07 Successful new version",
    "build-51",
    expected_version="build-51",
    expected_runtime="build-51",
    expected_message="DEPLOYMENT SUCCESSFUL",
    expected_up_count=1
)

run_test(
    "TC08 Image pull failure",
    "build-51",
    scenario="pull_failure",
    expected_rc=1,
    no_up=True
)

run_test(
    "TC09 Deployment failure and rollback",
    "build-51",
    scenario="deploy_failure",
    expected_rc=1,
    expected_message="ROLLBACK SUCCESSFUL",
    expected_up_count=2
)

run_test(
    "TC10 Health failure and rollback",
    "build-51",
    scenario="health_failure",
    expected_rc=1,
    expected_message="ROLLBACK SUCCESSFUL",
    expected_up_count=2
)

run_test(
    "TC11 Rollback failure",
    "build-51",
    scenario="rollback_failure",
    expected_rc=1,
    expected_runtime="build-51",
    expected_message="CRITICAL: Rollback failed",
    expected_up_count=2
)

run_test(
    "TC12 Runtime version mismatch",
    "build-50",
    setup=lambda: (root / "runtime-version").write_text(
        "build-49\n"
    ),
    expected_rc=1,
    expected_runtime="build-49",
    expected_message="Runtime version mismatch",
    no_up=True,
    no_pull=True
)

locks = []

def acquire_lock():
    lock = (root / ".deploy.lock").open("w")
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    locks.append(lock)

run_test(
    "TC13 Concurrent deployment",
    "build-51",
    expected_rc=1,
    setup=acquire_lock,
    expected_message="Another deployment is running",
    no_up=True,
    no_pull=True
)

run_test(
    "TC14 Runtime mismatch before new release",
    "build-51",
    expected_rc=1,
    expected_runtime="build-49",
    setup=lambda: (root / "runtime-version").write_text(
        "build-49\n"
    ),
    expected_message="Runtime version mismatch",
    no_up=True,
    no_pull=True
)

def change_env_tag():
    p = root / ".env"
    p.write_text(
        p.read_text().replace(
            "IMAGE_TAG=build-50",
            "IMAGE_TAG=build-49"
        )
    )

run_test(
    "TC15 Environment version mismatch",
    "build-51",
    expected_rc=1,
    setup=change_env_tag,
    expected_message="Environment version mismatch",
    no_up=True,
    no_pull=True
)

run_test(
    "TC16 Previous rollback image missing",
    "build-51",
    scenario="previous_image_missing",
    expected_rc=1,
    expected_message="Previous image unavailable",
    no_up=True,
    no_pull=True
)

run_test(
    "TC17 MongoDB unhealthy",
    "build-51",
    scenario="mongo_unhealthy",
    expected_rc=1,
    expected_message="MongoDB is not healthy",
    no_up=True,
    no_pull=True
)

run_test(
    "TC18 Existing application unhealthy",
    "build-51",
    scenario="existing_unhealthy",
    expected_rc=1,
    expected_message="Existing application is unhealthy",
    no_up=True,
    no_pull=True
)

for lock in locks:
    lock.close()

print("\n" + "=" * 45)
print("UNISPHERE DEPLOYMENT TEST SUMMARY")
print("=" * 45)
print(f"Total tests : {passed + failed}")
print(f"Passed      : {passed}")
print(f"Failed      : {failed}")
print("=" * 45)

sys.exit(0 if failed == 0 else 1)
