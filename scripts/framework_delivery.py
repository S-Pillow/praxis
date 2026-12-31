#!/usr/bin/env python3
"""AIPF 8.12 exact-text delivery for explicitly selected Praxis readers.

Pure local transport. The owner/agent selects framework, route and rules;
this module never reads target-project state or grants authority. A verified
transcript proves bytes and order only, not model attention or rule closure.
"""
import argparse
import hashlib
import json
import re
from pathlib import Path
import sys
from dataclasses import dataclass

VERSION = '8.12'
SOURCE_SHA = 'ab0254a51dac238adc9c0fb567e21828afd0be8e20f0b76d1af334b9ae4567bf'
CANONICAL_SHA = 'ed01643faeb850a519e0ec043887417d118b39100af0f47c2f2c4b62b055cb56'
MANIFEST_SHA = '645de270f1b3e36761ae761b580c40fe4028f67fb142271deb9251748fbfc60b'
# Locator ranges for the pinned canonical bytes, usable without the selective index.
ENTRY = (11, 42)
CORE = (59, 589)
BASELINES = {'11': (590, 613), '12': (614, 639)}
CAPABILITY = (1120, 1139)
# Operational entry steps 1 and 2: exact source ranges, not a new routing rule.
# Full phase family; quota rows included even if resource consequences are unknown.
# v8.12 Step 2 includes complete Section 5.3 discretion before material selection.
PREREQUISITES = (
    (1, 10), ENTRY, (108, 137), (416, 458),
    (84, 91), (93, 93), (106, 106),
    (208, 213), (216, 217), (226, 226), (228, 228), (230, 230),
    (285, 302), (303, 332), (333, 344), (345, 350), (138, 207),
)
MIN_OUTPUT = 4096
MAX_OUTPUT = 8192


def sha(data):
    return hashlib.sha256(data).hexdigest()


def read_inside(root, relative):
    """Reject escaped resource paths rather than reading unrelated files."""
    path = (root / relative).resolve(strict=True)
    if not path.is_relative_to(root) or not path.is_file():
        raise ValueError('Resource outside selected projection or not a file')
    return path.read_bytes()


@dataclass(frozen=True)
class Projection:
    lines: tuple
    manifest: dict | None
    mode: str

    @classmethod
    def load(cls, root):
        root = Path(root).resolve(strict=True)
        canonical = read_inside(root, 'canonical.md')
        if sha(canonical) != CANONICAL_SHA:
            raise ValueError('Canonical projection identity mismatch; stop')
        canonical.decode('utf-8', errors='strict')
        lines = tuple(canonical.splitlines(keepends=True))
        if len(lines) != 1455:
            raise ValueError('Canonical line count mismatch')
        manifest = None
        try:
            raw = read_inside(root, 'manifest.json')
            if sha(raw) != MANIFEST_SHA:
                raise ValueError('Selective manifest identity mismatch')
            index = json.loads(raw)
            if (index['framework_version'], index['canonical_docx_sha256'],
                index['projection_sha256']) != (VERSION, SOURCE_SHA, CANONICAL_SHA):
                raise ValueError('Selective identity mismatch')
            manifest = index
        except (OSError, ValueError):
            return cls(lines, None, 'canonical-fallback-index-unavailable')
        try:
            for rec in manifest['partitions'].values():
                expected = b''.join(lines[rec['first_line'] - 1:rec['last_line']])
                if read_inside(root, rec['path']) != expected:
                    raise ValueError('Selective partition mismatch')
        except (OSError, ValueError):
            return cls(lines, manifest, 'canonical-fallback-partition-unavailable')
        return cls(lines, manifest, 'selective-verified')

    def ranges(self, stage, baseline=None, chapter21=None, bypass=False, views=()):
        if stage == 'prerequisites':
            if baseline not in ('11', '12', 'unknown') or chapter21 not in ('active', 'inactive', 'unknown'):
                raise ValueError('Explicit preliminary baseline and Chapter 21.1 applicability required')
            if views:
                raise ValueError('Views belong to rules stage')
            if self.mode == 'selective-verified':
                ranges = list(PREREQUISITES)
                if bypass:
                    ranges.insert(4, (562, 589))
            else:
                # Full Part 1 and entry before decisions, not merely the damaged view.
                ranges = [(1, 10), ENTRY, CORE]
            ranges.extend(BASELINES.values() if baseline == 'unknown' else [BASELINES[baseline]])
            if chapter21 != 'inactive':
                ranges.append(CAPABILITY)
        elif stage == 'rules':
            if baseline or chapter21 or bypass or not views:
                raise ValueError('Rules stage requires explicit view IDs only')
            if self.manifest is None:
                raise ValueError('Selective index unavailable; use full canonical stage')
            if len(views) != len(set(views)):
                raise ValueError('Duplicate view selection')
            ranges = []
            for view in views:
                rec = self.manifest['views'].get(view) or self.manifest['partitions'].get(view)
                if rec is None:
                    raise ValueError(f'Unknown exact view: {view}')
                ranges.append((rec['first_line'], rec['last_line']))
        elif stage == 'full':
            if baseline or chapter21 or bypass or views:
                raise ValueError('Full stage does not take selection arguments')
            ranges = [(1, len(self.lines))]
        else:
            raise ValueError('Unknown stage')
        return tuple(ranges)


