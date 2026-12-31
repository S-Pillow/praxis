#!/usr/bin/env python3
"""Read-only phrase-coherence experiment against actual focused retrieval.

A lexical proximity signal is not semantic applicability. Do not adopt this
trial on aggregate hits alone. Preserve all losses and unchanged cases.
"""
import argparse
import json
import math
from collections import Counter
from pathlib import Path
import re
import subprocess
from unittest.mock import patch

from audit_resource_forms import load
from audit_word_forms import known_targets, toggle_number
from search_catalog import ROOT, load_catalog, terms
import recommend_design as rd

SPEC = "docs/V17-PRACTICAL-RELEVANCE-PROBES.json"
ORIGINAL = rd.rank_word_forms


def query_pairs(task, words):
    # Adjacent *ranking* words within a clause. Do not bridge punctuation or
    # conjunctions. Stop words within a phrase are not evidence by themselves.
    allowed = set(words)
    pairs = set()
    for clause in re.split(r"[,;.!?]|\b(?:and|with|where|while|or)\b", task, flags=re.I):
        ts = list(terms(clause))
        pairs.update((a,b) for a,b in zip(ts, ts[1:]) if a in allowed and b in allowed and a != b)
    return pairs


def source_pairs(entry, fields, pairs):
    # Preserve exact field boundaries and honor the production contextual
    # token filter. No use of practical-role labels as scoring terms.
    allowed = set(fields(entry))
    matches = set()
    for value in [entry.get("original_name",""),entry.get("description",""),*entry.get("keywords",[])]:
        ts = list(terms(str(value)))
        matches.update((a,b) for a,b in zip(ts,ts[1:]) if a in allowed and b in allowed and (a,b) in pairs)
    return matches


