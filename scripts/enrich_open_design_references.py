"""Enrich source-path inventory with exact upstream descriptions (no binary assets).

Uses a pinned local checkout of feimacode/open-design-agent-kit. Does not copy
HTML demo bodies, images, fonts, screenshots, scripts, or sample binary assets.
"""
import argparse
import hashlib
import json
import pathlib
import re
import subprocess

EXPECTED = "1b3832c3452720f028a96b1bdab805ecc1aa3213"
ROOT = pathlib.Path(__file__).resolve().parents[1]
GROUPS = {
    "templates": ("catalog/entries/open-design-templates.json", 114),
    "examples": ("catalog/entries/open-design-examples.json", 193),
    "skills": ("catalog/entries/open-design-skills.json", 197),
}

# This is a deliberately small metadata extractor, not a general YAML parser.
# Both literal and folded blocks become searchable, whitespace-normalized prose.
BLOCK_SCALAR = re.compile(r"[|>](?:[1-9][+-]?|[+-][1-9]?)?[ \t]*(?:#.*)?\Z")


def split_frontmatter(text):
    match = re.match(r"\A---[ \t]*\r?\n(.*?)\r?\n---[ \t]*(?:\r?\n|\Z)", text, re.S)
    return (match.group(1), text[match.end():]) if match else ("", text)


def frontmatter_scalar(front, field):
    """Return (original header, normalized value) for a top-level scalar."""
    lines = front.splitlines()
    for i, line in enumerate(lines):
        found = re.fullmatch(rf"{re.escape(field)}:[ \t]*(.*)", line)
        if not found:
            continue
        raw = found.group(1).strip()
        if BLOCK_SCALAR.fullmatch(raw):
            block = []
            for continuation in lines[i + 1:]:
                if continuation.strip() and not continuation.startswith(" "):
                    break
                block.append(continuation)
            return raw, re.sub(r"\s+", " ", "\n".join(block)).strip()
        return raw, raw.strip('"').strip("'")
    return "", ""


def parse_skill(text):
    front, body = split_frontmatter(text)
    fields = {}
    for field in ("name", "description"):
        _, value = frontmatter_scalar(front, field)
        if value:
            fields[field] = value
    paras = [re.sub(r"\s+", " ", p).strip() for p in re.split(r"\n\s*\n", body)]
    for para in paras:
        if para and not para.startswith(("#", "`", "---", "|", "![", "<")) and len(para) >= 25:
            fields.setdefault("description", para[:900])
            break
    return fields

def plan_description_recovery(rows, group, read_source):
    """Preview only lost block descriptions, without changing any record fields.

    read_source receives a validated relative path and must return pinned bytes.
    An unresolved marker is reported rather than replaced with body instructions.
    """
    subdir = {"templates": "design-templates", "skills": "skills"}[group]
    prefix = ("packages", "content", "assets", "open-design", subdir)
    recoveries, unresolved = [], []
    for e in rows:
        old = e["description"]
        if not BLOCK_SCALAR.fullmatch(old.strip()):
            continue
        if (e["source_repo"] != "feimacode/open-design-agent-kit"
                or e["source_ref"] != EXPECTED):
            raise ValueError(f"Unpinned entry {e['catalog_id']}")
        relative = pathlib.PurePosixPath(e["source_path_or_key"])
        if (relative.is_absolute() or ".." in relative.parts
                or relative.parts[:5] != prefix or relative.name != "SKILL.md"):
            raise ValueError(f"Unexpected source path {relative}")
        raw = read_source(relative)
        blob = hashlib.sha1(f"blob {len(raw)}\0".encode("ascii") + raw).hexdigest()
        front, _ = split_frontmatter(raw.decode("utf-8"))
        header, value = frontmatter_scalar(front, "description")
        evidence = {"catalog_id": e["catalog_id"], "source_path": str(relative),
                    "source_blob_sha1": blob, "old_description": old}
        if (not BLOCK_SCALAR.fullmatch(header) or header[0] != old.strip()[0]
                or not value or BLOCK_SCALAR.fullmatch(value)):
            unresolved.append(evidence)
            continue
        recoveries.append({**evidence, "recovered_description": value})
    return {"records_examined": len(rows), "recoveries": recoveries,
            "unresolved": unresolved}