def segment(lines, first, last):
    data = b''.join(lines[first-1:last])
    return (f'RANGE {first}-{last} bytes={len(data)} sha256={sha(data)}\n'.encode('ascii') + data)


def frame(plan_id, mode, index, count, body):
    tag = f'{plan_id} {index}/{count}'
    return (f'BEGIN AIPF {VERSION} {mode} {tag} body_sha256={sha(body)}\n'.encode('ascii')
            + body + f'END AIPF {tag}\n'.encode('ascii'))


@dataclass(frozen=True)
class Plan:
    id: str
    mode: str
    stage: str
    ranges: tuple
    pages: tuple
    max_output: int
    held: tuple = ()
    omitted: tuple = ()

    def output(self, page):
        if type(page) is not int or not 1 <= page <= len(self.pages):
            raise ValueError('Page out of bounds')
        return frame(self.id, self.mode, page, len(self.pages), self.pages[page-1])

    def summary(self):
        return {'framework_version': VERSION, 'canonical_docx_sha256': SOURCE_SHA,
                'canonical_projection_sha256': CANONICAL_SHA, 'mode': self.mode,
                'stage': self.stage, 'plan_id': self.id, 'pages': len(self.pages),
                'max_output_bytes': self.max_output, 'ranges': self.ranges,
                'delivery_only': True, 'authority_or_read_receipt': False,
                **({'held_plan_ids': self.held, 'omitted_as_held': self.omitted,
                    'held_text_note': 'Valid only while that exact text is still in reliable context; '
                                      'after any context loss request the route without --held'}
                   if self.held else {})}

    def check_page(self, page, observed):
        """Compare one actual captured page, not regenerated stdout or a footer alone."""
        expected = self.output(page)
        if observed != expected:
            raise ValueError('Incomplete, changed, or unexpected page delivery')
        return {'transport_page_complete': True, 'plan_id': self.id, 'page': page,
                'pages': len(self.pages), 'bytes': len(observed),
                'model_attention_or_authority_established': False}

    def check(self, transcript):
        """Exact raw tool stdout, in order; no normalized or reconstructed receipts."""
        expected = b''.join(self.output(i) for i in range(1, len(self.pages)+1))
        if transcript != expected:
            raise ValueError('Incomplete, changed, duplicated, or out-of-order delivery')
        return {'transport_complete': True, 'plan_id': self.id,
                'pages': len(self.pages), 'bytes': len(transcript),
                'model_attention_or_authority_established': False}



