#!/usr/bin/env python3
"""Read-only, dependency-free catalog retrieval for AIPF-governed work.

This utility retrieves source-backed design knowledge. It does NOT authorize
changes, select an AIPF path, install skills, grant asset rights, or certify quality.
A Prompt Agent must select approved guidance and transport required operational
values into an accessible Builder Payload when a distinct Builder exists.
"""
import argparse
import json
import math
import pathlib
import re
from collections import Counter

ROOT = pathlib.Path(__file__).resolve().parents[1]
ENTRIES_DIR = ROOT / "catalog" / "entries"
TOKEN_PATTERN = re.compile(r"[a-z0-9]+")
STOP = {"the", "and", "for", "with", "that", "this", "from", "into", "like", "use", "a", "an", "of", "in", "on", "to", "ui", "ux", "design"}
# Critique judges usability as well as appearance, so audit-tagged guidelines
# (the same pool recommend_design.py uses for critique) are eligible.
SPECIALIST_USE_FILTER = {"critique": {"critique", "audit", "multiple"}}

def terms(text):
    return [term for term in TOKEN_PATTERN.findall(str(text).lower()) if term not in STOP]

def load_catalog(directory=ENTRIES_DIR):
    """Load all production entry files; starter is illustrative, not canonical."""
    result = []
    for path in sorted(pathlib.Path(directory).glob("*.json")):
        if path.name == "starter.json":
            continue
        data = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(data, list):
            raise ValueError(f"Entry file must be a JSON list: {path}")
        result.extend(data)
    ids = [entry["catalog_id"] for entry in result]
    if len(ids) != len(set(ids)):
        raise ValueError("Duplicate catalog IDs detected")
    return result

def entry_fields(entry):
    """Token weights emphasize original name and type over free-text matches."""
    return (
        terms(entry["original_name"]) * 8
        + terms(entry["entry_type"]) * 3
        + [t for keyword in entry.get("keywords", []) for t in terms(keyword)] * 2
        + terms(entry.get("description", ""))
        + terms(" ".join(entry.get("compatibility_restrictions", [])))
    )

def positive_fields(entry):
    """Recommendation evidence only: restrictions describe discouraged or
    conditional use, so matching them would reward the opposite of a request."""
    return (
        terms(entry["original_name"]) * 8
        + terms(entry["entry_type"]) * 3
        + [t for keyword in entry.get("keywords", []) for t in terms(keyword)] * 2
        + terms(entry.get("description", ""))
    )

def rank_entries(query, entries, limit=5, entry_type=None, source=None, specialist_use=None, fields=None):
    fields = fields or entry_fields
    q = list(dict.fromkeys(terms(query)))
    if not q:
        return []
    filtered = [
        e for e in entries
        if (entry_type is None or e["entry_type"] == entry_type)
        and (source is None or e["source_repo"].lower() == source.lower())
        and (specialist_use is None
             or e["specialist_use"] in SPECIALIST_USE_FILTER.get(specialist_use, {specialist_use, "multiple"}))
    ]
    if not filtered:
        return []
    docs = [Counter(fields(e)) for e in filtered]
    df = Counter(term for document in docs for term in document)
    avg_length = sum(sum(d.values()) for d in docs) / len(docs)
    k1, b = 1.2, 0.75
    ranked = []
    for entry, doc in zip(filtered, docs):
        score = 0.0
        for term in q:
            tf = doc[term]
            if not tf:
                continue
            idf = math.log(1 + (len(filtered) - df[term] + 0.5) / (df[term] + 0.5))
            denom = tf + k1 * (1 - b + b * sum(doc.values()) / (avg_length or 1))
            score += idf * (tf * (k1 + 1)) / denom
        if score:
            ranked.append((round(score, 6), entry))
    ranked.sort(key=lambda pair: (-pair[0], pair[1]["catalog_id"]))
    return ranked[:max(0, limit)]

def load_advisory_links(root=ROOT):
    """Read the small local relation index, not external sources or card bodies."""
    path = pathlib.Path(root) / "catalog/relations/advisory-cards.json"
    if not path.is_file():
        # Historical corpus replay and older snapshots have no relation index.
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    if data.get("version") != 1 or not isinstance(data.get("records"), dict):
        raise ValueError("Unsupported advisory relation index")
    return data["records"]