def preview_descriptions(root):
    """Generate a read-only recovery manifest from exact Git blobs, not dirty files."""
    result = {"upstream_commit": EXPECTED, "groups": {}}
    for group in ("templates", "skills"):
        local_path, expected_count = GROUPS[group]
        raw = (ROOT / local_path).read_bytes()
        rows = json.loads(raw)
        if len(rows) != expected_count:
            raise SystemExit(f"{group}: expected {expected_count}, found {len(rows)}")
        def read_source(relative):
            return subprocess.check_output(["git", "-C", str(root), "show",
                                            f"{EXPECTED}:{relative}"])
        plan = plan_description_recovery(rows, group, read_source)
        result["groups"][group] = {"catalog_path": local_path,
                                   "catalog_sha256": hashlib.sha256(raw).hexdigest(), **plan}
    return result


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--upstream-root", type=pathlib.Path, required=True)
    ap.add_argument("--preview-descriptions", action="store_true",
                    help="Print a pinned, read-only recovery manifest; do not edit catalog files")
    args = ap.parse_args()
    root = args.upstream_root.resolve()
    actual = subprocess.check_output(["git", "-C", str(root), "rev-parse", "HEAD"], text=True).strip()
    if actual != EXPECTED:
        raise SystemExit(f"Incorrect upstream commit {actual}; expected {EXPECTED}")
    if args.preview_descriptions:
        report = preview_descriptions(root)
        print(json.dumps(report, ensure_ascii=True, indent=2))
        if any(group["unresolved"] for group in report["groups"].values()):
            raise SystemExit(1)
        return
    total = 0
    for group, (local_path, expected_count) in GROUPS.items():
        dest = ROOT / local_path
        rows = json.loads(dest.read_text(encoding="utf-8"))
        if len(rows) != expected_count:
            raise SystemExit(f"{group}: expected {expected_count}, found {len(rows)}")
        for e in rows:
            if e["source_ref"] != EXPECTED:
                raise SystemExit(f"Unpinned entry {e['catalog_id']}")
            relative = pathlib.PurePosixPath(e["source_path_or_key"])
            if relative.is_absolute() or ".." in relative.parts:
                raise SystemExit(f"Unsafe source path {relative}")
            path = (root / str(relative)).resolve()
            if not path.is_relative_to(root) or not path.is_file():
                raise SystemExit(f"Missing upstream source {relative}")
            if group == "examples":
                source = json.loads(path.read_text(encoding="utf-8"))
                e["original_name"] = source.get("title") or source.get("name") or e["original_name"]
                q = source.get("od", {}).get("useCase", {}).get("query", {})
                example = (q.get("en", "") if isinstance(q, dict) else "") or ""
                e["description"] = source.get("description") or example or e["original_name"]
                e["preview_reference"] = (
                    f"https://github.com/feimacode/open-design-agent-kit/blob/{EXPECTED}/"
                    f"{str(relative.parent)}/example.html"
                ) if (path.parent / "example.html").exists() else None
                e["review_notes"] = "Pinned open-design.json read; example is reference only, no HTML/assets copied. Embedded third-party assets remain unreviewed."
            else:
                skill = parse_skill(path.read_text(encoding="utf-8"))
                e["original_name"] = skill.get("name") or e["original_name"]
                e["description"] = skill.get("description") or e["original_name"]
                e["review_notes"] = "Pinned SKILL.md description extracted; skill code, dependent scripts, demos and media NOT bundled; not a runnable AIPF specialist."
            e["normalized_name"] = e["original_name"]
            e["evidence_status"] = "source_inspected"
            e["compatibility_restrictions"] = [
                c for c in e.get("compatibility_restrictions", [])
                if c != "Source detail not yet extracted"
            ]
            e["redistribution_status"] = "reference_only"
            total += 1
        dest.write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        print(f"{group}: enriched {len(rows)}")
    print(f"Source descriptions enriched: {total}, upstream={actual}")

if __name__ == "__main__":
    main()