# V17-02/03: explicit route navigation, never an eligibility or authority engine.
PATH_VIEWS = {
    '11': 'paths/11-new-application', '12': 'paths/12-existing-application',
    '13': 'paths/13-documentation', '14': 'paths/14-ui',
    '15': 'paths/15-evidence-integrity', '16': 'paths/16-desktop-packaged',
    '17': 'paths/17-update-delivery', '18': 'paths/18-hosted-live',
    '19': 'paths/19-executor-remote-build', '20': 'paths/20-release-reconciliation',
}


# Explicit universal families named by Operational entry Step 4.
# Full Section 5 universal table; Section 7 is screened by the reader.
COMMON_ROUTE_VIEWS = ('s3', 's5-universal', 's5.3-risk', 's5.3-intent',
                      's5.3-coherence', 's5.3-discretion', 's5.4', 's10')
# Exact named verification rows in the entry's universal control map.
CHANGE_VERIFICATION_VIEWS = ('s7/row/Evidence purpose and sufficiency',
                             's7/row/Observable-contract verification',
                             's7/row/Verification during implementation')
CONDITIONAL_VIEWS = {
    'semantic-negative': ('b5',),
    'artifact-deployment': ('b3',),
    'rollback': ('b4',),
    'third-party-diagnosis': ('s7.1',),
    'stop-conflict': ('s5.1', 's5.2'),
    'correction': ('s5.3-correction',),
    'constraints': ('s5.3-constraints',),
    'acceptance-challenge': ('s5.3-challenge',),
    'recurrence': ('s5.3-recurrence',),
    'supplemental-gate': ('s4.2',),
}


def locator_entries(projection, first=CORE[0], last=CORE[1]):
    """Shared nonnormative locator for every meaningful Part 1 source line."""
    if not CORE[0] <= first <= last <= CORE[1]:
        raise ValueError('Locator bounds must stay within Part 1')
    for number in range(first, last + 1):
        text = projection.lines[number-1].decode('utf-8').strip()
        if not text or (text.startswith('|') and set(text) <= set('|-: ')):
            continue
        if text.startswith('|'):
            label = re.split(r'(?<!\\)\|', text)[1].strip()
        elif text.startswith('#') or len(text) <= 72:
            label = text
        else:
            label = text[:72] + '…'
        yield f'{number}: {label}'


def locator_pages(projection, cap=MAX_OUTPUT):
    """Bounded navigation pages, not canonical transport or rule coverage."""
    if type(cap) is not int or not MIN_OUTPUT <= cap <= MAX_OUTPUT:
        raise ValueError('Output cap must be between 4096 and 8192 bytes')
    entries = [x.encode('utf-8') + b'\n' for x in locator_entries(projection)]
    # Include identity and page envelope in the bound.
    reserve = 256
    pages, chunk = [], b''
    for entry in entries:
        if len(entry) > cap - reserve:
            raise ValueError('Locator entry exceeds page bound')
        if len(chunk) + len(entry) > cap - reserve:
            pages.append(chunk)
            chunk = b''
        chunk += entry
    if chunk:
        pages.append(chunk)
    ident = sha(json.dumps({'canonical': CANONICAL_SHA, 'cap': cap,
                            'pages': [sha(p) for p in pages]},
                           sort_keys=True).encode('ascii'))
    framed = tuple((f'LOCATOR ONLY {ident} {i}/{len(pages)} (not rule text)\n'.encode('ascii')
                    + p + b'END LOCATOR\n') for i,p in enumerate(pages,1))
    if any(len(p) > cap for p in framed):
        raise ValueError('Locator output bound exceeded')
    return ident, framed


def unique_ranges(ranges):
    """Stable first-occurrence order, preserving whole canonical lines."""
    seen = set()
    result = []
    for first, last in ranges:
        start = None
        for n in range(first, last + 1):
            if n in seen:
                if start is not None:
                    result.append((start, n - 1))
                    start = None
            else:
                seen.add(n)
                if start is None:
                    start = n
        if start is not None:
            result.append((start, last))
    return tuple(result)


