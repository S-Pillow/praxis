#!/usr/bin/env python3
"""Read-only score diagnosis and complementary selection experiment.

Production recommendation eligibility and ranking are captured without changing
their behavior. Trial selections are diagnostic IDs, never runtime approvals.
"""
import argparse
import json
import re
import subprocess
from pathlib import Path
from unittest.mock import patch
from collections import Counter

from search_catalog import ROOT, load_catalog, rank_entries, terms
import recommend_design as runtime
import types

# Keep the experiment's comparator frozen even after the runtime adopts it.
BASELINE_RECOMMENDER = "921b34bce80ba3d1c9280c56f515fc6f7ead72bb"
rd = types.ModuleType("baseline_recommend_design")
rd.__file__ = str(ROOT / "scripts/recommend_design.py")
exec(compile(subprocess.check_output(
    ["git", "show", BASELINE_RECOMMENDER + ":scripts/recommend_design.py"], cwd=ROOT),
    rd.__file__, "exec"), rd.__dict__)

def load(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))

def read_parent(ref):
    rows = []
    names = sorted((ROOT / "catalog/entries").glob("*.json"))
    for path in names:
        if path.name != "starter.json":
            rows.extend(json.loads(subprocess.check_output(
                ["git", "show", ref + ":catalog/entries/" + path.name], cwd=ROOT)))
    return rows

def capture(query, rows, decision, platform=None):
    capture_data = {}
    def traced(q, pool, limit=5, **kwargs):
        ranked = rank_entries(q, pool, limit=len(pool), **kwargs)
        capture_data.update(query=q, pool=pool, fields=kwargs.get("fields"),
                            ranked=ranked)
        return ranked[:limit]
    with patch.object(rd, "rank_entries", traced):
        result = rd.recommend(query, rows, decision=decision, platform=platform)
    ids = [r["catalog_id"] for r in result["references"]]
    return result, ids, capture_data

def trial(query, result, ids, data):
    # Experimental policy only. Retain existing results and fill an empty slot
    # only for a distinct, well-supported clause with no comparably strong
    # representation among the current selections. No constraint bypass.
    if result["selection_scope"] != "decision_focused" or not data or len(ids) >= 3:
        return ids, []
    if result["decision"] not in {"composition", "graphics", "motion", "interaction"}:
        return ids, []
    # Explicit exclusions/preservation are not interpreted as additional intents.
    signals = rd.analyse_task(query)
    if signals["prohibited"] or signals["preserved"]:
        return ids, []
    words = set(data["query"].split())
    clauses = []
    for part in re.split(r"[,;]|\b(?:and|with|where|while)\b", query, flags=re.I):
        q = list(dict.fromkeys(w for w in rd.query_terms(part, signals) if w in words))
        if len(q) >= 2:
            clauses.append(q)
    if len(clauses) < 2:
        return ids, []
    chosen = list(ids)
    explanation = []
    # Clause-specific BM25 over the same eligible pool, no additional external lookup.
    for q in clauses:
        if len(chosen) >= 3:
            break
        ranked = rank_entries(" ".join(q), data["pool"], limit=len(data["pool"]), fields=data["fields"])
        if not ranked:
            continue
        scores = {row["catalog_id"]: score for score, row in ranked}
        best, entry = ranked[0]
        cid = entry["catalog_id"]
        matched = sorted(set(q) & set(data["fields"](entry)))
        incumbent = max((scores.get(x, 0) for x in chosen), default=0)
        # A candidate must substantively match its own clause, and improve on
        # every existing selection for that clause. Do not fill weak slots.
        qualifies = len(matched) >= 2 and len(matched) >= 0.5 * len(q) and incumbent < 0.5 * best
        explanation.append({"clause": q, "best": cid, "score": best,
                            "matched": matched, "incumbent_score": incumbent, "qualifies": qualifies})
        if qualifies and cid not in chosen:
            chosen.append(cid)
    # Residual coverage pass: a strong full-query candidate can bridge
    # clause boundaries, but must contribute at least two new query terms.
    # Keep all already selected references; do not force a full shortlist.
    if len(chosen) < 3:
        full_ranked = data["ranked"]
        top_score = full_ranked[0][0] if full_ranked else 0
        by_id = {row["catalog_id"]: row for _, row in full_ranked}
        for score, entry in full_ranked:
            if len(chosen) >= 3 or score < top_score / 3:
                break
            cid = entry["catalog_id"]
            if cid in chosen:
                continue
            covered = set().union(*(set(data["fields"](by_id[x])) for x in chosen if x in by_id))
            matched = set(data["query"].split()) & set(data["fields"](entry))
            novel = matched - covered
            if len(novel) >= 2:
                chosen.append(cid)
                explanation.append({"residual":cid,"score":score,
                                    "new_terms":sorted(novel),"qualifies":True})
    return chosen, explanation

