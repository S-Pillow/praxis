"""Explicit current inventory expectations, independent of catalog runtime output."""
import json
from pathlib import Path
CONTRACT = json.loads(Path(__file__).with_name('current-catalog-contract.json').read_text(encoding='utf-8'))
CURRENT_RECORDS = CONTRACT['current_records']
DATASET_COUNTS = CONTRACT['datasets']
APPROVED_BUNDLE_IDS = frozenset(CONTRACT['approved_bundle_ids'])
assert sum(DATASET_COUNTS.values()) == CURRENT_RECORDS
