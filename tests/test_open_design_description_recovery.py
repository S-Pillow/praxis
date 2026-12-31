"""V17-07 metadata integrity: source blocks, boundaries, and read-only preview."""
import copy
import hashlib
import unittest
from pathlib import PurePosixPath

from scripts.enrich_open_design_references import EXPECTED, parse_skill, plan_description_recovery


def skill(header, lines, newline='\n'):
    return newline.join(['---', 'name: example', f'description: {header}', *lines,
                         'triggers:', '  - other', 'od:', '  description: nested',
                         '---', '', '# Heading', '', 'Body instructions are not the description.', ''])


def row(group='templates', description='|'):
    directory = 'design-templates' if group == 'templates' else 'skills'
    return {'catalog_id': f'open-design:{group}:example', 'description': description,
            'source_repo': 'feimacode/open-design-agent-kit', 'source_ref': EXPECTED,
            'source_path_or_key': f'packages/content/assets/open-design/{directory}/example/SKILL.md',
            'redistribution_status': 'reference_only', 'asset_license_status': 'unresolved'}


class DescriptionExtractionTests(unittest.TestCase):
    def test_literal_and_folded_metadata(self):
        for header in ('|', '>', '|-', '>+', '|2-', '>-2', '| # comment'):
            with self.subTest(header=header):
                parsed = parse_skill(skill(header, ['  An editorial layout,', '  with a headline.', '',
                                                    '  Accessible navigation.']))
                self.assertEqual(parsed, {'name': 'example', 'description':
                    'An editorial layout, with a headline. Accessible navigation.'})

    def test_single_line_and_quotes(self):
        for header in ('A layout: details', '"A layout: details"', "'A layout: details'"):
            with self.subTest(header=header):
                self.assertEqual(parse_skill(skill(header, []))['description'], 'A layout: details')

    def test_crlf_and_unicode(self):
        parsed = parse_skill(skill('>', ['  Café — 纸', '  Responsive typography.'], '\r\n'))
        self.assertEqual(parsed['description'], 'Café — 纸 Responsive typography.')

    def test_missing_or_empty_description_preserves_body_fallback(self):
        for text in (skill('|', []), skill('', []), skill('|', []).replace('description: |\n', '')):
            with self.subTest(text=text):
                self.assertEqual(parse_skill(text)['description'], 'Body instructions are not the description.')

    def test_no_nested_description_or_body_leakage(self):
        parsed = parse_skill(skill('|', ['  Actual source prose.']))
        self.assertEqual(parsed['description'], 'Actual source prose.')
        self.assertEqual(parse_skill('---\nname: example\n---')['name'], 'example')


class RecoveryPlanTests(unittest.TestCase):
    def test_both_groups_preserve_rows_and_source_identity(self):
        raw = skill('|', ['  A verified description.']).encode('utf-8')
        blob = hashlib.sha1(f'blob {len(raw)}\0'.encode('ascii') + raw).hexdigest()
        for group in ('templates', 'skills'):
            with self.subTest(group=group):
                rows = [row(group), row(group, 'Already complete')]
                original = copy.deepcopy(rows)
                reads = []
                def read_source(path):
                    reads.append(path)
                    return raw
                plan = plan_description_recovery(rows, group, read_source)
                self.assertEqual(rows, original)
                self.assertEqual(reads, [PurePosixPath(rows[0]['source_path_or_key'])])
                self.assertEqual(plan['records_examined'], 2)
                self.assertEqual(plan['unresolved'], [])
                self.assertEqual(plan['recoveries'], [{
                    'catalog_id': rows[0]['catalog_id'], 'source_path': rows[0]['source_path_or_key'],
                    'source_blob_sha1': blob, 'old_description': '|',
                    'recovered_description': 'A verified description.'}])

    def test_no_fallback_to_body_in_recovery(self):
        for raw in (skill('|', []), skill('A different scalar', []), skill('>', ['  Wrong marker.'])):
            with self.subTest(raw=raw):
                plan = plan_description_recovery([row()], 'templates', lambda _: raw.encode('utf-8'))
                self.assertEqual(plan['recoveries'], [])
                self.assertEqual(len(plan['unresolved']), 1)

    def test_reject_wrong_pin_repo_or_path_before_source_read(self):
        for key, value in (('source_ref', 'wrong'), ('source_repo', 'other/repo'),
                           ('source_path_or_key', '../SKILL.md'), ('source_path_or_key', '/SKILL.md'),
                           ('source_path_or_key', row('skills')['source_path_or_key'])):
            with self.subTest(key=key, value=value):
                entry = {**row(), key: value}
                with self.assertRaises(ValueError):
                    plan_description_recovery([entry], 'templates', lambda _: self.fail('unexpected read'))


if __name__ == '__main__':
    unittest.main()
