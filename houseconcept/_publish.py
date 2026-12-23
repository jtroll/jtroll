"""Upload and verify a finished encrypted House Concept export before release."""

import argparse
import base64
import hashlib
import json
import os
import re
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

HERE = Path(__file__).resolve().parent
STORE = "WOP8OZro7blUvkCo"
BASE = f"https://{STORE.lower()}.public.blob.vercel-storage.com/houseconcept/"
ORIGIN = "https://www.jtroll.com"
MIME = "application/octet-stream"


def validate_export(directory, manifest):
    """Validate both profiles and the entire file list before any upload."""
    build = manifest["build"]
    if not re.fullmatch(r"r[0-9]+-[0-9a-f]{12}", build):
        raise ValueError("Expected a versioned House Concept build")
    if manifest["format"] != 1 or manifest["iterations"] != 600000:
        raise ValueError("Incompatible viewer format")
    profile_keys = {"model", "modelBytes", "modelSha256", "modelGzipSha256"}
    release_keys = {"build", "format", "iterations", "salt", "viewer", "mobile"}
    if set(manifest) - release_keys - profile_keys or set(manifest["mobile"]) - profile_keys:
        raise ValueError("Unexpected export metadata. Only publish the public viewer manifest.")
    if len(base64.b64decode(manifest["salt"], validate=True)) < 16:
        raise ValueError("Invalid build salt")

    items = [("viewer", manifest["viewer"])]
    for prefix, profile in (("model", manifest), ("mobile-model", manifest["mobile"])):
        if not profile["model"] or profile["modelBytes"] <= 0:
            raise ValueError(f"Empty profile: {prefix}")
        for i, part in enumerate(profile["model"]):
            items.append((f"{prefix}-{i:02d}", part))

    files = {}
    seen_ivs = set()
    for identifier, item in items:
        if set(item) - {"file", "id", "bytes", "iv", "aadBuild"}:
            raise ValueError(f"Unexpected metadata for {identifier}")
        version = item.get("aadBuild", build)
        if not re.fullmatch(r"r[0-9]+-[0-9a-f]{12}", version):
            raise ValueError(f"Invalid version for {identifier}")
        name = item["file"]
        names = {f"{build}-{identifier}.bin", f"{version}-{identifier}.bin"}
        if item["id"] != identifier or name not in names:
            raise ValueError(f"Unexpected file for {identifier}")
        iv = base64.b64decode(item["iv"], validate=True)
        if len(iv) != 12 or iv in seen_ivs:
            raise ValueError(f"Invalid or repeated IV for {name}")
        seen_ivs.add(iv)
        path = directory / name
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"Expected a regular file: {name}")
        if item["bytes"] <= 16 or path.stat().st_size != item["bytes"]:
            raise ValueError(f"Missing or incomplete encrypted file: {name}")
        files[path] = hashlib.sha256(path.read_bytes()).digest()
    return files


def verify(path, expected):
    """Read through the public endpoint used by the browser. Only 404 means absent."""
    url = BASE + path.name
    request = Request(url, headers={"Origin": ORIGIN, "Accept-Encoding": "identity"})
    try:
        response = urlopen(request, timeout=120)
    except HTTPError as error:
        if error.code == 404:
            return False
        raise
    with response:
        if response.status != 200 or response.geturl() != url:
            raise ValueError(f"Unexpected delivery URL or status for {path.name}")
        if response.headers.get("Access-Control-Allow-Origin") not in ("*", ORIGIN):
            raise ValueError(f"Browser access denied for {path.name}")
        if response.headers.get_content_type() != MIME:
            raise ValueError(f"Unexpected content type for {path.name}")
        digest = hashlib.sha256()
        while chunk := response.read(1024 * 1024):
            digest.update(chunk)
    if digest.digest() != expected:
        raise ValueError(f"Vercel bytes differ for {path.name}. Use a new build ID.")
    return True


def upload(path, expected):
    # Use only credentials scoped to the store that the production viewer reads.
    token = os.environ.get("BLOB_READ_WRITE_TOKEN", "")
    store = os.environ.get("BLOB_STORE_ID", "").removeprefix("store_")
    if store:
        if store != STORE or not os.environ.get("VERCEL_OIDC_TOKEN") or token or os.environ.get("VERCEL_BLOB_READ_WRITE_TOKEN"):
            raise ValueError("Expected only the houseconcept-assets store and its temporary Vercel identity.")
    elif not token.startswith(f"vercel_blob_rw_{STORE}_"):
        raise ValueError("Run with the houseconcept-publisher development environment.")
    from vercel.blob.sync import BlobError, put_blob

    data = path.read_bytes()
    if hashlib.sha256(data).digest() != expected:
        raise ValueError(f"Source changed during upload: {path.name}")
    try:
        result = put_blob(
            f"houseconcept/{path.name}", data, access="public", content_type=MIME,
            allow_overwrite=False, add_random_suffix=False,
        )
    except BlobError as error:
        raise ValueError(f"Upload failed for {path.name}. Check the store and retry.") from error
    if result.url != BASE + path.name:
        raise ValueError(f"Unexpected upload destination for {path.name}.")
    # A new object may take a few seconds to reach the public edge. Only
    # repeat the read, never overwrite an object or accept different bytes.
    for delay in (0, 1, 2, 4, 8, 16):
        time.sleep(delay)
        if verify(path, expected):
            return
    raise ValueError(f"Upload not yet verified for {path.name}. Retry the release.")


def prepare(directory, check_only):
    target = HERE / "manifest.json"
    if directory == HERE.parent or HERE.parent in directory.parents:
        raise ValueError("Keep the encrypted export outside the website checkout.")
    if f'data-asset-base="{BASE}"' not in (HERE / "index.html").read_text(encoding="utf-8"):
        raise ValueError("The site points at a different store.")
    original = target.read_bytes()
    candidate = (directory / "manifest.json").read_bytes()
    manifest = json.loads(candidate)
    current = json.loads(original)
    if current["build"] == manifest["build"] and current != manifest:
        raise ValueError("Changed manifests need a new build ID.")

    files = validate_export(directory, manifest)

    def transfer(path):
        if verify(path, files[path]):
            return
        if check_only:
            raise ValueError(f"Missing from Vercel: {path.name}")
        upload(path, files[path])

    with ThreadPoolExecutor(max_workers=4) as pool:
        for i, _ in enumerate(pool.map(transfer, files), 1):
            if i % 8 == 0:
                print(f"Verified {i}/{len(files)}", flush=True)
    print(f"Verified {len(files)} encrypted files for {manifest['build']} on Vercel.")
    if check_only or current == manifest:
        return

    # One local publisher at a time. Never expose a partially written manifest.
    pending = target.with_suffix(".json.pending")
    output = pending.open("xb")
    try:
        with output:
            if target.read_bytes() != original:
                raise ValueError("The local manifest changed during verification. Review it and retry.")
            output.write(candidate)
        os.replace(pending, target)
    except BaseException:
        pending.unlink(missing_ok=True)
        raise
    print("Ready to publish houseconcept/manifest.json.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path, help="Encrypted export directory outside this checkout")
    parser.add_argument("--check", action="store_true", help="Verify only, without uploading or editing")
    args = parser.parse_args()
    try:
        prepare(args.export.resolve(), args.check)
    except (OSError, ValueError, KeyError, TypeError, ImportError) as error:
        parser.exit(1, f"Release stopped: {error}\n")