def merge_adjacent(ranges):
    result = []
    for first, last in sorted(ranges):
        if result and first <= result[-1][1] + 1:
            result[-1] = (result[-1][0], max(last, result[-1][1]))
        else:
            result.append((first, last))
    return tuple(result)


def route_ranges(projection, *, baseline, role, groups, treatment=None,
                 chapters=(), views=(), batch=False, visual=False,
                 change_verification=False, conditions=()):
    """Known entry dependencies for an explicitly selected route.

    No selection of applicable rules or confirmation of Compact eligibility.
    The caller must screen Part 1 and select task-sensitive dependencies.
    """
    if projection.mode != 'selective-verified':
        raise ValueError('Route index unavailable; use canonical full-load fallback')
    if baseline not in ('11', '12') or role not in ('direct', 'prompt-agent'):
        raise ValueError('Explicit confirmed baseline and procedural reader required')
    groups, chapters, views, conditions = tuple(groups), tuple(chapters), tuple(views), tuple(conditions)
    if len(conditions) != len(set(conditions)) or set(conditions) - CONDITIONAL_VIEWS.keys():
        raise ValueError('Unknown or duplicate conditional family')
    # Section 8 Order 5 determines Chapter 20 activation. A stop/conflict
    # family may be needed without full reconciliation; never infer activation.
    if len(groups) != len(set(groups)) or set(groups) - {'platform', 'orchestration'}:
        raise ValueError('Unknown or duplicate Chapter 21 group')
    if ('orchestration' in groups) != (role == 'prompt-agent'):
        raise ValueError('Reader role and orchestration group conflict')
    if len(chapters) != len(set(chapters)) or set(chapters) - set('13 14 15 16 17 18 19 20'.split()):
        raise ValueError('Unknown or duplicate companion chapter')
    if visual and ('14' not in chapters or not groups):
        raise ValueError('Explicit Chapter 14 and Chapter 21 activation required for visual controls')
    if len(views) != len(set(views)):
        raise ValueError('Duplicate explicit view')
    if treatment not in (None, 'compact', 'managed'):
        raise ValueError('Unknown treatment')
    if treatment is None:
        if chapters or views or visual or change_verification or conditions:
            raise ValueError('Treatment-selection plan accepts no execution dependencies')
        ids = ['s9.1', 's9.2'] + (['s9.4'] if batch else [])
        return projection.ranges('rules', views=ids)
    if treatment == 'managed' and batch:
        raise ValueError('Managed treatment cannot authorize a batch; reconcile and split under Sections 9.2 and 9.4')
    # Operational entry steps 3/4; selected full path(s), applicable groups,
    # shared definitions and explicit task-sensitive dependencies. Never infer
    # that this list completes the semantic applicability screen.
    ids = ['s9.1', 's9.2']
    if batch:
        ids.append('s9.4')
    if treatment == 'compact':
        ids.append('s9.3')
    ids += [PATH_VIEWS[baseline]] + [PATH_VIEWS[c] for c in chapters]
    ranges = list(projection.ranges('rules', views=ids))
    if groups:
        ranges.append((1116, 1119))
        ranges.append(CAPABILITY)
        if 'orchestration' in groups:
            ranges.extend(projection.ranges('rules', views=['ch21.2', 'ch21.2a', 'ch21.2b']))
        ranges.append((1216, 1221))
        if 'platform' in groups:
            ranges.append((1222, 1225))
        if 'orchestration' in groups:
            ranges.append((1226, 1229) if treatment == 'managed' else (1230, 1233))
        if visual:
            ranges.extend(projection.ranges('rules', views=['ch21.4']))
    # The entry expressly names these common controls. Their inclusion is
    # navigation, not a determination that each conditional subrule applies.
    ranges.extend(projection.ranges('rules', views=COMMON_ROUTE_VIEWS))
    if change_verification:
        ranges.extend(projection.ranges('rules', views=CHANGE_VERIFICATION_VIEWS))
    for condition in conditions:
        ranges.extend(projection.ranges('rules', views=CONDITIONAL_VIEWS[condition]))
    # Explicitly chosen Part 1 rules and other dependencies precede forms.
    # Reject alternate baseline or inactive Chapter 21 material via --view.
    # Full fallback remains the separate legacy command.
    for view in views:
        r = projection.ranges('rules', views=[view])[0]
        if r[0] < 59 or r[1] > 1394 or (r[0] <= 1255 and r[1] >= 1116):
            raise ValueError('Use route controls for Chapter 21; explicit views must be rule/form dependencies')
        if r[0] <= 1115 and r[1] >= 590:
            raise ValueError('Use baseline/companion chapter arguments for path selection')
        ranges.append(r)
    ranges.append((1256, 1259))
    ranges.extend(projection.ranges('rules', views=['preflight', 'pcr', 'b1', 'b2', 't1']))
    return unique_ranges(ranges)


