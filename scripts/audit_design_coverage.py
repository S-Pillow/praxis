#!/usr/bin/env python3
"""Read-only diagnostic of inventory, vocabulary and representative discovery.

Uses the production retrieval functions. Known targets are preselected metadata
references, not exhaustive relevance judgments. Gap queries have no presumed
correct answer. No new retrieval engine, imports, or release qualification.
"""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re

if __package__:
    from .search_catalog import ROOT, load_catalog, rank_entries
    from .recommend_design import recommend
else:
    from search_catalog import ROOT, load_catalog, rank_entries
    from recommend_design import recommend

RESEARCH = ROOT / "research/v17-design-vocabulary"
SPEC = RESEARCH / "coverage-probes-v1.json"
BASELINE = RESEARCH / "coverage-baseline-v1.json"
COMPARE_FIELDS = (
    "dataset_blobs", "production_count", "type_counts", "evidence_counts",
    "specialist_use_counts", "composition_inventory", "genre_counts",
    "unclassified_compositions", "technique_screen_population",
    "technique_screen", "observations", "gap_observations",
)


def load_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def dataset_blobs(root=ROOT):
    result = {}
    for path in sorted((root / "catalog/entries").glob("*.json")):
        if path.name == "starter.json":
            continue
        data = path.read_bytes()
        result[path.name] = hashlib.sha1(
            f"blob {len(data)}\0".encode("ascii") + data).hexdigest()
    return result


def labels(entry, patterns):
    haystack = " ".join([entry["catalog_id"].split(":")[-1],
                         entry["original_name"], entry["description"],
                         *entry["keywords"]])
    return [name for name, pattern in patterns.items()
            if re.search(pattern, haystack, re.IGNORECASE | re.ASCII)]


def counts(rows, field):
    return dict(sorted(Counter(row[field] for row in rows).items()))


def position(ids, target):
    return ids.index(target) + 1 if target in ids else None


def probe(case, form, entries, focused=False):
    query = case[form]
    target = case["target"]
    # All results are considered to record the target's true position.
    typed = [row["catalog_id"] for _, row in rank_entries(
        query, entries, limit=len(entries), entry_type=case["entry_type"])]
    broad = [row["catalog_id"] for _, row in rank_entries(
        query, entries, limit=len(entries))]
    result = {"case_id": case["id"], "form": form,
              "typed_top5": typed[:5], "typed_target_rank": position(typed, target),
              "broad_top5": broad[:5], "broad_target_rank": position(broad, target)}
    if focused:
        rec = recommend(query, entries, decision=case["decision"], limit=3)
        ids = [row["catalog_id"] for row in rec["references"]]
        result["focused_top3"] = ids
        result["focused_target_rank"] = position(ids, target)
        result["focused_scope"] = rec["selection_scope"]
    return result


def gap_probe(case, entries, focused=False):
    result = {"case_id": case["id"],
              "typed_top5": [row["catalog_id"] for _, row in rank_entries(
                  case["query"], entries, entry_type=case["entry_type"], limit=5)],
              "broad_top5": [row["catalog_id"] for _, row in rank_entries(
                  case["query"], entries, limit=5)]}
    if focused:
        rec = recommend(case["query"], entries, decision=case["decision"], limit=3)
        result["focused_top3"] = [row["catalog_id"] for row in rec["references"]]
        result["focused_scope"] = rec["selection_scope"]
    return result


def audit(spec, entries, root=ROOT, focused=False):
    index = {row["catalog_id"]: row for row in entries}
    if len(index) != len(entries):
        raise ValueError("Duplicate catalog identity")
    for case in spec["cases"]:
        if index.get(case["target"], {}).get("entry_type") != case["entry_type"]:
            raise ValueError("Missing or mistyped target: " + case["target"])
    compositions = [
        {"catalog_id": row["catalog_id"], "entry_type": row["entry_type"],
         "genres": labels(row, spec["genre_patterns"]),
         "techniques": labels(row, spec["technique_patterns"])}
        for row in sorted(entries, key=lambda e: e["catalog_id"])
        if row["entry_type"] in ("template", "example")
    ]
    # Font families and individual icon/system inventories inflate topical
    # counts with incidental matches; they remain in all retrieval probes.
    creative = [row for row in entries if row["entry_type"] != "font_family"
                and not row["catalog_id"].startswith(("uupm:phosphor-icon:", "uupm:icons:"))]
    screen = {}
    for name, pattern in spec["technique_patterns"].items():
        hits = [row for row in creative if labels(row, {name: pattern})]
        screen[name] = {"count": len(hits), "by_type": counts(hits, "entry_type"),
                        "catalog_ids": sorted(row["catalog_id"] for row in hits)}
    return {
        "version": 1,
        "method": "Production Python direct search; optional agent-selected focus, unspecified platform. Diagnostic, not semantic acceptance.",
        "dataset_blobs": dataset_blobs(root),
        "production_count": len(entries),
        "type_counts": counts(entries, "entry_type"),
        "evidence_counts": counts(entries, "evidence_status"),
        "specialist_use_counts": counts(entries, "specialist_use"),
        "composition_inventory": compositions,
        "genre_counts": {name: sum(name in row["genres"] for row in compositions)
                         for name in spec["genre_patterns"]},
        "unclassified_compositions": [row["catalog_id"] for row in compositions if not row["genres"]],
        "technique_screen_population": len(creative),
        "technique_screen": screen,
        "observations": [probe(case, form, entries, focused)
                         for case in spec["cases"] for form in ("technical", "plain")],
        "gap_observations": [gap_probe(case, entries, focused) for case in spec["gap_cases"]],
    }


def baseline_differences(actual, baseline):
    """Compare the exact direct-search snapshot, never silently rewrite it."""
    return [field for field in COMPARE_FIELDS if actual.get(field) != baseline.get(field)]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--focused", action="store_true",
                        help="Also evaluate decision-focused recommendations (limit 3)")
    parser.add_argument("--verify-baseline", action="store_true",
                        help="Require exact agreement with the pinned direct-search baseline")
    args = parser.parse_args()
    if args.focused and args.verify_baseline:
        parser.error("Baseline covers direct search only; run focused diagnostics separately")
    report = audit(load_json(SPEC), load_catalog(), focused=args.focused)
    print(json.dumps(report, ensure_ascii=True, indent=2))
    if args.verify_baseline:
        differences = baseline_differences(report, load_json(BASELINE))
        if differences:
            parser.exit(1, "Baseline differences: " + ", ".join(differences) + "\n")


if __name__ == "__main__":
    main()
