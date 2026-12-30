"""Statements about the bundled samples and the catalog stay true when either changes."""
import json
import re
import unittest
from pathlib import Path

from tests.current_catalog_contract import CURRENT_RECORDS

ROOT = Path(__file__).resolve().parents[1]
EXAMPLES = ROOT / 'catalog/examples'


def read(path):
    return (ROOT / path).read_text(encoding='utf-8')


class BundledSampleFactsTests(unittest.TestCase):
    def test_notices_name_every_bundled_license(self):
        listed = set(re.findall(r'\]\((catalog/examples/[^)]+)\)', read('THIRD_PARTY_NOTICES.md')))
        present = {p.relative_to(ROOT).as_posix() for p in EXAMPLES.rglob('LICENSE*')}
        self.assertEqual(listed, present)

    def test_every_font_and_library_folder_has_a_license(self):
        folders = {p.parent for p in EXAMPLES.rglob('*') if p.suffix in {'.woff2', '.woff', '.ttf', '.otf'}}
        folders |= {p.parent for p in EXAMPLES.rglob('lib') if p.is_dir()}
        # MONOLITH takes its loader from shared-three-r182 and its outlines from shared-type.
        folders.discard(EXAMPLES / 'monolith-lettering')
        self.assertTrue(folders)
        for folder in sorted(folders):
            self.assertTrue(list(folder.glob('LICENSE*')), folder.relative_to(ROOT))

    def test_current_guides_state_the_current_counts(self):
        count = f'{CURRENT_RECORDS:,}'
        for path in ('AGENTS.md', 'catalog/SEARCH.md', 'skills/aipf-ui-ux/SKILL.md', 'ui/catalog-explorer/README.md',
                     'packaging/chatgpt/SKILL.md.in', 'packaging/chatgpt/RESOURCE-MAP.md.in', 'packaging/vscode/README.md.in'):
            self.assertEqual(set(re.findall(r'\b\d,\d{3}\b', read(path))), {count}, path)
        files = len([p for p in (ROOT / 'catalog/entries').glob('*.json') if p.name != 'starter.json'])
        self.assertIn(f'{files} production JSON files', read('packaging/chatgpt/RESOURCE-MAP.md.in'))
        rows = [row for path in (ROOT / 'catalog/entries').glob('praxis-*.json') for row in json.loads(path.read_text(encoding='utf-8'))]
        rows += [row for path in (ROOT / 'catalog/entries').glob('mengto-*.json') for row in json.loads(path.read_text(encoding='utf-8'))]
        pages = [r for r in rows if r['redistribution_status'] == 'approved_for_bundle' and str(r.get('preview_reference') or '').endswith('.html')]
        self.assertIn(f'{len(pages)} cataloged pages', read('packaging/chatgpt/RESOURCE-MAP.md.in'))
        self.assertIn(f'{len(pages)} runnable samples and templates', read('packaging/vscode/README.md.in'))

    def test_the_explorer_names_the_included_framework(self):
        version = json.loads(read('framework/projection-manifest.json'))['framework_version']
        self.assertIn(f'AIPF v{version} remains governing', read('ui/catalog-explorer/app.js'))


if __name__ == '__main__':
    unittest.main()
