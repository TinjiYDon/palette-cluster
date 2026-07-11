#!/usr/bin/env python3
"""Push local tree to GitHub via API (when git HTTPS to github.com is blocked)."""
from __future__ import annotations

import base64
import json
import os
import subprocess
import sys
from pathlib import Path

OWNER = "TinjiYDon"
REPO = "palette-cluster"
ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {".git", "node_modules", ".local"}
COMMIT_MSG = (
    "feat: publish Palette Cluster at repository root for GitHub Pages\n\n"
    "Flatten project so index.html is at repo root; keep detailed README "
    "and usage tutorial."
)


def gh_api(method: str, path: str, payload: dict | None = None) -> dict:
    cmd = ["gh", "api", "-X", method, path, "--input", "-"]
    raw = json.dumps(payload or {})
    proc = subprocess.run(cmd, input=raw.encode("utf-8"), capture_output=True)
    if proc.returncode != 0:
        sys.stderr.write(proc.stderr.decode("utf-8", errors="replace"))
        sys.stderr.write(proc.stdout.decode("utf-8", errors="replace"))
        raise RuntimeError(f"gh api failed: {method} {path}")
    out = proc.stdout.decode("utf-8", errors="replace").strip()
    return json.loads(out) if out else {}


def get_json(path: str) -> dict:
    proc = subprocess.run(["gh", "api", path], capture_output=True)
    if proc.returncode != 0:
        sys.stderr.write(proc.stderr.decode("utf-8", errors="replace"))
        raise RuntimeError(f"gh api failed: GET {path}")
    return json.loads(proc.stdout.decode("utf-8"))


def iter_files(root: Path):
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for name in filenames:
            p = Path(dirpath) / name
            rel = p.relative_to(root).as_posix()
            yield p, rel


def create_blob(data: bytes) -> str:
    b64 = base64.b64encode(data).decode("ascii")
    res = gh_api(
        "POST",
        f"repos/{OWNER}/{REPO}/git/blobs",
        {"content": b64, "encoding": "base64"},
    )
    return res["sha"]


def main() -> int:
    parent = get_json(f"repos/{OWNER}/{REPO}/git/ref/heads/main")["object"]["sha"]
    print("parent", parent)

    files = list(iter_files(ROOT))
    print(f"uploading {len(files)} files via api.github.com ...")
    entries = []
    for i, (path, rel) in enumerate(files, 1):
        data = path.read_bytes()
        sha = create_blob(data)
        entries.append({"path": rel, "mode": "100644", "type": "blob", "sha": sha})
        print(f"  [{i}/{len(files)}] blob {rel} ({len(data)} bytes)")

    tree = gh_api(
        "POST",
        f"repos/{OWNER}/{REPO}/git/trees",
        {"tree": entries},
    )
    tree_sha = tree["sha"]
    print("tree", tree_sha)

    commit = gh_api(
        "POST",
        f"repos/{OWNER}/{REPO}/git/commits",
        {
            "message": COMMIT_MSG,
            "tree": tree_sha,
            "parents": [parent],
        },
    )
    commit_sha = commit["sha"]
    print("commit", commit_sha)

    gh_api(
        "PATCH",
        f"repos/{OWNER}/{REPO}/git/refs/heads/main",
        {"sha": commit_sha, "force": True},
    )
    print("updated refs/heads/main")

    try:
        get_json(f"repos/{OWNER}/{REPO}/pages")
        print("pages already configured")
    except RuntimeError:
        try:
            gh_api(
                "POST",
                f"repos/{OWNER}/{REPO}/pages",
                {"build_type": "legacy", "source": {"branch": "main", "path": "/"}},
            )
            print("pages enabled")
        except RuntimeError as exc:
            print("pages enable note:", exc)

    print(f"done: https://github.com/{OWNER}/{REPO}")
    print(f"pages: https://{OWNER.lower()}.github.io/{REPO}/")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