def trace_case(task, rows, decision, platform=None, mode="build", form=None, trial=False, detail=False):
    signals = rd.analyse_task(task)
    enabled = (decision in rd.COMPLEMENTARY_DECISIONS and form is None
               and not signals["prohibited"] and not signals["preserved"] and mode=="build")
    trace = {}
    def rank(q, entries, limit, fields):
        if trace:  # clause-specific recovery retains the actual production method
            return ORIGINAL(q,entries,limit,fields)
        ranked = ORIGINAL(q,entries,len(entries),fields)
        words=list(dict.fromkeys(terms(q)))
        pairs=query_pairs(task,words)
        bonuses={}
        if enabled and pairs:
            for score,e in ranked:
                found=source_pairs(e,fields,pairs)
                if found:
                    bonuses[e["catalog_id"]]=sorted(" ".join(p) for p in found)
        adjusted=sorted([(round(score*(1+min(0.2,0.1*len(bonuses.get(e["catalog_id"],[])))),6),e)
                         for score,e in ranked],key=lambda p:(-p[0],p[1]["catalog_id"])) if trial else ranked
        trace.update(words=words,pairs=sorted(" ".join(p) for p in pairs),enabled=enabled,
                     bonuses=bonuses,ranked=ranked,adjusted=adjusted,pool=entries,fields=fields)
        return adjusted[:limit]
    with patch.object(rd,"rank_word_forms",rank):
        result=rd.recommend(task,rows,decision=decision,platform=platform,mode=mode,form=form)
    out={"ids":[r["catalog_id"] for r in result["references"]],"scope":result["selection_scope"],
         "signals":result["task_signals"],"references":result["references"]}
    if not detail or not trace:
        return out
    # Reconstruct per-word BM25 contributions from the exact eligible pool;
    # verify the sum against the production ranker. Only for diagnostic cases.
    docs=[Counter(trace["fields"](e)) for e in trace["pool"]]
    fams=[]
    for doc in docs:
        family=Counter()
        for term,count in doc.items():
            family[rd.word_form(term)]+=count
        fams.append(family)
    exact_df=Counter(t for d in docs for t in d)
    family_df=Counter(t for d in fams for t in d)
    mean=sum(map(lambda d:sum(d.values()),docs))/len(docs)
    by_id={e["catalog_id"]:(d,f) for e,d,f in zip(trace["pool"],docs,fams)}
    actual_ranks={e["catalog_id"]:i+1 for i,(s,e) in enumerate(trace["ranked"])}
    adjusted_ranks={e["catalog_id"]:i+1 for i,(s,e) in enumerate(trace["adjusted"])}
    roles=rd.load_practical_roles()
    watch={"praxis:examples:offset-creative-portfolio","praxis:examples:expanding-gallery",
           "praxis:examples:directional-reveal","mengto:knowledge:web-design:editorial-portfolio-chapters",
           "open-design:examples:webgl-pixel-reveal-gallery"}
    selected=set(out["ids"])
    candidates=[]
    for i,(score,e) in enumerate(trace["ranked"]):
        cid=e["catalog_id"]
        if i>=8 and cid not in watch and cid not in selected:
            continue
        doc,family=by_id[cid]
        parts=[]
        for t in trace["words"]:
            tf,df,weight=doc[t],exact_df[t],1.0
            if not tf:
                tf,df,weight=family[rd.word_form(t)],family_df[rd.word_form(t)],rd.WORD_FORM_WEIGHT
            if not tf:
                continue
            idf=math.log(1+(len(docs)-df+0.5)/(df+0.5))
            v=weight*idf*(tf*2.2)/(tf+1.2*(0.25+0.75*sum(doc.values())/(mean or 1)))
            parts.append({"term":t,"kind":"exact" if doc[t] else "word_form","score":v})
        if abs(sum(p["score"] for p in parts)-score)>0.000002:
            raise AssertionError("Score reconstruction mismatch: "+cid)
        candidates.append({"id":cid,"rank":actual_ranks[cid],"trial_rank":adjusted_ranks[cid],
                           "score":score,"parts":parts,"phrases":trace["bonuses"].get(cid,[]),
                           "role":rd.practical_role(e,roles),"description":e.get("description")})
    out["trace"]={"eligible":len(docs),"words":trace["words"],"query_pairs":trace["pairs"],
                  "candidates":candidates,"enabled":trace["enabled"]}
    return out


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out",type=Path,required=True)
    args=ap.parse_args()
    spec=load(SPEC)
    rows=load_catalog()
    if rd.WORD_FORM_WEIGHT != 0.5:
        raise ValueError("Expected adopted word matching")
    def compare(task,decision,platform=None,mode="build",form=None,detail=False):
        base=trace_case(task,rows,decision,platform,mode,form,detail=detail)
        trial=trace_case(task,rows,decision,platform,mode,form,trial=True,detail=detail)
        return {"before":base,"trial":trial}
    singles=[]
    for label,q,d,target in known_targets():
        for variant,text in (("original",q),("mechanical",toggle_number(rd,q))):
            r=compare(text,d)
            singles.append({"set":label,"variant":variant,"query":text,"target":target,**r})
    mixed=[]
    for c in load("docs/V17-MIXED-INTENT-PROBES.json")["cases"]:
        r=compare(c["query"],c["decision"],c["platform"],c["mode"])
        mixed.append({"id":c["id"],"decision":c["decision"],"groups":c["groups"],**r})
    focuses=[]
    for c in load("docs/V17-CREATIVE-COVERAGE-PROBES.json")["mixed_cases"]:
        for d in c["decisions"]:
            r=compare(c["query"],d,c["platform"],detail=c["id"]=="editorial-exhibition")
            focuses.append({"id":c["id"],"decision":d,"groups":c["relevance_groups"],**r})
    fresh=[]
    for c in spec["cases"]:
        fresh.append({"case":c,**compare(c["query"],c["decision"],"web",detail=True)})
    counts={}
    for variant in ("original","mechanical"):
        group=[x for x in singles if x["variant"]==variant]
        counts[variant]={"total":len(group),
                         "before":sum(x["target"] in x["before"]["ids"] for x in group),
                         "trial":sum(x["target"] in x["trial"]["ids"] for x in group),
                         "lost":[x["query"] for x in group if x["target"] in x["before"]["ids"] and x["target"] not in x["trial"]["ids"]],
                         "changed":sum(x["before"]["ids"]!=x["trial"]["ids"] for x in group)}
    def groups(data,key):
        return {(x["id"],x["decision"],g) for x in data for g,ids in x["groups"].items()
                if set(ids)&set(x[key]["ids"])}
    def group_delta(data):
        a,b=groups(data,"before"),groups(data,"trial")
        return {"before":len(a),"trial":len(b),"lost":sorted(a-b),"gained":sorted(b-a)}
    def brief(x):
        return {"id":x.get("id",x.get("case",{}).get("id")),"decision":x.get("decision",x.get("case",{}).get("decision")),
                "before":x["before"]["ids"],"trial":x["trial"]["ids"]}
    summary={"commit":subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip(),
             "baseline":spec["baseline"],"catalog_count":len(rows),"word_form_weight":rd.WORD_FORM_WEIGHT,
             "single_counts":counts,"mixed":group_delta(mixed),"focuses":group_delta(focuses),
             "editorial":[{**brief(x),"trace":x["trial"].get("trace")} for x in focuses if x["id"]=="editorial-exhibition"],
             "fresh":[brief(x) for x in fresh]}
    with args.out.open("x",encoding="utf-8") as f:
        json.dump({"summary":summary,"singles":singles,"mixed":mixed,"focuses":focuses,"fresh":fresh,
                   "limitations":["Experiment only; not production or approval.",
                                  "Phrase adjacency is lexical evidence, not semantic applicability.",
                                  "New cases are author-generated qualitative review prompts."]},f,indent=2)
        f.write("\n")
    # Keep logs concise while preserving full score contributions in artifact.
    compact={**summary,"editorial":[{**brief(x),"candidates":[{k:v for k,v in c.items() if k!="description"} for c in x["trial"].get("trace",{}).get("candidates",[])]}
                                   for x in focuses if x["id"]=="editorial-exhibition" and x["decision"]=="composition"]}
    print("PRACTICAL_RELEVANCE_SUMMARY="+json.dumps(compact,separators=(",",":")))

if __name__=="__main__":
    main()
