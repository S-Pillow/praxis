#!/usr/bin/env python3
"""Read-only CT retrieval diagnostics. No ranker changes or acceptance scores."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent

def run(root, args):
    env = dict(os.environ, PYTHONIOENCODING="utf-8", PYTHONUTF8="1")
    return subprocess.check_output(args, cwd=root, env=env, text=True, encoding="utf-8", timeout=120)

def identity(root):
    return dict(commit=run(root, ["git","rev-parse","HEAD"]).strip(),
                tree=run(root, ["git","rev-parse","HEAD^{tree}"]).strip())

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--baseline", type=Path, required=True)
    p.add_argument("--candidate", type=Path, required=True)
    p.add_argument("--out", type=Path, required=True)
    a = p.parse_args()
    spec = json.loads((HERE / "CT-PROBES.json").read_text(encoding="utf-8"))
    extra = json.loads((HERE / "VESPER-PROBES.json").read_text(encoding="utf-8"))
    probes = spec["probes"] + extra["probes"]
    assert len({q["id"] for q in probes}) == len(probes)
    report = {"status":"executed diagnostics; semantic review pending","stages":{}}
    for stage, root in (("baseline", a.baseline.resolve()), ("candidate", a.candidate.resolve())):
        info = identity(root)
        if stage == "baseline":
            assert info["commit"] == spec["baseline"] == extra["baseline"]
            assert info["tree"] == spec["tree"]
        # Invoke the production loader, including its cross-file duplicate check.
        info["records"] = int(run(root, [sys.executable, "-c",
            "from scripts.search_catalog import load_catalog; print(len(load_catalog()))"]))
        if stage == "baseline":
            assert info["records"] == 5518
        info["probes"] = []
        for q in probes:
            query = q["query"]
            common = ["--limit", str(spec["limit"])]
            recommend = [sys.executable, "scripts/recommend_design.py", query, *common, "--platform", "web"]
            if q["decision"]:
                recommend += ["--decision", q["decision"]]
            if q["form"]:
                recommend += ["--form", q["form"]]
            info["probes"].append({"id":q["id"],"query":query,
                "search":json.loads(run(root,[sys.executable,"scripts/search_catalog.py",query,*common])),
                "recommend":json.loads(run(root,recommend))})
        report["stages"][stage] = info
        print(stage, info["commit"], info["records"], len(info["probes"]), flush=True)
    a.out.parent.mkdir(parents=True, exist_ok=True)
    a.out.write_text(json.dumps(report,ensure_ascii=True,indent=2)+"\n",encoding="utf-8")

if __name__ == "__main__":
    main()