def advisory_context(entry, links):
    """Attach evidence-bound pointers; never use them to score or approve a match."""
    item = links.get(entry["catalog_id"])
    if (not item or entry.get("evidence_status") != "source_inspected"
            or entry.get("source_repo") != item["source_repo"]
            or entry.get("source_ref") != item["source_ref"]):
        return None
    return {
        "cards": item["cards"],
        "source_observation": item["source_observation"],
        "limitations": item["limitations"],
        "implementation_path": item["implementation_path"],
        "implementation_blob_sha1": item["implementation_blob_sha1"],
        "scope": ("Optional local resource pointers, not qualified technology choices. "
                  "Resolve relative to the Praxis resource root if useful and available. "
                  "No dependency, asset, redesign or extra lookup is authorized."),
    }


def lookup_id(query, entries, entry_type=None, source=None, specialist_use=None):
    """Resolve one exact ID, without ranking or upgrading its evidence status."""
    target = str(query).strip().casefold()
    return next((e for e in entries
                 if e["catalog_id"].casefold() == target
                 and (entry_type is None or e["entry_type"] == entry_type)
                 and (source is None or e["source_repo"].casefold() == source.casefold())
                 and (specialist_use is None or e["specialist_use"] in
                      SPECIALIST_USE_FILTER.get(specialist_use, {specialist_use, "multiple"}))), None)


def reference(entry, score, include_tokens=False):
    """Operational summary for a Prompt Agent; never implies Builder access."""
    fields = [
        "catalog_id", "entry_type", "original_name", "description",
        "source_repo", "source_url", "source_ref", "source_path_or_key",
        "evidence_status", "source_license", "asset_license_status",
        "redistribution_status", "preview_reference", "compatibility_restrictions",
        "platforms", "specialist_use",
    ]
    result = {field: entry.get(field) for field in fields}
    result["relevance_score"] = score
    if include_tokens:
        result["design_tokens"] = entry.get("design_tokens")
    return result

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("query", help="Search for a product, visual style, palette, font, pattern, etc.")
    ap.add_argument("--id", action="store_true", help="Resolve the positional query as an exact catalog ID; no keyword fallback")
    ap.add_argument("--limit", type=int, default=5)
    ap.add_argument("--type", choices=[
        "theme", "style", "template", "palette", "font_pairing",
        "font_family", "design_system", "example", "guideline",
        "anti_pattern", "motion_preset", "chart_type", "illustration_style",
        "design_knowledge", "brand_reference",
    ])
    ap.add_argument("--source", help="Exact owner/repository name")
    ap.add_argument("--specialist-use", choices=["build", "critique", "audit", "reference"])
    ap.add_argument("--include-tokens", action="store_true", help="Include actual source tokens, if imported")
    args = ap.parse_args()
    entries = load_catalog()
    if not entries:
        ap.exit(1, "error: catalog entries not found\n")
    if args.id:
        item = lookup_id(args.query, entries, args.type, args.source, args.specialist_use)
        results = []
        if item is not None and args.limit > 0:
            result = reference(item, None, args.include_tokens)
            result["keywords"] = item.get("keywords", [])
            result["related_entry_ids"] = item.get("related_entry_ids", [])
            result["review_notes"] = item.get("review_notes")
            advisory = advisory_context(item, load_advisory_links())
            if advisory:
                result["advisory_context"] = advisory
            results.append(result)
    else:
        matches = rank_entries(
            args.query, entries, limit=args.limit,
            entry_type=args.type, source=args.source, specialist_use=args.specialist_use
        )
        results = [reference(item, score, args.include_tokens) for score, item in matches]
    output = {
        **({"selection_method": "exact catalog ID; not ranked or approved"} if args.id else {}),
        "query": args.query,
        "results": results,
        "scope_note": (
            "Catalog results are non-authoritative references. Prompt Agent must verify "
            "approved requirements, source provenance, Builder accessibility, license "
            "boundaries and the relevant AIPF authorization unit. This search performs "
            "no build, deployment, asset bundling or visual validation."
        ),
    }
    # Exact-ID transport is ASCII JSON on every host; decoding restores Unicode.
    # Preserve historical keyword-search wire output for existing consumers.
    print(json.dumps(output, ensure_ascii=args.id, indent=2))

if __name__ == "__main__":
    main()
