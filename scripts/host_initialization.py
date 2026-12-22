#!/usr/bin/env python3
"""Offline Codex startup context producer; not a host security gate.
No global configuration, existing target access, activation, routing or acceptance decisions.
"""
from pathlib import Path
import argparse
import json
import re
import sys
try:
    from . import framework_delivery as d
except ImportError:
    import framework_delivery as d

BUDGET = 262144
B2 = (1310, 1334)  # pinned canonical range, also available without selective index

def part1_locator(projection):
    """Navigation only: one entry for every nonblank, non-separator Part 1 line.

    Exact heading/first table cell and bounded prose prefixes. The verified
    canonical bytes, not these locators, govern decisions and actions.
    """
    entries = []
    first, last = d.CORE
    for number, raw in enumerate(projection.lines[first-1:last], first):
        text = raw.decode('utf-8').strip()
        if not text or (text.startswith('|') and set(text) <= set('|-: ')):
            continue
        if text.startswith('|'):
            label = re.split(r'(?<!\\)\|', text)[1].strip()
        elif text.startswith('#') or len(text) <= 72:
            label = text
        else:
            label = text[:72] + '…'
        entries.append(f'{number}: {label}')
    return ('\n'.join(entries) + '\n').encode('utf-8')


def build(projection, *, selected, role, baseline, chapter21, budget=BUDGET, reserve=16384):
    if not selected or role == 'builder':
        return None
    if role not in ('direct', 'prompt-agent'):
        raise ValueError('Explicit reader role required')
    if type(budget) is not int or type(reserve) is not int or reserve < 0 or budget <= reserve:
        raise ValueError('Invalid instruction budget/reserve')
    p = d.Projection.load(projection)
    plan = d.make_plan(p, 'prerequisites', baseline=baseline, chapter21=chapter21)
    frames = b''.join(plan.output(i) for i in range(1, len(plan.pages)+1))
    plan.check(frames)
    b2 = d.segment(p.lines, *B2)
    core = frames + b2
    locator = part1_locator(p)
    ident = d.sha(core)
    header = (
        '# Generated AIPF 8.11 startup context — explicitly selected Praxis only\n\n'
        'This exact-text transport is informational until the decision owner explicitly selects it. '
        'It supplies canonical rules, not project authority or a preflight decision. '
        'Do not apply it to an independent Builder or unrelated work. '
        'Read the operational entry and complete applicable rules below before ordinary project observation. '
        'Preliminary selection is not confirmed routing. Do not rely on previous delivery records after context loss. '
        'Additional rules remain available through framework_delivery.py (rules stage or full canonical fallback); '
        'no target observation while required rules, identity or authority are unresolved. '
        'A footer alone does not prove complete delivery or consultation. '
        "If startup delivery is incomplete, resolve the selected Praxis resource root, retrieve the current prerequisite plan, and reconcile actual visible pages in order before reading the PCR or observing the target. Request one page per model-visible tool response; never batch pages. Check the expected plan ID, page number, complete ranges and content, and any host truncation warning; recover the specific incomplete or missing page before proceeding. If the host cannot deliver a whole page, use a smaller supported cap and restart verification against the new plan, or use verified bounded canonical fallback. If required text remains unavailable, stop. Do not use locally regenerated output as a receipt for what the model received.\n\n"
        f'Canonical DOCX SHA256: {d.SOURCE_SHA}\n'
        f'Canonical projection SHA256: {d.CANONICAL_SHA}\n'
        f'Prerequisite plan: {plan.id}\n'
        f'Preliminary baseline: {baseline}; Chapter 21.1: {chapter21}; reader role: {role}\n'
        f'Startup body SHA256: {ident}\n\n'
        'BEGIN STARTUP CANONICAL TEXT\n'
    ).encode('utf-8')
    footer = f'END STARTUP CANONICAL TEXT {ident}\n'.encode('ascii')
    navigation = (
        'BEGIN PART 1 LOCATOR (navigation only; not canonical rule text)\n'
        'At Operational entry Step 4, screen the complete Part 1 section, rule-heading and table-row inventory, not only section headings or previously selected views. For any change or verification, screen all Section 7 rows; read the complete applicable rows and referenced dependencies, or the whole family when individual applicability remains uncertain. Reconcile actual visible coverage before the matching Preflight, including dependencies introduced by the selected treatment and planned evidence. Reuse exact still-valid text; do not create a separate report or repeat reads merely to record compliance. If required text remains unavailable, stop affected work.\n'
        'Line numbers identify the verified canonical projection. Prose prefixes are abbreviated; table rows show first-cell labels.\n'
    ).encode('utf-8') + locator + b'END PART 1 LOCATOR\n\n'
    # Keep canonical framing intact; the locator is not counted as delivered rules.
    marker = b'BEGIN STARTUP CANONICAL TEXT\n'
    packet = header.replace(marker, navigation + marker, 1) + core + footer
    if len(packet) + reserve > budget:
        raise ValueError('Startup packet exceeds declared instruction budget minus reserve; do not truncate')
    return packet, {'framework_version':d.VERSION,'canonical_sha256':d.CANONICAL_SHA,
                    'docx_sha256':d.SOURCE_SHA,'plan_id':plan.id,'mode':p.mode,
                    'body_sha256':ident,'packet_sha256':d.sha(packet),'packet_bytes':len(packet),
                    'pages':len(plan.pages),'ranges':list(plan.ranges)+[B2],
                    'locator_sha256':d.sha(locator),'locator_bytes':len(locator),
                    'declared_project_doc_max_bytes':budget,'reserve_bytes':reserve,
                    'baseline':baseline,'chapter21':chapter21,'role':role,
                    'actual_host_delivery_verified':False,'authority_or_attention_established':False}