def diagnose_pages(plan, observations):
    """Ordered captured frames, with no inference about attention or authority.

    observations: iterable of (declared page number, actual raw bytes).
    Accept only the contiguous valid prefix; report all invalid/duplicate/order
    errors. Recovery requires reconciling actual sequence, not replaying a
    fabricated transcript.
    """
    prefix = 0
    seen = set()
    issues = []
    for number, raw in observations:
        if type(number) is not int or not 1 <= number <= len(plan.pages):
            issues.append({'page': number, 'reason': 'out_of_bounds'})
            continue
        if number in seen:
            issues.append({'page': number, 'reason': 'duplicate'})
        seen.add(number)
        if raw != plan.output(number):
            issues.append({'page': number, 'reason': 'invalid_bytes'})
            continue
        if number != prefix + 1:
            issues.append({'page': number, 'reason': 'out_of_order'})
            continue
        prefix += 1
    return {'plan_id': plan.id, 'verified_ordered_prefix': prefix,
            'remaining_pages': list(range(prefix + 1, len(plan.pages) + 1)),
            'next_page': prefix + 1 if prefix < len(plan.pages) else None,
            'issues': issues, 'transport_complete': prefix == len(plan.pages) and not issues,
            'model_attention_or_authority_established': False}

def held_ranges(projection, plan_ids, cap):
    """Ranges of earlier plans the reader says are still in reliable context.

    The reader supplies IDs it actually received. An ID is matched to the only
    plans that precede a route, so a guessed or stale one is rejected.
    """
    if len(plan_ids) != len(set(plan_ids)):
        raise ValueError('Duplicate held plan')
    known = {}
    for size in dict.fromkeys((cap, MAX_OUTPUT)):
        for baseline in ('11', '12', 'unknown'):
            for chapter21 in ('active', 'inactive', 'unknown'):
                for bypass in (False, True):
                    plan = make_plan(projection, 'prerequisites', baseline=baseline, chapter21=chapter21,
                                     bypass=bypass, max_output=size)
                    known[plan.id] = plan.ranges
        for baseline in ('11', '12'):
            for role, groups in (('direct', ()), ('direct', ('platform',)), ('prompt-agent', ('orchestration',)),
                                 ('prompt-agent', ('platform', 'orchestration')), ('prompt-agent', ('orchestration', 'platform'))):
                for batch in (False, True):
                    plan = make_plan(projection, 'treatment', baseline=baseline, role=role, groups=groups,
                                     batch=batch, max_output=size)
                    known[plan.id] = plan.ranges
    unknown = [i for i in plan_ids if i not in known]
    if unknown:
        raise ValueError('Held plan is not a current prerequisite or treatment plan; request the text again')
    return tuple(r for i in plan_ids for r in known[i])


