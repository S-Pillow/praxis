#!/usr/bin/env python3
"""Mechanical framework projection audit. Does not interpret governance.

Optionally supply the owner-pinned Word source to reproduce the established
Pandoc extraction. No repository writes, locator inference or runtime gating.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys

try:
    from . import framework_delivery as d
except ImportError:
    import framework_delivery as d

ROOT = Path(__file__).resolve().parents[1]


def sha(data):
    return hashlib.sha256(data).hexdigest()


def require(ok, message):
    if not ok:
        raise ValueError(message)


def verify_index(canonical, index, distribution):
    """Verify complete partitions, exact views, labels and navigation refs."""
    lines = canonical.splitlines(keepends=True)
    require(len(lines) == index["line_count"], "Line count mismatch")
    require(sha(canonical) == index["projection_sha256"], "Projection digest mismatch")
    require((index["framework_version"], index["canonical_docx_sha256"],
             index["projection_sha256"]) ==
            (distribution["framework_version"], distribution["source_sha256"],
             distribution["projection_full_markdown_sha256"]), "Manifest identity mismatch")
    def part(record):
        a, b = record["first_line"], record["last_line"]
        require(type(a) is int and type(b) is int and 1 <= a <= b <= len(lines), "Range out of bounds")
        data = b"".join(lines[a-1:b])
        require(len(data) == record["bytes"] and sha(data) == record["sha256"], "Range identity mismatch")
        return data
    expected = []
    last = 0
    for name, record in index["partitions"].items():
        require(record["first_line"] == last+1, "Partition gap or overlap")
        part(record)
        require(record["path"] == name+".md", "Partition path mismatch")
        expected.append({k:record[k] for k in ("path","first_line","last_line","sha256")})
        last = record["last_line"]
    require(last == len(lines) and expected == distribution["files"], "Incomplete or inconsistent partition inventory")
    for name, record in index["views"].items():
        data = part(record)
        if "/row/" in name:
            label = name.split("/row/",1)[1]
            require(record["first_line"] == record["last_line"] and
                    data.decode("utf-8").split("|")[1].strip() == label, "Table-row locator mismatch")
    names = set(index["views"]) | set(index["partitions"])
    for step, refs in index["entry_navigation_links"].items():
        require(set(refs) <= names, "Unknown navigation reference: "+step)
    return {"partitions":len(expected),"views":len(index["views"]),"line_count":len(lines)}


def audit(root, docx=None, prior=None):
    root = Path(root).resolve(strict=True)
    p = root/"references"
    canonical = (p/"canonical.md").read_bytes()
    raw_index = (p/"manifest.json").read_bytes()
    raw_dist = (root/"projection-manifest.json").read_bytes()
    idx, dist = json.loads(raw_index), json.loads(raw_dist)
    require(d.Projection.load(p).mode == "selective-verified", "Current projection or partitions unavailable")
    require(sha(raw_index) == d.MANIFEST_SHA, "Current index pin mismatch")
    require(dist["source_sha256"] == d.SOURCE_SHA and dist["framework_version"] == d.VERSION, "Current source pin mismatch")
    counts = verify_index(canonical, idx, dist)
    report = {**counts,"framework_version":d.VERSION,"source_sha256":d.SOURCE_SHA,
              "projection_sha256":sha(canonical),"index_sha256":sha(raw_index),
              "distribution_manifest_sha256":sha(raw_dist),"docx_verified_here":False,
              "semantic_or_agent_qualification":False}
    if docx is not None:
        docx = Path(docx).resolve(strict=True)
        require(sha(docx.read_bytes()) == d.SOURCE_SHA, "Supplied canonical DOCX hash mismatch")
        extracted = subprocess.check_output(["pandoc","-f","docx","-t","gfm","--wrap=none",str(docx)])
        require(extracted == canonical, "Pandoc extraction differs from pinned projection")
        report["docx_verified_here"] = True
        report["pandoc_version"] = subprocess.check_output(["pandoc","--version"]).decode().splitlines()[0]
    if prior is not None:
        import difflib
        old = Path(prior).read_bytes()
        report["prior_projection_sha256"] = sha(old)
        report["changed_line_ranges"] = [
            {"operation":op,"prior":[a+1,b],"current":[c+1,e]}
            for op,a,b,c,e in difflib.SequenceMatcher(None,old.splitlines(),canonical.splitlines(),autojunk=False).get_opcodes()
            if op!="equal"]
    return report


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--framework",type=Path,default=ROOT/"framework")
    ap.add_argument("--docx",type=Path,help="Exact owner-supplied source, optional; requires Pandoc")
    ap.add_argument("--prior",type=Path,help="Optional previous exact Markdown; report changed ranges, not semantics")
    a=ap.parse_args()
    try:
        print(json.dumps(audit(a.framework,a.docx,a.prior),indent=2))
    except (ValueError,OSError,KeyError,IndexError,subprocess.CalledProcessError) as e:
        print("PROJECTION AUDIT BLOCKED: "+str(e),file=sys.stderr)
        return 2
    return 0

if __name__=="__main__":
    raise SystemExit(main())
