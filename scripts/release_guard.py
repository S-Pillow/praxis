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
# Publication needs a decision by one of these accounts, recorded by GitHub for
# this exact workflow run. Creating a tag alone never publishes.
APPROVAL_ENVIRONMENT = "release"
APPROVERS = frozenset({"S-Pillow"})
WORKFLOW = ".github/workflows/release.yml"
POLICY_FILES = (WORKFLOW, ".github/workflows/sample-tests.yml", "scripts/release_guard.py", "scripts/package_plugins.py",
                "scripts/package_agent_skills.py", "scripts/package_distributions.py", "scripts/package_vscode.py")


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


def require_protected_environment():
    """Stop before any write when the owner gate is absent or weaker than declared."""
    env = api("environments/" + APPROVAL_ENVIRONMENT, absent_ok=True)
    require(env is not None, f"Environment '{APPROVAL_ENVIRONMENT}' is not configured; see docs/RELEASING.md")
    reviewers = [r for rule in env.get("protection_rules") or [] if rule.get("type") == "required_reviewers"
                 for r in rule.get("reviewers") or []]
    require(reviewers, f"Environment '{APPROVAL_ENVIRONMENT}' has no required reviewer")
    require(all(r.get("type") == "User" and r["reviewer"]["login"] in APPROVERS for r in reviewers),
            "Environment reviewers differ from the approved release accounts")


def require_run_approval(commit):
    """Accept only a decision recorded for this first attempt of this exact run."""
    run_id = os.environ.get("GITHUB_RUN_ID", "")
    require(re.fullmatch(r"[1-9][0-9]*", run_id), "Publication must run inside the release workflow")
    # Approval history belongs to the run, not to an attempt. A re-run would
    # rebuild artifacts under an earlier decision, so it needs a new run.
    require(os.environ.get("GITHUB_RUN_ATTEMPT") == "1", "A re-run cannot reuse an earlier approval; start a new run")
    run = api("actions/runs/" + run_id)
    require(str(run["id"]) == run_id and run["path"].split("@")[0] == WORKFLOW, "Not the release workflow")
    require(run["head_sha"] == commit, "Approved run is for a different commit")
    require(run.get("run_attempt") == 1, "Remote run attempt changed or is unknown")
    require(run["event"] in ("push", "workflow_dispatch"), "Unsupported release trigger")
    decisions = [d for d in api("actions/runs/" + run_id + "/approvals")
                 if any(e["name"] == APPROVAL_ENVIRONMENT for e in d.get("environments") or [])]
    require(decisions, "No recorded approval for this run")
    require(all(d["state"] == "approved" for d in decisions), "This run was not approved")
    who = {d["user"]["login"] for d in decisions}
    require(who <= APPROVERS and all(d["user"].get("type") == "User" for d in decisions),
            "Approval came from an account that cannot approve releases")
    return {"environment": APPROVAL_ENVIRONMENT, "approved_by": sorted(who), "workflow_run": run_id,
            "comments": [d["comment"] for d in decisions if d.get("comment")]}


def candidate(tag, linux, windows):
    """Exact source, artifacts and release policy that an approver is asked to accept."""
    a, b = assets(tag, linux), assets(tag, windows)
    require(a == b, "Cross-platform source identity differs")
    hashes, other = inventory(linux), inventory(windows)
    # Official VSIX ZIP metadata may vary by OS. Each payload was independently verified.
    vsix = f"Praxis_ForgeForward_{tag}.vsix"
    require(all(hashes[p] == other[p] for p in hashes if p not in (vsix, "SHA256SUMS.txt")),
            "Cross-platform deterministic assets differ")
    record = {"tag": tag, "source_commit": a["source_commit"], "source_tree": a["source_git_tree_sha1"],
              "linux_sha256": hashes, "windows_sha256": other,
              "policy_blobs": {p: git("rev-parse", "HEAD:" + p) for p in POLICY_FILES}}
    return record, hashlib.sha256(json.dumps(record, sort_keys=True).encode()).hexdigest()


