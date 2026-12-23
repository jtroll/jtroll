"""Publish one reviewed encrypted House Concept export, then verify it on Pages."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time
from urllib.request import Request, urlopen

HERE = Path(__file__).resolve().parent
MANIFEST = "houseconcept/manifest.json"
SITE = "https://www.jtroll.com/houseconcept/"
TEAM = "jts-projects-da478d8d"
PROJECT = "houseconcept-publisher"


def git_bytes(*args):
    return subprocess.check_output(
        ["git", "-c", "core.autocrlf=false", *args], cwd=HERE.parent
    )


def git(*args):
    return git_bytes(*args).decode().strip()


def preflight(candidate):
    allowed = {"https://github.com/jtroll/jtroll.git", "git@github.com:jtroll/jtroll.git"}
    if (git("remote", "get-url", "origin") not in allowed or
            git("remote", "get-url", "--push", "--all", "origin") not in allowed or
            git("branch", "--show-current") != "main"):
        raise ValueError("Use the jtroll/jtroll main checkout.")
    changes = git("diff", "--name-only", "HEAD")
    if changes and (changes != MANIFEST or (HERE / "manifest.json").read_bytes() != candidate):
        raise ValueError("Preserve local edits. Run the release in a clean checkout.")
    remote = git("ls-remote", "--exit-code", "origin", "refs/heads/main").split()[0]
    head = git("rev-parse", "HEAD")
    if remote != head:
        # Retry a push interrupted just after the manifest-only commit.
        if (git("show", "-s", "--format=%P", "HEAD") != remote or
                git("diff", "--name-only", remote, head) != MANIFEST or
                git_bytes("show", f"HEAD:{MANIFEST}") != candidate):
            raise ValueError("Refresh the checkout from main before releasing.")
    published = git_bytes("show", f"{remote}:{MANIFEST}")
    before = json.loads(published)["build"]
    after = json.loads(candidate)["build"]
    if before == after and published != candidate:
        raise ValueError("Use a fresh build ID for changed releases.")
    if int(after.split("-")[0][1:]) < int(before.split("-")[0][1:]):
        raise ValueError("Older release. Use the documented rollback process.")
    return head, remote


def wait_for_pages(candidate):
    for _ in range(75):
        try:
            req = Request(SITE + "manifest.json", headers={"Cache-Control": "no-cache"})
            with urlopen(req, timeout=15) as response:
                if response.read() == candidate:
                    print("Live and verified:", json.loads(candidate)["build"], SITE)
                    return
        except OSError:
            pass
        time.sleep(8)
    raise TimeoutError("Push completed. Pages has not served the verified manifest yet.")


def release(export):
    candidate = (export / "manifest.json").read_bytes()
    head, remote = preflight(candidate)
    cli = shutil.which("vercel.cmd" if os.name == "nt" else "vercel")
    if not cli:
        raise ValueError("Install and sign in to the Vercel CLI first.")
    # Only the uploader receives the project's temporary identity.
    subprocess.run([
        cli, "env", "run", "--project", PROJECT, "--scope", TEAM,
        "--environment", "development", "--non-interactive", "--",
        sys.executable, "-B", str(HERE / "_publish.py"), str(export)
    ], check=True)
    if (HERE / "manifest.json").read_bytes() != candidate or preflight(candidate) != (head, remote):
        raise ValueError("The verified export or checkout changed. Retry from current main.")
    if git("diff", "--name-only", "HEAD", "--", MANIFEST):
        build = json.loads(candidate)["build"]
        git("commit", "--only", "-m", f"Publish House Concept {build}", "--", MANIFEST)
    commit = git("rev-parse", "HEAD")
    if git_bytes("show", f"{commit}:{MANIFEST}") != candidate:
        raise ValueError("The committed manifest differs from the verified export.")
    if commit != remote:
        if (git("show", "-s", "--format=%P", commit) != remote or
                git("diff", "--name-only", remote, commit) != MANIFEST):
            raise ValueError("Only a single manifest commit may be published.")
        git("push", "origin", f"{commit}:refs/heads/main")
    print("Published commit", commit, flush=True)
    wait_for_pages(candidate)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path)
    try:
        release(parser.parse_args().export.resolve())
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as error:
        parser.exit(1, f"Release stopped: {error}\n")