def make_plan(projection, stage, *, baseline=None, chapter21=None, bypass=False,
              views=(), max_output=MAX_OUTPUT, role=None, groups=(), treatment=None,
              chapters=(), batch=False, visual=False, change_verification=False,
              conditions=(), held=()):
    if type(max_output) is not int or not MIN_OUTPUT <= max_output <= MAX_OUTPUT:
        raise ValueError('Output cap must be between 4096 and 8192 bytes')
    if stage in ('treatment', 'route'):
        if chapter21 is not None or bypass or (stage == 'route') != (treatment is not None):
            raise ValueError('Use explicit route arguments; prerequisites are a separate stage')
        ranges = route_ranges(projection, baseline=baseline, role=role, groups=groups,
                              treatment=treatment, chapters=chapters, views=views,
                              batch=batch, visual=visual, change_verification=change_verification,
                              conditions=conditions)
    else:
        if held:
            raise ValueError('Held plans apply to the route stage')
        if role or groups or treatment or chapters or batch or visual or change_verification or conditions:
            raise ValueError('Route arguments belong to treatment/route stages')
        ranges = projection.ranges(stage, baseline, chapter21, bypass, views)
    held, omitted = tuple(held), ()
    if held:
        if stage != 'route':
            raise ValueError('Held plans apply to the route stage')
        already = unique_ranges(held_ranges(projection, held, max_output))
        remaining = unique_ranges(already + ranges)[len(already):]
        kept = {n for a, b in remaining for n in range(a, b + 1)}
        omitted = unique_ranges([(n, n) for a, b in ranges for n in range(a, b + 1) if n not in kept])
        omitted = merge_adjacent(omitted)
        ranges = remaining
    # Reserve envelope space including maximum possible page numbers. No UTF-8,
    # line or table row is cut. A large canonical family can span several pages.
    reserve = len(frame('0'*64, projection.mode, 999999, 999999, b''))
    budget = max_output - reserve
    pages, chunks = [], []
    current = 0
    for first, last in ranges:
        start = first
        while start <= last:
            end = start
            chosen = b''
            while end <= last:
                candidate = segment(projection.lines, start, end)
                if current + len(candidate) > budget:
                    break
                chosen = candidate
                end += 1
            if not chosen:
                if not chunks:
                    raise ValueError('Complete canonical line exceeds page budget')
                pages.append(b''.join(chunks))
                chunks, current = [], 0
                continue
            chunks.append(chosen)
            current += len(chosen)
            start = end
            if start <= last:
                pages.append(b''.join(chunks))
                chunks, current = [], 0
    if chunks:
        pages.append(b''.join(chunks))
    identity = json.dumps({'canonical': CANONICAL_SHA, 'mode': projection.mode,
                           'stage': stage, 'ranges': ranges, 'cap': max_output,
                           'pages': [sha(p) for p in pages]}, separators=(',', ':'),
                          sort_keys=True).encode('ascii')
    if stage in ('treatment', 'route'):
        identity += json.dumps({'baseline': baseline, 'role': role, 'groups': list(groups),
                                'treatment': treatment, 'chapters': list(chapters),
                                'views': list(views), 'batch': batch, 'visual': visual,
                                'change_verification': change_verification, 'conditions': list(conditions),
                                **({'held': list(held)} if held else {})},
                               sort_keys=True, ensure_ascii=True).encode('ascii')
    plan = Plan(sha(identity), projection.mode, stage, ranges, tuple(pages), max_output, held, omitted)
    if any(len(plan.output(i)) > max_output for i in range(1, len(pages)+1)):
        raise ValueError('Output bound exceeded')
    return plan


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['plan', 'page', 'check', 'check-page', 'recover', 'locator'])
    parser.add_argument('--projection', type=Path, required=True)
    parser.add_argument('--stage', choices=['prerequisites', 'rules', 'full', 'treatment', 'route'])
    parser.add_argument('--baseline', choices=['11', '12', 'unknown'])
    parser.add_argument('--chapter21', choices=['active', 'inactive', 'unknown'])
    parser.add_argument('--bypass', action='store_true')
    parser.add_argument('--view', action='append', default=[])
    parser.add_argument('--max-output', type=int, default=MAX_OUTPUT)
    parser.add_argument('--role', choices=['direct', 'prompt-agent'])
    parser.add_argument('--group', action='append', choices=['platform', 'orchestration'], default=[])
    parser.add_argument('--treatment', choices=['compact', 'managed'])
    parser.add_argument('--chapter', action='append', default=[])
    parser.add_argument('--batch', action='store_true')
    parser.add_argument('--visual', action='store_true')
    parser.add_argument('--change-verification', action='store_true')
    parser.add_argument('--condition', action='append', choices=sorted(CONDITIONAL_VIEWS), default=[])
    parser.add_argument('--held', action='append', default=[], metavar='PLAN_ID',
                        help='Prerequisite or treatment plan whose exact text is still in reliable context (route stage)')
    parser.add_argument('--plan-id')
    parser.add_argument('--page', type=int)
    args = parser.parse_args(argv)
    try:
        projection = Projection.load(args.projection)
        if args.command == 'locator':
            if any((args.stage, args.baseline, args.chapter21, args.bypass, args.view, args.role, args.group,
                    args.treatment, args.chapter, args.batch, args.visual, args.change_verification, args.condition, args.held)):
                raise ValueError('Locator takes only projection, cap, and optional page/identity')
            ident, pages = locator_pages(projection, args.max_output)
            if args.page is None:
                if args.plan_id:
                    raise ValueError('Locator summary takes no identity')
                print(json.dumps({'locator_id': ident, 'pages': len(pages), 'navigation_only': True,
                                  'canonical_projection_sha256': CANONICAL_SHA}))
            else:
                if args.plan_id != ident or not 1 <= args.page <= len(pages):
                    raise ValueError('Locator identity or page mismatch')
                sys.stdout.buffer.write(pages[args.page-1])
            return 0
        if args.stage is None:
            raise ValueError('Explicit delivery stage required')
        plan = make_plan(projection, args.stage,
                         baseline=args.baseline, chapter21=args.chapter21, bypass=args.bypass,
                         views=args.view, max_output=args.max_output, role=args.role, groups=args.group,
                         treatment=args.treatment, chapters=args.chapter, batch=args.batch,
                         visual=args.visual, change_verification=args.change_verification,
                         conditions=args.condition, held=args.held)
        if args.command == 'plan':
            if args.plan_id or args.page is not None:
                raise ValueError('Plan command takes no plan ID or page')
            print(json.dumps(plan.summary(), ensure_ascii=True, separators=(',', ':')))
        else:
            if args.plan_id != plan.id:
                raise ValueError('Plan identity changed or missing; stop and reconcile')
            if args.command == 'page':
                sys.stdout.buffer.write(plan.output(args.page))
            elif args.command == 'check-page':
                expected = plan.output(args.page)
                print(json.dumps(plan.check_page(args.page, sys.stdin.buffer.read(len(expected)+1))))
            elif args.command == 'recover':
                if args.page is not None:
                    raise ValueError('Recovery takes ordered JSON page observations on stdin')
                # Bounded JSON input; raw frame bytes encoded as hex, no file reads.
                limit = 4 * (2 * plan.max_output + 128) * len(plan.pages) + 1024
                raw = sys.stdin.buffer.read(limit + 1)
                if len(raw) > limit:
                    raise ValueError('Observation input exceeds bounded recovery limit')
                records = json.loads(raw)
                if not isinstance(records, list):
                    raise ValueError('Expected observation list')
                observations = []
                for rec in records:
                    if not isinstance(rec, dict) or set(rec) != {'page', 'raw_hex'} or type(rec['page']) is not int or not isinstance(rec['raw_hex'], str):
                        raise ValueError('Invalid observation record')
                    observations.append((rec['page'], bytes.fromhex(rec['raw_hex'])))
                print(json.dumps(diagnose_pages(plan, observations)))
            else:
                if args.page is not None:
                    raise ValueError('Check command takes complete transcript, not page')
                expected_bytes = sum(len(plan.output(i)) for i in range(1, len(plan.pages)+1))
                print(json.dumps(plan.check(sys.stdin.buffer.read(expected_bytes+1))))
    except (OSError, ValueError) as exc:
        print(f'DELIVERY BLOCKED: {exc}', file=sys.stderr)
        return 2
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