def describe_candidate(tag, linux, windows):
    """Read-only step before the approval prompt."""
    record, identity = candidate(tag, linux, windows)
    lines = [f"## Release candidate {tag}", "", "Approving publishes exactly this and nothing else.", "",
             f"- Candidate: `{identity}`", f"- Commit: `{record['source_commit']}`", f"- Tree: `{record['source_tree']}`",
             "- Linux and Windows regression, repeat builds and package checks passed in this run",
             "- Every bundled sample passed its Chromium and Firefox tests in this run", "",
             "| Asset | SHA-256 |", "| --- | --- |"]
    lines += [f"| {name} | `{value}` |" for name, value in sorted(record["linux_sha256"].items())]
    for variable, text in (("GITHUB_STEP_SUMMARY", "\n".join(lines) + "\n"), ("GITHUB_OUTPUT", f"candidate={identity}\n")):
        if os.environ.get(variable):
            with open(os.environ[variable], "a", encoding="utf-8") as f:
                f.write(text)
    print("\n".join(lines))
    return identity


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
    require_protected_environment()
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


def draft_signature(release):
    """Compare stable draft and asset identities, not mutable download counts."""
    return {
        "release": {k: release.get(k) for k in
                    ("id", "tag_name", "target_commitish", "name", "body",
                     "draft", "prerelease", "published_at")},
        "assets": sorted(
            ({k: a.get(k) for k in ("id", "name", "size", "digest", "state", "updated_at")}
             for a in release["assets"]), key=lambda a: a["name"]),
    }


def verify_publication_boundary(tag, commit, tree, linux, windows, approved_candidate,
                                approval, verified_draft):
    """Repeat approval/source checks after readback, immediately before PATCH.

    This is not an atomic transaction with GitHub. A change after the last
    observation remains possible; never claim the API provides such a lock.
    """
    require(git("rev-parse", "HEAD") == commit and git("rev-parse", "HEAD^{tree}") == tree
            and git("rev-parse", "refs/tags/" + tag + "^{commit}") == commit,
            "Local source changed before publication")
    _, identity = candidate(tag, linux, windows)
    require(identity == approved_candidate, "Artifacts or release policy changed before publication")
    require_protected_environment()
    require(require_run_approval(commit) == approval, "Recorded approval changed before publication")
    require(api("git/ref/heads/main")["object"]["sha"] == commit,
            "Main changed before publication")
    ensure_tag(tag, commit)
    current = api("releases/" + str(verified_draft["id"]))
    require(current["draft"] is True and not current["prerelease"] and not current.get("published_at")
            and draft_signature(current) == draft_signature(verified_draft),
            "Verified draft or asset identity changed before publication")


def publish(tag, linux, windows, receipt, approved_candidate):
    commit, tree = preflight(tag)
    approval = require_run_approval(commit)
    shown, identity = candidate(tag, linux, windows)
    require(identity == approved_candidate, "Artifacts or release policy differ from the approved candidate")
    hashes, other = shown["linux_sha256"], shown["windows_sha256"]
    receipt.mkdir()
    record = {"tag": tag, "source_commit": commit, "source_tree": tree,
              "workflow_run": os.environ.get("GITHUB_RUN_ID"), "linux_sha256": hashes,
              "windows_sha256": other, "selected_platform": "Linux",
              "approval": approval, "approved_candidate": identity, "policy_blobs": shown["policy_blobs"],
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
    verified_draft = readback(tag, release, hashes, receipt / "draft-download", True)
    record["status"] = "draft_verified"
    save()
    try:
        verify_publication_boundary(tag, commit, tree, linux, windows, identity,
                                    approval, verified_draft)
    except (ValueError, OSError, KeyError, subprocess.CalledProcessError) as exc:
        record.update(status="publication_boundary_blocked", boundary_error=str(exc))
        save()
        raise
    record["publication_boundary_revalidated"] = True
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
    s = sub.add_parser("candidate")
    s.add_argument("tag")
    s.add_argument("linux", type=Path)
    s.add_argument("windows", type=Path)
    s = sub.add_parser("publish")
    s.add_argument("tag")
    s.add_argument("linux", type=Path)
    s.add_argument("windows", type=Path)
    s.add_argument("receipt", type=Path)
    s.add_argument("--approved-candidate", required=True, help="Identity shown before the approval prompt")
    a = p.parse_args()
    if a.action == "preflight":
        preflight(a.tag)
    elif a.action == "compare":
        compare(a.a, a.b)
    elif a.action == "assets":
        assets(a.tag, a.root)
    elif a.action == "candidate":
        describe_candidate(a.tag, a.linux, a.windows)
    else:
        publish(a.tag, a.linux, a.windows, a.receipt, a.approved_candidate)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError, subprocess.CalledProcessError) as exc:
        sys.exit("RELEASE STOP: " + str(exc))
