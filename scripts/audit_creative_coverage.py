#!/usr/bin/env python3
"""Read-only current creative coverage; preserve frozen v1 evidence and report misses."""
import argparse
from collections import Counter
import json
from pathlib import Path
import subprocess

if __package__:
    from . import audit_design_coverage as coverage
    from .search_catalog import ROOT, load_catalog, lookup_id, rank_entries
    from .recommend_design import recommend
else:
    import audit_design_coverage as coverage
    from search_catalog import ROOT, load_catalog, lookup_id, rank_entries
    from recommend_design import recommend

SPEC = ROOT / "docs/V17-CREATIVE-COVERAGE-PROBES.json"

def hit(row, scope):
    rank = row.get(scope + "_target_rank")
    return rank is not None and rank <= (3 if scope == "focused" else 5)

def summarize(observations, scopes):
    result = {}
    for scope in scopes:
        result[scope] = {
            "hits": sum(hit(row, scope) for row in observations),
            "total": len(observations),
            "by_form": {
                form: {"hits": sum(hit(row, scope) for row in observations if row["form"] == form),
                       "total": sum(row["form"] == form for row in observations)}
                for form in ("technical", "plain")
            },
            "misses": [{"case_id": row["case_id"], "form": row["form"],
                        "rank": row.get(scope + "_target_rank")}
                       for row in observations if not hit(row, scope)]
        }
    return result

