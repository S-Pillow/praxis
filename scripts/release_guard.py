"""Fail-closed release automation. Never move tags or replace releases."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from urllib.error import HTTPError
from urllib.request import Request, urlopen

try:
    from . import package_plugins as core
except ImportError:
    import package_plugins as core

REPO = "S-Pillow/praxis"
ROOT = core.ROOT


def require(condition, message):
    if not condition:
        raise ValueError(message)


def tag_version(tag):
    require(re.fullmatch(r"v(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)", tag), "Expected stable vMAJOR.MINOR.PATCH tag")
    return tag[1:]


def names(tag):
    v = tag_version(tag)
    return {
        f"Praxis_Claude_v{v}.plugin", f"Praxis_OpenAI_Plugin_v{v}.zip",
        f"Praxis_Cursor_Plugin_v{v}.zip", f"Praxis_Copilot_Plugin_v{v}.zip",
        f"Praxis_Copilot_Skill_v{v}.zip", f"Praxis_Agent_Skill_v{v}.zip",
        f"Praxis_ForgeForward_v{v}.vsix", "DISTRIBUTION-IDENTITY.json",
        "SHA256SUMS.txt",
    }


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def inventory(root):
    require(root.is_dir(), "Missing output directory")
    files = {}
    for p in root.rglob("*"):
        require(not p.is_symlink(), "Symlink in outputs")
        if p.is_file():
            files[p.relative_to(root).as_posix()] = digest(p)
    return files


def checksums(root):
    rows = {}
    for line in (root / "SHA256SUMS.txt").read_text(encoding="ascii").splitlines():
        if line.startswith("#"):
            continue
        h, sep, p = line.partition("  ")
        require(sep and re.fullmatch("[a-f0-9]{64}", h) and p not in rows, "Invalid or duplicate checksum row")
        core.safe_path(p)
        rows[p] = h
    require(rows == {p: h for p, h in inventory(root).items() if p != "SHA256SUMS.txt"}, "Checksum inventory mismatch")
    return rows


def compare(a, b):
    checksums(a)
    checksums(b)
    require(inventory(a) == inventory(b), "Non-deterministic rebuild")


def git(*args):
    return core.git(ROOT, *args).decode().strip()


def api(path, method="GET", data=None, absent_ok=False):
    token = os.environ["GH_TOKEN"]
    req = Request("https://api.github.com/repos/" + REPO + "/" + path,
                  data=None if data is None else json.dumps(data).encode(),
                  method=method,
                  headers={"Authorization": "Bearer " + token, "Accept": "application/vnd.github+json",
                           "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "Praxis release workflow",
                           "Content-Type": "application/json"})
    try:
        with urlopen(req, timeout=60) as r:
            return json.load(r)
    except HTTPError as e:
        if absent_ok and e.code == 404:
            return None
        raise


def ensure_tag(tag, commit):
    ref = api("git/ref/tags/" + tag)
    require(ref["object"]["type"] == "commit" and ref["object"]["sha"] == commit,
            "Remote lightweight tag must point to exact source commit")


def preflight(tag):
    v = tag_version(tag)
    require(os.environ.get("GITHUB_REPOSITORY") == REPO, "Wrong repository")
    commit, tree, source = core.snapshot(ROOT, "HEAD")
    require(core.source_version(source, require_cursor=True) == v, "Version parity failed")
    require(git("rev-parse", "refs/tags/" + tag + "^{commit}") == commit, "Tag/checkout mismatch")
    ensure_tag(tag, commit)
    main = api("git/ref/heads/main")["object"]["sha"]
    require(main == commit, "Release tag must point to current main HEAD")
    require(api("releases/tags/" + tag, absent_ok=True) is None, "Release already exists")
    # The tag lookup may omit drafts. Inspect authenticated release collection too.
    page = 1
    while True:
        releases = api(f"releases?per_page=100&page={page}")
        require(not any(r["tag_name"] == tag for r in releases), "Draft or published release already exists")
        if len(releases) < 100:
            break
        page += 1
    require("docs/releases/" + v + ".md" in source, "Missing versioned release record")
    for p in ("LICENSE", "NOTICE", "THIRD_PARTY_NOTICES.md"):
        require(p in source and source[p], "Missing license or notice")
    core.source_identity(source, commit, tree, v, "candidate")
    print("Preflight:", tag, commit, tree)
    return commit, tree


def assets(tag, root):
    require(set(inventory(root)) == names(tag), "Expected exactly nine release assets")
    checksums(root)
    ident = json.loads((root / "DISTRIBUTION-IDENTITY.json").read_text())
    require(ident["plugin_version"] == tag_version(tag) and ident["source_release"] == tag
            and ident["package_state"] == "tag-bound (publication not asserted)", "Invalid release identity")
    require(ident["source_commit"] == git("rev-parse", "HEAD")
            and ident["source_git_tree_sha1"] == git("rev-parse", "HEAD^{tree}"), "Wrong package source")
    return ident


def gh(*args):
    subprocess.run(["gh", *args, "--repo", REPO], check=True)


def readback(tag, release, expected, folder, draft):
    current = api("releases/" + str(release["id"]))
    require(current["id"] == release["id"] and current["tag_name"] == tag
            and current["draft"] is draft and not current["prerelease"], "Release status/identity mismatch")
    rows = current["assets"]
    require(len(rows) == len(expected) and {a["name"] for a in rows} == set(expected), "Remote asset inventory mismatch")
    # gh uses authenticated API downloads; do not depend on anonymous draft URLs.
    folder.mkdir()
    gh("release", "download", tag, "--dir", str(folder), "--pattern", "*")
    require(inventory(folder) == expected, "Downloaded bytes differ")
    require(all(a["size"] == (folder / a["name"]).stat().st_size for a in rows), "Remote asset size mismatch")
    return current


def publish(tag, linux, windows, receipt):
    commit, tree = preflight(tag)
    a, b = assets(tag, linux), assets(tag, windows)
    require(a == b, "Cross-platform source identity differs")
    hashes = inventory(linux)
    other = inventory(windows)
    # Official VSIX ZIP metadata may vary by OS. Each payload was independently verified.
    vsix = f"Praxis_ForgeForward_{tag}.vsix"
    require(all(hashes[p] == other[p] for p in hashes if p not in (vsix, "SHA256SUMS.txt")),
            "Cross-platform deterministic assets differ")
    receipt.mkdir()
    record = {"tag": tag, "source_commit": commit, "source_tree": tree,
              "workflow_run": os.environ.get("GITHUB_RUN_ID"), "linux_sha256": hashes,
              "windows_sha256": other, "selected_platform": "Linux",
              "status": "validated_before_draft"}
    def save():
        (receipt / "release-receipt.json").write_text(json.dumps(record, indent=2) + "\n")
    save()
    release = api("releases", "POST", {"tag_name": tag, "target_commitish": commit,
                  "name": "Praxis " + tag, "draft": True, "prerelease": False,
                  "body": (ROOT / "docs/releases" / (tag_version(tag) + ".md")).read_text(encoding="utf-8") +
                  "\n\nBuilt from exact tag " + tag + " (" + commit + "). See workflow run " +
                  os.environ.get("GITHUB_RUN_ID", "unknown") + " for validation. GitHub distribution only.\n"})
    record.update(status="draft_created", release_id=release["id"])
    save()
    gh("release", "upload", tag, *[str(linux / p) for p in sorted(hashes)])
    readback(tag, release, hashes, receipt / "draft-download", True)
    ensure_tag(tag, commit)
    record["status"] = "draft_verified"
    save()
    current = api("releases/" + str(release["id"]), "PATCH", {"draft": False})
    record["status"] = "published_pending_readback"
    save()
    final = readback(tag, current, hashes, receipt / "published-download", False)
    ensure_tag(tag, commit)
    require(final["published_at"], "Missing publication timestamp")
    record.update(status="published_verified", published_at=final["published_at"],
                  url=final["html_url"], assets=[{k: x[k] for k in ("id", "name", "size", "browser_download_url")} for x in final["assets"]])
    save()
    print(json.dumps(record, indent=2))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="action", required=True)
    s = sub.add_parser("preflight")
    s.add_argument("tag")
    s = sub.add_parser("compare")
    s.add_argument("a", type=Path)
    s.add_argument("b", type=Path)
    s = sub.add_parser("assets")
    s.add_argument("tag")
    s.add_argument("root", type=Path)
    s = sub.add_parser("publish")
    s.add_argument("tag")
    s.add_argument("linux", type=Path)
    s.add_argument("windows", type=Path)
    s.add_argument("receipt", type=Path)
    a = p.parse_args()
    if a.action == "preflight":
        preflight(a.tag)
    elif a.action == "compare":
        compare(a.a, a.b)
    elif a.action == "assets":
        assets(a.tag, a.root)
    else:
        publish(a.tag, a.linux, a.windows, a.receipt)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError, subprocess.CalledProcessError) as exc:
        sys.exit("RELEASE STOP: " + str(exc))