def stage(out, packet, meta):
    """Prepare a new directory only; never overwrite existing project instructions."""
    out = Path(out)
    out.mkdir(exist_ok=False)
    (out / '.codex').mkdir()
    (out / '.codex/config.toml').write_bytes(
        f"project_doc_max_bytes = {meta['declared_project_doc_max_bytes']}\n".encode('ascii'))
    (out / 'startup-expected.json').write_bytes((json.dumps(meta, indent=2) + '\n').encode('utf-8'))
    # Publish instructions last. An incomplete directory is not a ready host packet.
    (out / 'AGENTS.md').write_bytes(packet)


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--projection',type=Path,default=Path(__file__).resolve().parents[1] / 'framework/references')
    ap.add_argument('--selected',action='store_true')
    ap.add_argument('--role',choices=['direct','prompt-agent','builder'],required=True)
    ap.add_argument('--baseline',choices=['11','12','unknown'],required=True)
    ap.add_argument('--chapter21',choices=['active','inactive','unknown'],required=True)
    ap.add_argument('--budget',type=int,default=BUDGET)
    ap.add_argument('--reserve',type=int,default=16384)
    output = ap.add_mutually_exclusive_group()
    output.add_argument('--metadata',action='store_true')
    output.add_argument('--out',type=Path,help='New staging directory; never overwrite an existing workspace')
    a=ap.parse_args()
    try:
        result=build(a.projection,selected=a.selected,role=a.role,baseline=a.baseline,chapter21=a.chapter21,budget=a.budget,reserve=a.reserve)
        if result is None:
            return 0
        packet,meta=result
        if a.out is not None:
            stage(a.out, packet, meta)
            sys.stdout.buffer.write((json.dumps(meta,indent=2)+'\n').encode('utf-8'))
        else:
            sys.stdout.buffer.write((json.dumps(meta,indent=2)+'\n').encode('utf-8') if a.metadata else packet)
        return 0
    except (ValueError,OSError) as e:
        print(f'INITIALIZATION BLOCKED: {e}',file=sys.stderr)
        return 2
if __name__=='__main__':
    raise SystemExit(main())
