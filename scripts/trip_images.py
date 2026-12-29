"""Validate, serve locally, or upload a travel-journal export."""
import argparse
import hashlib
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import signal
import subprocess
import sys
import tempfile
from urllib.request import urlopen

from PIL import Image

TOOLS = Path(__file__).resolve().parents[1] / ".github/skills/travel-journal/scripts"
sys.path.insert(0, str(TOOLS))
from check_layout import check, read_json

SUBSCRIPTION = "a0adf30d-bf1c-4bff-9a92-b6d937d0154f"
GROUP, ACCOUNT, CONTAINER = "junjieweb", "junjieblob", "images"
BASE = f"https://{ACCOUNT}.blob.core.windows.net/{CONTAINER}"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def stage(workspace, slug, root):
    """Snapshot only verified bytes so later edits cannot change an in-flight upload."""
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
        raise ValueError("invalid trip slug")
    raw = (workspace / "selection.json").read_bytes()
    selection = json.loads(raw)
    assets = read_json(workspace / "assets.json")
    metadata = read_json(workspace / "metadata.json")
    document = read_json(workspace / "content.json")
    if document["slug"] != slug:
        raise ValueError("slug differs from content.json")
    errors = check(selection, metadata, document, assets)
    if errors:
        raise ValueError("\n".join(errors))
    if assets["selectionSha256"] != sha(raw) or assets["revision"] != selection["revision"]:
        raise ValueError("stale selection, re-export assets")
    if any(image.get("thumbnailFilename") for image in document["images"]):
        raise ValueError("this export supports full derivatives only, no separate thumbnails")
    sources = {item["id"]: item for item in metadata["files"]}
    directory = root / slug
    directory.mkdir()
    files = {}
    for item in assets["images"]:
        photo_id = item["photoId"]
        filename = f"{photo_id}.webp"
        path = workspace / "web" / filename
        if (item["filename"] != filename or item["webPath"] != f"web/{filename}"
                or path.is_symlink() or path.parent.is_symlink()
                or sources[photo_id]["sha256"] != item["sourceSha256"]):
            raise ValueError(f"unsafe or stale asset: {photo_id}")
        data = path.read_bytes()
        if sha(data) != item["sha256"]:
            raise ValueError(f"hash mismatch: {filename}")
        target = directory / filename
        target.write_bytes(data)
        with Image.open(target) as image:
            if (image.format != "WEBP" or image.is_animated or image.info.keys() & {"exif", "xmp", "icc_profile"}
                    or image.size != (item["width"], item["height"])):
                raise ValueError(f"invalid WebP, metadata or dimensions: {filename}")
            image.load()
        files[target] = item["sha256"]
    return files


def azure(*args):
    result = subprocess.run(["az", *args, "--subscription", SUBSCRIPTION,
                             "--only-show-errors", "--output", "json"],
                            capture_output=True, text=True, timeout=180)
    if result.returncode:
        raise ValueError(f"Azure command failed: {' '.join(args[:3])} (exit {result.returncode})")
    return json.loads(result.stdout)


def verify(url, expected):
    with urlopen(url, timeout=30) as response:
        if response.status != 200 or response.geturl() != url or sha(response.read()) != expected:
            raise ValueError(f"public image mismatch: {url}")


def upload(slug, files):
    account = azure("storage", "account", "show", "--name", ACCOUNT, "--resource-group", GROUP)
    expected = f"/subscriptions/{SUBSCRIPTION}/resourceGroups/{GROUP}/providers/Microsoft.Storage/storageAccounts/{ACCOUNT}"
    if account["id"].lower() != expected.lower() or account["primaryEndpoints"]["blob"].rstrip("/") != BASE.rsplit("/", 1)[0]:
        raise ValueError("unexpected storage account or endpoint")
    pending = []
    # Resolve conflicts for the entire batch before the first write.
    for path, digest in files.items():
        name = f"travel/{slug}/{path.name}"
        args = ["--account-name", ACCOUNT, "--container-name", CONTAINER,
                "--auth-mode", "login", "--name", name]
        exists = azure("storage", "blob", "exists", *args)["exists"]
        url = f"{BASE}/{name}"
        if exists is True:
            verify(url, digest)
            print(f"Verified existing {url}")
        elif exists is False:
            pending.append((path, args, url, digest))
        else:
            raise ValueError(f"indeterminate blob lookup: {name}")
    for path, args, url, digest in pending:
        azure("storage", "blob", "upload", *args, "--file", str(path), "--overwrite", "false",
              "--if-none-match", "*", "--content-type", "image/webp",
              "--content-cache-control", "public, max-age=2592000")
        verify(url, digest)
        print(f"Uploaded and verified {url}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("slug")
    parser.add_argument("workspace", type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--upload", action="store_true", help="publish verified WebPs to PUBLIC Blob storage")
    mode.add_argument("--serve", action="store_true", help="serve only verified WebPs on loopback")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="trip-images-") as temp:
        files = stage(args.workspace, args.slug, Path(temp))
        print(f"Validated {len(files)} files for {BASE}/travel/{args.slug}/", flush=True)
        if args.upload:
            upload(args.slug, files)
        elif args.serve:
            signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))
            handler = partial(SimpleHTTPRequestHandler, directory=temp)
            with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
                print(f"http://127.0.0.1:{server.server_port}", flush=True)
                server.serve_forever()
        else:
            print("Local check only. No Azure requests.")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, TypeError, OSError, KeyError, subprocess.TimeoutExpired) as error:
        sys.exit(f"Image check failed: {error}")
