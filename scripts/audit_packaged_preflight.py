#!/usr/bin/env python3
"""Candidate-only extracted distribution preflight, not installed-host qualification."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import platform
import subprocess
import sys
import tempfile
import threading
import urllib.request
import urllib.parse
import importlib.util

import package_distributions as distributions
import package_plugins as core
import package_vscode as vscode

ROOT=core.ROOT

def require(condition,message):
    if not condition:
        raise AssertionError(message)

def digest(data):
    return hashlib.sha256(data).hexdigest()

def write_files(root,files):
    for name,data in files.items():
        path=root/core.safe_path(name)
        path.parent.mkdir(parents=True,exist_ok=True)
        with path.open("xb") as f:
            f.write(data)

def inspect_toolbox(root, approved_ids, run):
    """Exercise exact lookup and actual local preview delivery from each extracted root."""
    entries = {}
    for file in sorted((root / "catalog/entries").glob("*.json")):
        for row in json.loads(file.read_text(encoding="utf-8")):
            if row["redistribution_status"] == "approved_for_bundle":
                require(row["catalog_id"] not in entries, "duplicate approved ID")
                entries[row["catalog_id"]] = row
    require(set(entries) == set(approved_ids), "approved resource inventory mismatch")
    if not entries:
        return []
    spec = importlib.util.spec_from_file_location("packaged_starter", root / "catalog/examples/start.py")
    starter = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(starter)
    listed = set(starter.pages().values())
    server = starter.make_server()
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    observed = []
    try:
        for cid, row in sorted(entries.items()):
            result = run("search_catalog.py", [cid, "--id"])
            require(len(result["results"]) == 1, "exact lookup missing " + cid)
            found = result["results"][0]
            for key in ("catalog_id", "source_ref", "source_repo", "redistribution_status", "preview_reference"):
                require(found[key] == row[key], "exact lookup identity mismatch " + cid + " " + key)
            preview = row["preview_reference"]
            require(preview.startswith("catalog/examples/") and preview.endswith(".html"), "nonlocal preview " + cid)
            relative = preview.removeprefix("catalog/examples/")
            require(relative in listed, "launcher does not list " + cid)
            local = root / core.safe_path(preview)
            require(local.is_file(), "missing preview " + cid)
            with urllib.request.urlopen(f"http://127.0.0.1:{server.server_port}/" + urllib.parse.quote(relative), timeout=15) as response:
                require(response.headers.get_content_type() == "text/html", "preview MIME " + cid)
                data = response.read()
            require(data == local.read_bytes(), "served preview bytes mismatch " + cid)
            if row["source_repo"] == "S-Pillow/praxis":
                require((root / core.safe_path(row["source_path_or_key"])).is_file(), "local source missing " + cid)
            observed.append({"catalog_id": cid, "source_ref": row["source_ref"], "preview": preview,
                             "sha256": digest(data), "bytes": len(data)})
    finally:
        server.shutdown()
        server.server_close()
        thread.join()
    return observed


def observe(root,workspace,approved_ids=()):
    env={k:v for k,v in os.environ.items() if k not in ("PYTHONPATH","PYTHONHOME")}
    env.update(PYTHONIOENCODING="utf-8",PYTHONDONTWRITEBYTECODE="1")
    calls=[]
    def run(script,args,stdin=None,expected=0,as_json=True):
        cmd=[sys.executable,"-B",str(root/"scripts"/script),*args]
        proc=subprocess.run(cmd,cwd=workspace,env=env,input=stdin,capture_output=True,timeout=90)
        calls.append({"script":script,"args":args,"exit":proc.returncode,
                      "stdout_bytes":len(proc.stdout),"stdout_sha256":digest(proc.stdout),
                      "stderr":proc.stderr.decode("utf-8",errors="replace")})
        require(proc.returncode==expected,script+" exit "+str(proc.returncode)+": "+proc.stderr.decode("utf-8",errors="replace"))
        return json.loads(proc.stdout) if as_json else proc.stdout
    def context(query,decision,form=None):
        args=["--task","ui-build","--chapter","14","--request",query,"--platform","web","--decision",decision]
        if form:
            args.extend(["--form",form])
        r=run("praxis_context.py",args)
        require(r["framework_version"]=="8.12" and r["authority"]=="advisory_only" and r["status"]=="consult","context boundary")
        require(len(r["specialists"])==1 and r["specialists"][0]["lookup_status"]=="completed","lookup unavailable")
        refs=r["specialists"][0]["lookup"]["references"]
        require(0<len(refs)<=3,"reference count")
        return r["specialists"][0]["lookup"]
    guide=context("Explain the editorial sequencing and chapter structure of a photography studio portfolio; I need guidance, not a finished website.","composition","guide")
    require(guide["resource_form"]["applied"],"guide form not applied")
    require(guide["references"][0]["catalog_id"]=="mengto:knowledge:web-design:editorial-portfolio-chapters","guide missing")
    require(all(x["resource_form"]["form"]=="guide" for x in guide["references"]),"form substituted")
    native=context("Give the headline a flowing gradient with no JavaScript or WebGL. Keep the current typeface.","motion")
    refs=[x for x in native["references"] if x["catalog_id"]=="praxis:examples:aurora-kinetic-typography"]
    require(len(refs)==1,"native path missing")
    n=refs[0]
    require(n["source_path_or_key"]=="catalog/examples/aurora-native.html","wrong native source")
    require(n["implementation_path"]["required_technologies"]==["HTML","CSS"],"native requirements")
    require(n["technology_evidence"]["verified_path_exclusions"]==["javascript","webgl"],"native exclusion evidence")
    require(digest((root/n["source_path_or_key"]).read_bytes())==n["implementation_path"]["source_sha256"],"native source digest")
    # Check the actual mobile resource-role description.
    mobile=run("praxis_context.py",["--task","ui-build","--chapter","14","--request","A three screen mobile onboarding flow","--platform","mobile","--decision","composition"])
    require(mobile["specialists"][0]["lookup_status"]=="completed","mobile lookup unavailable")
    static=[x for x in mobile["specialists"][0]["lookup"]["references"] if x["catalog_id"]=="open-design:examples:mobile-onboarding"]
    require(len(static)==1 and static[0]["practical_role"]["role"]=="static_screens" and "no working navigation" in static[0]["practical_role"]["observed"],"mobile role boundary")
    quiet=run("praxis_context.py",["--task","non-ui","--chapter","12","--request","Optimize SQL database indexes and migration performance."])
    require(quiet["status"]=="not_needed" and quiet["specialists"]==[],"nonvisual specialist activation")
    proj=["--projection",str(root/"framework/references")]
    def delivery(cmd,args,**kw):
        return run("framework_delivery.py",[cmd,*proj,*args],**kw)
    pre_args=["--stage","prerequisites","--baseline","12","--chapter21","inactive"]
    treat_args=["--stage","treatment","--baseline","12","--role","direct"]
    route_args=["--stage","route","--baseline","12","--role","direct","--treatment","managed","--change-verification"]
    pre=delivery("plan",pre_args)
    treat=delivery("plan",treat_args)
    full=delivery("plan",route_args)
    # Capture every prerequisite and treatment page in this deterministic process.
    # This is CLI stdout, NOT a model-visible delivery trace.
    def capture(args,plan):
        output=[]
        for i in range(1,plan["pages"]+1):
            raw=delivery("page",args+["--plan-id",plan["plan_id"],"--page",str(i)],as_json=False)
            check=delivery("check-page",args+["--plan-id",plan["plan_id"],"--page",str(i)],stdin=raw)
            require(check["transport_page_complete"] and not check["model_attention_or_authority_established"],"page contract")
            output.append(raw)
        check=delivery("check",args+["--plan-id",plan["plan_id"]],stdin=b"".join(output))
        require(check["transport_complete"] and not check["model_attention_or_authority_established"],"transcript contract")
        return output
    capture(pre_args,pre)
    capture(treat_args,treat)
    held_args=route_args+["--held",pre["plan_id"],"--held",treat["plan_id"]]
    held=delivery("plan",held_args)
    lines=lambda ranges:{i for a,b in ranges for i in range(a,b+1)}
    earlier=lines(pre["ranges"])|lines(treat["ranges"])
    require(lines(held["ranges"])==(lines(full["ranges"])-earlier),"held coverage")
    require(lines(held["omitted_as_held"])==(lines(full["ranges"])&earlier),"held omissions")
    require(held["pages"]<full["pages"] and not held["authority_or_read_receipt"],"held reduction")
    route_output=capture(held_args,held)
    page_args=held_args+["--plan-id",held["plan_id"],"--page","1"]
    delivery("check-page",page_args,stdin=route_output[0][:-1],expected=2,as_json=False)
    delivery("page",route_args+["--plan-id",held["plan_id"],"--page","1"],expected=2,as_json=False)
    rec=delivery("recover",held_args+["--plan-id",held["plan_id"]],
                 stdin=json.dumps([{"page":1,"raw_hex":route_output[0].hex()}]).encode("utf-8"))
    require(rec["verified_ordered_prefix"]==1 and rec["next_page"]==2,"recovery boundary")
    require(delivery("plan",route_args)==full,"full route after context loss")
    # Use exact logical outputs for cross-distribution parity; paths/calls are
    # recorded separately because each extracted root is intentionally different.
    toolbox = inspect_toolbox(root, approved_ids, run)
    return {"logical":{"toolbox":toolbox,"guide":guide,"native":native,"mobile":mobile["specialists"][0]["lookup"],
                       "nonvisual":quiet,"delivery":{"prerequisite":pre,"treatment":treat,"full":full,"held":held,
                         "held_page_digests":[digest(x) for x in route_output],"recovery":rec}},
            "calls":calls}

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--ref",required=True)
    ap.add_argument("--out",type=Path,required=True)
    args=ap.parse_args()
    identity,outputs=distributions.build(ROOT,args.ref)
    require(identity["package_state"]=="candidate" and identity["source_release"] is None,"not candidate")
    commit,tree,source=core.snapshot(ROOT,args.ref)
    require((identity["source_commit"],identity["source_git_tree_sha1"])==(commit,tree),"identity mismatch")
    expected={k:digest(v) for k,v in outputs.items() if k!="SHA256SUMS.txt"}
    actual={name:sha for sha,name in (x.split("  ",1) for x in outputs["SHA256SUMS.txt"].decode().splitlines() if not x.startswith("#"))}
    require(expected==actual,"checksum mismatch")
    repeated_identity, repeated_outputs = distributions.build(ROOT, commit)
    require(identity == repeated_identity and outputs == repeated_outputs, "nonreproducible candidate distribution")
    del repeated_outputs
    names=[("Claude","Claude",""),("Cursor","Cursor_Plugin",""),("OpenAI","OpenAI_Plugin",core.PREFIX),
           ("CopilotPlugin","Copilot_Plugin",core.PREFIX),("AgentSkill","Agent_Skill","praxis/references/release/"),
           ("CopilotSkill","Copilot_Skill","praxis/references/release/")]
    report={"commit":commit,"tree":tree,"version":identity["plugin_version"],"framework":identity["framework_version"],
            "catalog":identity["catalog_unique_records"],"platform":platform.platform(),"python":sys.version,
            "candidate_only":True,"installed_host_qualified":False,"model_session_executed":False,
            "checksums_verified":len(actual),"repeat_build_identical":True,"distributions":[],"status":"FAIL"}
    contract_path = "tests/current-catalog-contract.json"
    approved_ids = json.loads(source[contract_path])["approved_bundle_ids"] if contract_path in source else []
    report["approved_toolbox_resources"] = len(approved_ids)
    baseline=None
    try:
        for label,kind,prefix in names+[("VSCodeStage",None,vscode.SOURCE)]:
            if kind:
                name=next(k for k in outputs if k.startswith("Praxis_"+kind+"_v"))
                files=core.read_zip(outputs[name])
                artifact={"name":name,"sha256":digest(outputs[name])}
            else:
                files={k.removeprefix("vscode-stage/"):v for k,v in outputs.items() if k.startswith("vscode-stage/")}
                vscode.validate_stage(files,source,json.loads(files[vscode.IDENTITY]))
                artifact={"name":"vscode-stage","file_count":len(files),"identity_sha256":digest(files[vscode.IDENTITY])}
            require({k[len(prefix):]:v for k,v in files.items() if k.startswith(prefix)}==source,"embedded source mismatch "+label)
            entry={"distribution":label,"artifact":artifact,"status":"FAIL"}
            report["distributions"].append(entry)
            with tempfile.TemporaryDirectory(prefix="px-") as temp:
                dest=Path(temp)/"p"
                write_files(dest,files)
                workspace=Path(temp)/"w"
                workspace.mkdir()
                root=dest/prefix
                observed=observe(root,workspace,approved_ids)
                if baseline is None:
                    baseline=observed["logical"]
                require(observed["logical"]==baseline,"cross-package lookup/delivery divergence "+label)
                entry.update(status="PASS",source_files=len(source),**observed)
        report["status"]="PASS"
    finally:
        with args.out.open("x",encoding="utf-8") as f:
            json.dump(report,f,indent=2)
            f.write("\n")
        print("PACKAGED_PREFLIGHT_SUMMARY="+json.dumps({k:v for k,v in report.items() if k!="distributions"}|
            {"distributions":[{"distribution":x["distribution"],"artifact":x["artifact"],"status":x["status"],"calls":len(x.get("calls",[]))} for x in report["distributions"]]},separators=(",",":")))

if __name__=="__main__":
    main()
