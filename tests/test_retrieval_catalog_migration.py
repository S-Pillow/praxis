"""Historical corpus isolation and exact description-only recovery evidence."""
import json
import pathlib
import shutil
import tempfile
import unittest

from scripts.retrieval_benchmark import (
    HISTORICAL_CATALOG, HISTORICAL_CATALOG_IDENTITY, Implementation, ROOT,
    catalog_identity, stage_historical_catalog,
)
from scripts.search_catalog import load_catalog, rank_entries, reference


class RetrievalCatalogMigrationTests(unittest.TestCase):
    def test_manifest_accounts_for_exact_description_delta(self):
        manifest = json.loads((ROOT / 'docs/V17-DESCRIPTION-RECOVERY-MANIFEST.json').read_text(encoding='utf-8'))
        recovered = {item['catalog_id']: item for item in manifest['recoveries']}
        self.assertEqual(len(recovered), len(manifest['recoveries']))
        self.assertEqual(manifest['source_upstream_commit'], '1b3832c3452720f028a96b1bdab805ecc1aa3213')
        # Reverse only the independently reviewed template vocabulary delta
        # before checking the complete historical description migration.
        template_manifest = json.loads((ROOT / 'docs/V17-TEMPLATE-VOCABULARY.json').read_text(encoding='utf-8'))
        templates = {item['catalog_id']: item for item in template_manifest['records']}
        self.assertEqual(len(templates), len(template_manifest['records']))
        reversed_ids = set()
        changed = set()
        for filename in ('open-design-templates.json', 'open-design-skills.json'):
            archived = ROOT / HISTORICAL_CATALOG / 'entries' / filename
            old = json.loads(archived.read_bytes())
            current = json.loads((ROOT / 'catalog' / 'entries' / filename).read_bytes())
            self.assertEqual([e['catalog_id'] for e in current], [e['catalog_id'] for e in old])
            for before, after in zip(old, current):
                if filename == 'open-design-templates.json' and after['catalog_id'] in templates:
                    item = templates[after['catalog_id']]
                    allowed = {'keywords', 'related_entry_ids', 'review_notes'}
                    self.assertEqual(set(item['before']), allowed)
                    self.assertEqual(set(item['after']), allowed)
                    self.assertEqual({k: after[k] for k in allowed}, item['after'])
                    after = {**after, **item['before']}
                    reversed_ids.add(after['catalog_id'])
                if before == after:
                    continue
                cid = before['catalog_id']
                item = recovered[cid]
                self.assertEqual(before['description'], item['old_description'])
                self.assertIn(before['description'], ('|', '>'))
                self.assertEqual(after['description'], item['recovered_description'])
                self.assertGreater(len(after['description']), 4)
                self.assertEqual(after['source_path_or_key'], item['source_path'])
                self.assertEqual(after['source_ref'], item['source_ref'])
                self.assertRegex(item['source_blob_sha1'], r'^[0-9a-f]{40}$')
                self.assertEqual(after, {**before, 'description': item['recovered_description']})
                changed.add(cid)
        self.assertEqual(reversed_ids, set(templates))
        self.assertEqual(changed, set(recovered))
        self.assertEqual(len(changed), 242)
        for filename, expected in (('open-design-templates.json', 107), ('open-design-skills.json', 135)):
            current = json.loads((ROOT / 'catalog' / 'entries' / filename).read_bytes())
            self.assertFalse([e['catalog_id'] for e in current if e['description'].strip() in ('|', '>')])
            self.assertEqual(sum(e['catalog_id'] in changed for e in current), expected)

    def test_default_current_and_explicit_historical_working_tree(self):
        live = catalog_identity(ROOT)
        self.assertNotEqual(live, HISTORICAL_CATALOG_IDENTITY)
        with Implementation('working-tree') as impl:
            self.assertEqual(impl.catalog_variant, 'current')
            self.assertEqual(catalog_identity(impl.workdir), live)
        with Implementation('working-tree', catalog_variant='historical') as impl:
            self.assertEqual(impl.catalog_variant, 'historical')
            self.assertEqual(catalog_identity(impl.workdir), HISTORICAL_CATALOG_IDENTITY)
            rows = {e['catalog_id']: e for e in load_catalog(impl.workdir / 'catalog' / 'entries')}
            self.assertEqual(len(rows), 5500)
            self.assertEqual(rows['open-design:templates:blog-post']['description'], '|')
            self.assertEqual(rows['open-design:skills:shader-dev']['description'], '|')

    def test_pinned_default_and_explicit_live_variant(self):
        with Implementation('v0.2') as impl:
            self.assertEqual(catalog_identity(impl.workdir), HISTORICAL_CATALOG_IDENTITY)
        with Implementation('v0.2', catalog_variant='current') as impl:
            self.assertEqual(catalog_identity(impl.workdir), catalog_identity(ROOT))

    def test_tampered_retained_blob_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp) / 'source'
            shutil.copytree(ROOT / 'catalog' / 'entries', root / 'catalog' / 'entries')
            shutil.copytree(ROOT / HISTORICAL_CATALOG, root / HISTORICAL_CATALOG)
            archived = root / HISTORICAL_CATALOG / 'entries' / 'open-design-templates.json'
            archived.write_bytes(archived.read_bytes() + b' ')
            with self.assertRaisesRegex(ValueError, 'Historical catalog blob mismatch: open-design-templates.json'):
                stage_historical_catalog(root, pathlib.Path(tmp) / 'work')

    def test_direct_search_can_find_recovered_description_terms(self):
        rows = load_catalog()
        for query, kind, cid in (
            ('masthead pull quotes author byline related posts', 'template', 'open-design:templates:blog-post'),
            ('GLSL ray marching fluid simulation', 'design_knowledge', 'open-design:skills:shader-dev'),
        ):
            with self.subTest(cid=cid):
                hits = rank_entries(query, rows, entry_type=kind, limit=5)
                result = next((reference(row, score) for score, row in hits if row['catalog_id'] == cid), None)
                self.assertIsNotNone(result, [row['catalog_id'] for _, row in hits])
                self.assertEqual(result['redistribution_status'], 'reference_only')


if __name__ == '__main__':
    unittest.main()