def audit_mixed(case, entries):
    direct = [row["catalog_id"] for _, row in rank_entries(case["query"], entries, limit=5)]
    typed = [row["catalog_id"] for _, row in rank_entries(case["query"], entries, entry_type="example", limit=5)]
    results = []
    for decision in case["decisions"]:
        payload = recommend(case["query"], entries, decision=decision, platform=case["platform"], limit=3)
        ids = [row["catalog_id"] for row in payload["references"]]
        results.append({
            "decision": decision, "scope": payload["selection_scope"],
            "catalog_records_searched": payload["catalog_records_searched"],
            "task_signals": payload["task_signals"], "top3": ids,
            "group_hits": {key: sorted(set(ids) & set(targets)) for key, targets in case["relevance_groups"].items()}
        })
    union = {cid for result in results for cid in result["top3"]}
    return {**case, "broad_top5": direct, "example_top5": typed, "focused": results,
            "cross_focus_group_hits": {key: sorted(union & set(targets)) for key, targets in case["relevance_groups"].items()},
            "cross_focus_note": "Alternative diagnostic focuses; union is not a single runtime response and not additional lookup authority."}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", required=True, type=Path, help="New report file; never overwrite")
    parser.add_argument("--verify-refinement", action="store_true", help="Compare the declared metadata-only candidate and holdouts against its exact parent")
    args = parser.parse_args()
    rows = load_catalog()
    index = {r["catalog_id"]: r for r in rows}
    if len(index) != len(rows):
        raise ValueError("duplicate IDs")
    old = coverage.load_json(coverage.BASELINE)
    oldspec = coverage.load_json(coverage.SPEC)
    new = coverage.load_json(SPEC)
    current = coverage.audit(oldspec, rows, focused=True)
    cases = new["cases"]
    for case in cases:
        if index.get(case["target"], {}).get("entry_type") != case["entry_type"]:
            raise ValueError("Missing or mistyped target: " + case["target"])
    for case in new["mixed_cases"]:
        for targets in case["relevance_groups"].values():
            if not set(targets) <= set(index):
                raise ValueError("Unknown mixed target: " + case["id"])
    observations = [coverage.probe(case, form, rows, focused=True)
                    for case in cases for form in ("technical", "plain")]
    mixed = [audit_mixed(case, rows) for case in new["mixed_cases"]]
    baseline_by_key = {(row["case_id"], row["form"]): row for row in old["observations"]}
    changed_ranks = []
    for row in current["observations"]:
        previous = baseline_by_key[(row["case_id"], row["form"])]
        for scope in ("typed", "broad"):
            key = scope + "_target_rank"
            if previous[key] != row[key]:
                changed_ranks.append({"case_id": row["case_id"], "form": row["form"],
                                      "scope": scope, "before": previous[key], "after": row[key]})
    first_party = [r for r in rows if r["catalog_id"].startswith("praxis:")]
    unresolved = [{"source": r["catalog_id"], "target": target}
                  for r in rows for target in r.get("related_entry_ids", []) if target not in index]
    exact_hits = sum(lookup_id(r["catalog_id"], rows) is r for r in rows)
    git = lambda rev: subprocess.check_output(["git", "rev-parse", rev], cwd=ROOT, text=True).strip()
    summary = {
        "commit": git("HEAD"), "tree": git("HEAD^{tree}"),
        "production_count": len(rows), "exact_id_hits": exact_hits,
        "dataset_count": len(current["dataset_blobs"]),
        "type_counts": current["type_counts"], "evidence_counts": current["evidence_counts"],
        "source_counts": dict(sorted(Counter(r["source_repo"] for r in rows).items())),
        "first_party_count": len(first_party),
        "first_party_example_count": sum(r["entry_type"] == "example" for r in first_party),
        "baseline_probes": summarize(old["observations"], ("typed", "broad")),
        "current_original_probes": summarize(current["observations"], ("typed", "broad", "focused")),
        "new_creative_probes": summarize(observations, ("typed", "broad", "focused")),
        "changed_baseline_ranks": changed_ranks,
        "genre_delta": {key: current["genre_counts"][key] - old["genre_counts"][key] for key in old["genre_counts"]},
        "technique_delta": {key: current["technique_screen"][key]["count"] - old["technique_screen"][key]["count"] for key in old["technique_screen"]},
        "unresolved_relation_count": len(unresolved),
        "first_party_unresolved": [x for x in unresolved if x["source"].startswith("praxis:")],
        "mixed": [{"id": x["id"], "focused": x["focused"], "cross_focus_group_hits": x["cross_focus_group_hits"]} for x in mixed],
        "gap_observations": current["gap_observations"]
    }
    refinement_path = ROOT / "docs/V17-CREATIVE-VOCABULARY-REFINEMENT.json"
    holdout_report = []
    if args.verify_refinement:
        refinement = coverage.load_json(refinement_path)
        # Reconstruct the exact pre-refinement catalog using the pinned parent.
        # Ranker and recommendation functions are unchanged in this increment.
        parent = refinement["parent"]
        previous_rows = []
        for name in sorted(current["dataset_blobs"]):
            raw = subprocess.check_output(["git", "show", parent + ":catalog/entries/" + name], cwd=ROOT)
            previous_rows.extend(json.loads(raw))
        previous_index = {row["catalog_id"]: row for row in previous_rows}
        if set(previous_index) != set(index) or len(previous_rows) != len(rows):
            raise ValueError("Metadata-only refinement changed inventory")
        ledger = {item["catalog_id"]: item for item in refinement["changes"]}
        for cid, previous in previous_index.items():
            expected = dict(previous)
            if cid in ledger:
                expected["keywords"] = previous["keywords"] + ledger[cid]["added_keywords"]
            if index[cid] != expected:
                raise ValueError("Unapproved metadata delta: " + cid)
        for case in refinement["holdout"]:
            for query in case["queries"]:
                probe_case = {**case, "id": case["target"] + ":" + str(len(holdout_report)), "plain": query}
                holdout_report.append({"query": query, "target": case["target"],
                                       "before": coverage.probe(probe_case, "plain", previous_rows, focused=True),
                                       "after": coverage.probe(probe_case, "plain", rows, focused=True)})
        summary["holdout"] = {
            "before": summarize([item["before"] for item in holdout_report], ("typed", "broad", "focused")),
            "after": summarize([item["after"] for item in holdout_report], ("typed", "broad", "focused")),
            "count": len(holdout_report),
            "metadata_only_delta": "PASS",
            "parent": parent
        }
    report = {
        "holdout_observations": holdout_report,
        "version": 2, "summary": summary, "original_current_audit": current,
        "new_spec": new, "new_observations": observations, "mixed_observations": mixed,
        "unresolved_relations": unresolved,
        "first_party": [{"catalog_id": r["catalog_id"], "entry_type": r["entry_type"],
                         "source_ref": r["source_ref"], "related_entry_ids": r.get("related_entry_ids", [])} for r in first_party],
        "limits": ["Known targets are selected reference candidates, not exhaustive relevance judgments.",
                   "Focused baseline was not recorded historically; no historical focused improvement claim.",
                   "Lexical genre/technique counts overlap and do not prove implemented behavior.",
                   "No agent output, technology choice, asset rights or experiential quality qualification."]
    }
    with args.out.open("x", encoding="utf-8") as file:
        json.dump(report, file, ensure_ascii=True, indent=2)
        file.write("\n")
    print("CREATIVE_COVERAGE_SUMMARY=" + json.dumps(summary, ensure_ascii=True, separators=(",", ":")))

if __name__ == "__main__":
    main()
