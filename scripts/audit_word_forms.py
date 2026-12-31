#!/usr/bin/env python3
"""Compare focused lookup with and without word-form credit on known targets.

The comparator is the recommender at the commit named in the protocol. Every
query is also replayed with the grammatical number of its ranking terms toggled
mechanically, so no perturbed query is chosen by hand.
"""
import argparse
import json
from pathlib import Path
import re
import subprocess

from audit_resource_forms import baseline_module, load
from search_catalog import ROOT, load_catalog
import recommend_design as current


def known_targets():
    out = []
    for label, path in (("historical", "research/v17-design-vocabulary/coverage-probes-v1.json"),
                        ("creative", "docs/V17-CREATIVE-COVERAGE-PROBES.json")):
        for case in load(path)["cases"]:
            out += [(label, case[form], case["decision"], case["target"]) for form in ("technical", "plain")]
    for case in load("docs/V17-CREATIVE-VOCABULARY-REFINEMENT.json")["holdout"]:
        out += [("alternate", q, case["decision"], case["target"]) for q in case["queries"]]
    return out


def toggle_number(module, query):
    words = set(module.query_terms(query, module.analyse_task(query)))

    def swap(match):
        word, low = match.group(0), match.group(0).lower()
        if low not in words or len(low) < 4:
            return word
        return word[:-1] if low.endswith("s") and not low.endswith("ss") else word + "s"
    return re.sub(r"[A-Za-z0-9]+", swap, query)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()
    protocol = load("docs/V17-WORD-FORM-PROTOCOL.json")
    old = baseline_module(protocol["baseline"])
    rows = load_catalog()
    mixed = load("docs/V17-MIXED-INTENT-PROBES.json")["cases"]
    group_key = next(k for k in mixed[0] if "group" in k)
    forms = [c for c in load("docs/V17-RESOURCE-FORM-PROBES.json")["cases"] if c["targets"]]
    sets = known_targets()

    def ids(module, query, decision, **kw):
        return [r["catalog_id"] for r in module.recommend(query, rows, decision=decision, **kw)["references"]]

    observations = []
    for label, query, decision, target in sets:
        flipped = toggle_number(old, query)
        observations.append({"set": label, "query": query, "perturbed_query": flipped, "decision": decision, "target": target,
                             "before": ids(old, query, decision), "after": ids(current, query, decision),
                             "perturbed_before": ids(old, flipped, decision), "perturbed_after": ids(current, flipped, decision)})

    def hits(key):
        return {label: sum(o["target"] in o[key] for o in observations if o["set"] == label)
                for label in ("historical", "creative", "alternate")}

    def groups(module):
        return {(c["id"], name) for c in mixed for name, targets in (c[group_key] or {}).items()
                if set(targets) & set(ids(module, c["query"], c["decision"], platform=c.get("platform")))}

    def form_hits(module):
        return {c["id"] for c in forms if set(c["targets"]) & set(
            ids(module, c["query"], c["decision"], platform=c["platform"], form=c["form"]))}
    g0, g1, f0, f1 = groups(old), groups(current), form_hits(old), form_hits(current)
    lost = [o["query"] for o in observations if o["target"] in o["before"] and o["target"] not in o["after"]]
    summary = {"commit": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip(),
               "baseline": protocol["baseline"], "totals": {"historical": 48, "creative": 36, "alternate": 14},
               "known_before": hits("before"), "known_after": hits("after"),
               "perturbed_before": hits("perturbed_before"), "perturbed_after": hits("perturbed_after"),
               "known_lost": lost,
               "perturbed_lost": [o["perturbed_query"] for o in observations
                                  if o["target"] in o["perturbed_before"] and o["target"] not in o["perturbed_after"]],
               "changed_shortlists": sum(o["before"] != o["after"] for o in observations),
               "mixed_groups_before": len(g0), "mixed_groups_after": len(g1), "mixed_groups_lost": sorted(map(list, g0 - g1)),
               "form_targets_before": len(f0), "form_targets_after": len(f1), "form_targets_lost": sorted(f0 - f1)}
    with args.out.open("x", encoding="utf-8") as f:
        json.dump({"summary": summary, "observations": observations,
                   "limits": ["Known targets are selected references, not exhaustive relevance judgments."]}, f, indent=2)
        f.write("\n")
    print("WORD_FORM_SUMMARY=" + json.dumps(summary, separators=(",", ":")))
    if lost or summary["mixed_groups_lost"] or summary["form_targets_lost"]:
        raise AssertionError("Word-form credit lost a known target")


if __name__ == "__main__":
    main()
