#!/usr/bin/env python3
"""AIPF 8.11 exact-text delivery for explicitly selected Praxis readers.

Pure local transport. The owner/agent selects framework, route and rules;
this module never reads target-project state or grants authority. A verified
transcript proves bytes and order only, not model attention or rule closure.
"""
import argparse
import hashlib
import json
from pathlib import Path
import sys
from dataclasses import dataclass

VERSION = '8.11'
SOURCE_SHA = '5dd85d892c9ad6725aacda763aa567b87b7681cd9c4806537424baa504ba09f6'
CANONICAL_SHA = 'b7fe3fc32e6c2efbeda68af9ca7119bfdf138d16395ad663fcd3c9ba5415e4ba'
MANIFEST_SHA = 'e1870c20431286edd212bfebd37a86ece71971e545165ab4aecd4f081e4c6cbb'
# Locator ranges for the pinned canonical bytes, usable without the selective index.
ENTRY = (11, 42)
CORE = (59, 589)
BASELINES = {'11': (590, 613), '12': (614, 639)}
CAPABILITY = (1120, 1139)
# Operational entry steps 1 and 2: exact source ranges, not a new routing rule.
# Full phase family; quota rows included even if resource consequences are unknown.
PREREQUISITES = (
    (1, 10), ENTRY, (108, 137), (416, 458),
    (84, 91), (93, 93), (106, 106),
    (208, 213), (216, 217), (226, 226), (228, 228), (230, 230),
    (303, 332), (333, 344), (345, 350), (138, 207),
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
        if len(lines) != 1454:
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

    def output(self, page):
        if type(page) is not int or not 1 <= page <= len(self.pages):
            raise ValueError('Page out of bounds')
        return frame(self.id, self.mode, page, len(self.pages), self.pages[page-1])

    def summary(self):
        return {'framework_version': VERSION, 'canonical_docx_sha256': SOURCE_SHA,
                'canonical_projection_sha256': CANONICAL_SHA, 'mode': self.mode,
                'stage': self.stage, 'plan_id': self.id, 'pages': len(self.pages),
                'max_output_bytes': self.max_output, 'ranges': self.ranges,
                'delivery_only': True, 'authority_or_read_receipt': False}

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


def make_plan(projection, stage, *, baseline=None, chapter21=None, bypass=False,
              views=(), max_output=MAX_OUTPUT):
    if type(max_output) is not int or not MIN_OUTPUT <= max_output <= MAX_OUTPUT:
        raise ValueError('Output cap must be between 4096 and 8192 bytes')
    ranges = projection.ranges(stage, baseline, chapter21, bypass, views)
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
    plan = Plan(sha(identity), projection.mode, stage, ranges, tuple(pages), max_output)
    if any(len(plan.output(i)) > max_output for i in range(1, len(pages)+1)):
        raise ValueError('Output bound exceeded')
    return plan


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['plan', 'page', 'check', 'check-page'])
    parser.add_argument('--projection', type=Path, required=True)
    parser.add_argument('--stage', choices=['prerequisites', 'rules', 'full'], required=True)
    parser.add_argument('--baseline', choices=['11', '12', 'unknown'])
    parser.add_argument('--chapter21', choices=['active', 'inactive', 'unknown'])
    parser.add_argument('--bypass', action='store_true')
    parser.add_argument('--view', action='append', default=[])
    parser.add_argument('--max-output', type=int, default=MAX_OUTPUT)
    parser.add_argument('--plan-id')
    parser.add_argument('--page', type=int)
    args = parser.parse_args(argv)
    try:
        plan = make_plan(Projection.load(args.projection), args.stage,
                         baseline=args.baseline, chapter21=args.chapter21, bypass=args.bypass,
                         views=args.view, max_output=args.max_output)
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