def examine(query, rows, decision, platform, targets=()):
    result, ids, data = capture(query, rows, decision, platform)
    proposed, explanations = trial(query, result, ids, data)
    runtime_refs = runtime.recommend(query, rows, decision=decision, platform=platform)["references"]
    actual = [r["catalog_id"] for r in runtime_refs]
    ranked = data.get("ranked", [])
    best = ranked[0][0] if ranked else 0
    def item(i, score, row):
        return {"rank": i, "id": row["catalog_id"], "score": score,
                "share": round(score / best, 4) if best else 0,
                "matched": sorted(set(data["query"].split()) & set(data["fields"](row)))}
    top = [item(i, s, r) for i, (s, r) in enumerate(ranked[:8], 1)]
    target_scores = {r["catalog_id"]: item(i, s, r)
                     for i, (s, r) in enumerate(ranked, 1) if r["catalog_id"] in targets}
    return {"scope":result["selection_scope"], "signals":result["task_signals"], "selected":ids,
            "trial":proposed, "runtime":actual, "runtime_paths":[
                {"catalog_id":r["catalog_id"], "source_path":r["source_path_or_key"],
                 "path":r["implementation_path"]} for r in runtime_refs if r.get("implementation_path")],
            "clauses":explanations, "top8":top, "target_scores":target_scores,
            "eligible_count":len(data.get("pool", [])), "half_best":best * rd.FILL_MIN_SHARE}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()
    # This diagnostic isolates its own policy against an earlier snapshot. Later
    # word-form credit is measured separately by audit_word_forms.py.
    runtime.WORD_FORM_WEIGHT = 0
    current = load_catalog()
    previous = read_parent("a22ab7421900c8339a2da7ea990f1d48b8a9bad7")
    spec = load("docs/V17-CREATIVE-COVERAGE-PROBES.json")
    original = load("research/v17-design-vocabulary/coverage-probes-v1.json")
    refinement = load("docs/V17-CREATIVE-VOCABULARY-REFINEMENT.json")
    results = []
    for case in spec["mixed_cases"]:
        targets = {x for group in case["relevance_groups"].values() for x in group}
        for decision in case["decisions"]:
            a = examine(case["query"], previous, decision, case["platform"], targets)
            b = examine(case["query"], current, decision, case["platform"], targets)
            def groups(ids):
                return {key:sorted(set(ids) & set(values)) for key,values in case["relevance_groups"].items()}
            results.append({"case":case["id"],"decision":decision,"query":case["query"],
                            "before":a,"current":b,"before_groups":groups(a["selected"]),
                            "current_groups":groups(b["selected"]),"trial_groups":groups(b["trial"])})
    singles = []
    for label, cases in (("historical",original["cases"]),("creative",spec["cases"])):
        for case in cases:
            for form in ("technical","plain"):
                singles.append((label,case["id"],case[form],case["decision"],case["target"]))
    for case in refinement["holdout"]:
        for q in case["queries"]:
            singles.append(("alternate",case["target"],q,case["decision"],case["target"]))
    checks = []
    for label, cid, q, decision, target in singles:
        result, ids, data = capture(q,current,decision)
        proposed, rationale = trial(q,result,ids,data)
        actual = [r["catalog_id"] for r in runtime.recommend(q,current,decision=decision)["references"]]
        checks.append({"set":label,"id":cid,"query":q,"target":target,
                       "selected":ids,"trial":proposed,"runtime":actual,"clauses":rationale})
    counts = {}
    for label in ("historical","creative","alternate"):
        group = [x for x in checks if x["set"] == label]
        counts[label] = {"total":len(group),
                         "current_hits":sum(x["target"] in x["selected"] for x in group),
                         "trial_hits":sum(x["target"] in x["trial"] for x in group),
                         "changed":sum(x["selected"] != x["trial"] for x in group),
                         "runtime_hits":sum(x["target"] in x["runtime"] for x in group),
                         "runtime_trial_mismatches":sum(x["runtime"] != x["trial"] for x in group)}
    # Only the predeclared native-only scenario is intentionally changed by
    # the separate optional-technology pilot. Verify the exact scoped source,
    # retain the old comparator, and still reject all unrelated divergences.
    intentional = []
    unexpected = []
    for r in results:
        current = r["current"]
        if r["case"] == "native-only" and r["decision"] in {"motion", "implementation"}:
            paths = current["runtime_paths"]
            if (len(paths) == 1 and paths[0]["catalog_id"] == "praxis:examples:aurora-kinetic-typography"
                    and paths[0]["source_path"] == "catalog/examples/aurora-native.html"
                    and paths[0]["path"]["path_id"] == "native-css"
                    and paths[0]["path"]["excluded_technologies"] == ["webgl"]):
                intentional.append({"case":r["case"],"decision":r["decision"],
                                    "before":current["trial"],"after":current["runtime"],"path":paths[0]})
            else:
                unexpected.append({"case":r["case"],"decision":r["decision"],"reason":"missing scoped alternative"})
        elif current["runtime"] != current["trial"] or current["runtime_paths"]:
            unexpected.append({"case":r["case"],"decision":r["decision"],"reason":"unrelated divergence"})
    summary = {"commit":subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip(),
               "production_count":len(current),"single_counts":counts,
               "runtime_mixed_mismatches":len(unexpected),
               "intentional_optional_path_changes":intentional,"unexpected_mixed_changes":unexpected,
               "mixed":[{"case":r["case"],"decision":r["decision"],"before":r["before"]["selected"],
                         "current":r["current"]["selected"],"trial":r["current"]["trial"],
                         "runtime":r["current"]["runtime"],
                         "before_targets":r["before"]["target_scores"],
                         "current_targets":r["current"]["target_scores"],
                         "clauses":r["current"]["clauses"],"trial_groups":r["trial_groups"]}
                        for r in results]}
    report = {"summary":summary,"mixed_details":results,"single_details":checks,
              "limitations":["Baseline comparator remains pinned; runtime selection is separately observed.","Clause segmentation is heuristic; no semantic or agent effectiveness claim.",
                             "Optional native-only changes are explicitly classified; no global technology exception or mandatory new lookup."]}
    with args.out.open("x", encoding="utf-8") as f:
        json.dump(report,f,ensure_ascii=True,indent=2)
        f.write("\n")
    print("COMPLEMENTARY_SUMMARY="+json.dumps(summary,ensure_ascii=True,separators=(",",":")))
    if summary["runtime_mixed_mismatches"] or any(v["runtime_trial_mismatches"] for v in counts.values()):
        raise AssertionError("Runtime diverges from measured complementary policy")

if __name__ == "__main__":
    main()
