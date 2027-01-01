#!/usr/bin/env python3
"""Build and verify Praxis distribution archives from a committed Git snapshot."""
import argparse
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import re
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
PREFIX = 'praxis/skills/praxis/references/release/'
TEMPLATES = {
    'plugin.json.in': 'praxis/plugin.json',
    'README.md.in': 'praxis/README.md',
    'SKILL.md.in': 'praxis/skills/praxis/SKILL.md',
    'RESOURCE-MAP.md.in': 'praxis/skills/praxis/references/RESOURCE-MAP.md',
    'openai.yaml': 'praxis/skills/praxis/agents/openai.yaml',
    'praxis-icon.svg': 'praxis/assets/praxis-icon.svg',
    # Codex installs local plugins only through a marketplace file. Keep it inside praxis/:
    # OpenAI rejects uploads that have anything beside the plugin folder.
    'marketplace.json': 'praxis/.agents/plugins/marketplace.json',
}
VERSION = re.compile(r'[0-9]+\.[0-9]+\.[0-9]+')


def digest(data):
    return hashlib.sha256(data).hexdigest()


def git(root, *args):
    return subprocess.check_output(['git', *args], cwd=root, stderr=subprocess.PIPE)


def safe_path(path):
    p = PurePosixPath(path)
    if (not path or p.is_absolute() or '\\' in path or ':' in path or
            any(part in ('', '.', '..', '.git') for part in path.split('/')) or
            any(ord(c) < 32 for c in path)):
        raise ValueError('Unsafe archive path: ' + repr(path))
    return path


def blob_sha(data):
    return hashlib.sha1(b'blob ' + str(len(data)).encode('ascii') + b'\0' + data).hexdigest()


def read_zip(data):
    """Reject unsafe/duplicate paths and nonregular members; validate CRC on read."""
    files = {}
    seen = set()
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        for info in archive.infolist():
            name = safe_path(info.filename.rstrip('/'))
            if info.orig_filename != info.filename or name.casefold() in seen:
                raise ValueError('Ambiguous archive member: ' + name)
            seen.add(name.casefold())
            kind = (info.external_attr >> 16) & 0o170000
            if info.is_dir():
                if kind not in (0, 0o040000):
                    raise ValueError('Invalid directory member: ' + name)
                continue
            if kind not in (0, 0o100000):
                raise ValueError('Nonregular archive member: ' + name)
            files[name] = archive.read(info)
    return files


def snapshot(root, ref):
    if not ref or ref.startswith('-'):
        raise ValueError('Provide a Git commit or ref, not an option')
    commit = git(root, 'rev-parse', '--verify', '--end-of-options', ref + '^{commit}').decode().strip()
    tree = git(root, 'rev-parse', commit + '^{tree}').decode().strip()
    expected = {}
    for item in git(root, 'ls-tree', '-r', '-z', commit).split(b'\0'):
        if not item:
            continue
        meta, raw_path = item.split(b'\t', 1)
        mode, kind, sha = meta.decode('ascii').split()
        path = safe_path(raw_path.decode('utf-8'))
        if mode != '100644' or kind != 'blob':
            raise ValueError('Unsupported Git entry: ' + path)
        expected[path] = sha
    # git archive can apply CRLF/export attributes, even when reading a commit.
    # Read the raw object database without filters, using one binary batch.
    request = ('\n'.join(expected.values()) + '\n').encode('ascii')
    stream = io.BytesIO(subprocess.check_output(
        ['git', 'cat-file', '--batch'], cwd=root, input=request, stderr=subprocess.PIPE))
    files = {}
    for path, sha in expected.items():
        header = stream.readline().decode('ascii').rstrip('\n').split()
        if len(header) != 3 or header[:2] != [sha, 'blob']:
            raise ValueError('Unexpected Git object header: ' + path)
        size = int(header[2])
        if size < 0:
            raise ValueError('Invalid Git object size: ' + path)
        data = stream.read(size)
        if len(data) != size or stream.read(1) != b'\n' or blob_sha(data) != sha:
            raise ValueError('Raw Git blob does not match the selected tree: ' + path)
        files[path] = data
    if stream.read(1):
        raise ValueError('Unexpected trailing Git object data')
    return commit, tree, files


def json_bytes(value):
    return (json.dumps(value, indent=2, ensure_ascii=True, sort_keys=True) + '\n').encode('utf-8')


def source_version(files, require_cursor=False):
    """Validate selected source manifests, not worktree or generated metadata."""
    claude = json.loads(files['.claude-plugin/plugin.json'])
    market = json.loads(files['.claude-plugin/marketplace.json'])
    version = claude['version']
    if (not isinstance(version, str) or not VERSION.fullmatch(version) or
            claude['name'] != 'praxis' or market['name'] != 'praxis' or
            len(market['plugins']) != 1 or any(market['plugins'][0].get(k) != v for k, v in
            {'name': 'praxis', 'version': version, 'source': './'}.items())):
        raise ValueError('Claude marketplace and plugin identity mismatch')
    cursor_path = '.cursor-plugin/plugin.json'
    if require_cursor or cursor_path in files:
        cursor = json.loads(files[cursor_path])
        if cursor.get('name') != 'praxis' or cursor.get('version') != version:
            raise ValueError('Cursor and canonical plugin identity mismatch')
    return version


def source_identity(files, commit, tree, version, state):
    framework = json.loads(files['framework/projection-manifest.json'])
    if digest(files['framework/projection-manifest.json']) != '7635696e0dadd3379e513dbbd0f8fd8366c628bac89f044d87b28bfccfb6466f':
        raise ValueError('Framework distribution manifest identity mismatch')
    if digest(files['framework/references/canonical.md']) != 'ed01643faeb850a519e0ec043887417d118b39100af0f47c2f2c4b62b055cb56' or digest(files['framework/references/manifest.json']) != '645de270f1b3e36761ae761b580c40fe4028f67fb142271deb9251748fbfc60b':
        raise ValueError('Framework canonical or selective-index identity mismatch')
    full = hashlib.sha256()
    for part in framework['files']:
        data = files['framework/references/' + part['path']]
        if digest(data) != part['sha256']:
            raise ValueError('Framework reference integrity mismatch: ' + part['path'])
        full.update(data)
    if full.hexdigest() != framework['projection_full_markdown_sha256']:
        raise ValueError('Framework projection integrity mismatch')
    registry = json.loads(files['skills/specialists.json'])['specialists']
    for specialist in registry:
        if specialist['skill'] not in files:
            raise ValueError('Missing registered specialist: ' + specialist['id'])
    catalog = [row['catalog_id'] for path, data in files.items()
               if path.startswith('catalog/entries/') and path.endswith('.json')
               and path != 'catalog/entries/starter.json' for row in json.loads(data)]
    starter = json.loads(files['catalog/entries/starter.json'])
    if len(set(catalog)) != len(catalog):
        raise ValueError('Duplicate production catalog IDs')
    # Preserve the published 5,500-record snapshot; only the explicitly
    # reviewed first-party P1 dataset may extend this candidate inventory.
    expected_count = 5500
    local_path = 'catalog/entries/praxis-interaction-examples.json'
    if local_path in files:
        local = json.loads(files[local_path])
        expected_ids = {'praxis:examples:caption-reveal', 'praxis:examples:masked-glyph',
                        'praxis:examples:magnetic-control'}
        if (len(local) != 3 or {row['catalog_id'] for row in local} != expected_ids
                or any(row['source_repo'] != 'S-Pillow/praxis'
                       or row['source_ref'] != 'bab0398e912062b7f24a7e4677d14a2dd9bf4eed'
                       or row['redistribution_status'] != 'reference_only'
                       for row in local)
                or blob_sha(files['catalog/examples/p1-interactions.html']) != '4b6ffe1aa0b4350c8e7fe8bda9341e7c590a49e7'):
            raise ValueError('P1 first-party reference inventory or source identity mismatch')
        expected_count += 3
    art_path = 'catalog/entries/praxis-art-direction.json'
    expressive_path = 'catalog/entries/praxis-expressive-examples.json'
    expressive_ref = ('bab0398e912062b7f24a7e4677d14a2dd9bf4eed' if art_path in files
                      else '2dedab045709bd68cb465f3bfc9df6f9ac81f332')
    expressive_blob = ('01d7ba4727ad8fffc02bb805e2fec9802d057ccc' if art_path in files
                       else '946aaa83dc5a5241505574b7752101a6bc3e6a51')
    if expressive_path in files:
        expressive = json.loads(files[expressive_path])
        expected_ids = {'praxis:examples:text-scramble', 'praxis:examples:directional-reveal',
                        'praxis:examples:expanding-gallery'}
        if (local_path not in files or len(expressive) != 3
                or {row['catalog_id'] for row in expressive} != expected_ids
                or any(row['source_repo'] != 'S-Pillow/praxis'
                       or row['source_ref'] != expressive_ref
                       or row['redistribution_status'] != 'reference_only'
                       for row in expressive)
                or blob_sha(files['catalog/examples/expressive-interactions.html']) != expressive_blob):
            raise ValueError('Expressive first-party reference inventory or source identity mismatch')
        expected_count += 3
    if art_path in files:
        art = json.loads(files[art_path])
        if (expressive_path not in files or len(art) != 1
                or art[0]['catalog_id'] != 'praxis:styles:atmospheric-botanical-editorial'
                or art[0]['entry_type'] != 'style'
                or art[0]['source_repo'] != 'S-Pillow/praxis'
                or art[0]['source_ref'] != 'ad47a3d6cd0b3f3cfd49d59317ac17dbaabc5bd7'
                or art[0]['redistribution_status'] != 'reference_only'
                or blob_sha(files['catalog/art-direction/atmospheric-botanical-editorial.md']) != '9c4d93d68f6d1b75c198810a79369eefb2ac842a'):
            raise ValueError('Art direction reference inventory or source identity mismatch')
        expected_count += 1
    showcase_path = 'catalog/entries/praxis-showcase-examples.json'
    if showcase_path in files:
        showcase = json.loads(files[showcase_path])
        if (art_path not in files or len(showcase) != 1
                or showcase[0]['catalog_id'] != 'praxis:examples:lumen-product-showcase'
                or showcase[0]['entry_type'] != 'example'
                or showcase[0]['source_repo'] != 'S-Pillow/praxis'
                or showcase[0]['source_ref'] != 'bab0398e912062b7f24a7e4677d14a2dd9bf4eed'
                or showcase[0]['redistribution_status'] != 'reference_only'
                or blob_sha(files['catalog/examples/lumen-product-showcase.html']) != '2fc22077b7b9b984ef0b2cc03acc83a353fdd8da'):
            raise ValueError('LUMEN showcase inventory or source identity mismatch')
        expected_count += 1
    portfolio_path = 'catalog/entries/praxis-portfolio-examples.json'
    if portfolio_path in files:
        portfolio = json.loads(files[portfolio_path])
        if (showcase_path not in files or len(portfolio) != 1
                or portfolio[0]['catalog_id'] != 'praxis:examples:offset-creative-portfolio'
                or portfolio[0]['entry_type'] != 'example'
                or portfolio[0]['source_repo'] != 'S-Pillow/praxis'
                or portfolio[0]['source_ref'] != 'c0e24c78339e3c8526eecdae11b78d72c07d44c4'
                or portfolio[0]['redistribution_status'] != 'reference_only'
                or blob_sha(files['catalog/examples/offset-creative-portfolio.html']) != '2bb1e72d176bca642f4c0615cda6571564507eb7'):
            raise ValueError('OFFSET portfolio inventory or source identity mismatch')
        expected_count += 1
    immersive_path = 'catalog/entries/praxis-immersive-examples.json'
    if immersive_path in files:
        immersive = json.loads(files[immersive_path])
        if (portfolio_path not in files or len(immersive) != 1
                or immersive[0]['catalog_id'] != 'praxis:examples:noctiluca-observatory'
                or immersive[0]['entry_type'] != 'example'
                or immersive[0]['source_repo'] != 'S-Pillow/praxis'
                or immersive[0]['source_ref'] != '7624d73819c58f97cee073314056c4a1e3378def'
                or immersive[0]['redistribution_status'] != 'reference_only'
                or blob_sha(files['catalog/examples/noctiluca-observatory.html']) != 'c4c041848a13a658a0fdf9f554f09bd429924766'):
            raise ValueError('NOCTILUCA immersive inventory or source identity mismatch')
        expected_count += 1
    current_field_path = 'catalog/entries/praxis-current-field-examples.json'
    if current_field_path in files:
        current_field = json.loads(files[current_field_path])
        if (immersive_path not in files or len(current_field) != 1
                or current_field[0]['catalog_id'] != 'praxis:examples:undertow-current-field'
                or current_field[0]['entry_type'] != 'example'
                or current_field[0]['source_repo'] != 'S-Pillow/praxis'
                or current_field[0]['source_ref'] != '0783da5dcbd30cce47018af7988a6c0156b411bb'
                or current_field[0]['redistribution_status'] != 'reference_only'
                or blob_sha(files['catalog/examples/undertow-current-field.html']) != '78f99e38eef4d8a8cd4eb04d9bf8ae54b7b57f84'):
            raise ValueError('UNDERTOW current field inventory or source identity mismatch')
        expected_count += 1
    optical_path = 'catalog/entries/praxis-optical-examples.json'
    if optical_path in files:
        optical = json.loads(files[optical_path])
        if (current_field_path not in files or len(optical) != 1
                or optical[0]['catalog_id'] != 'praxis:examples:prism-optical-matter'
                or optical[0]['entry_type'] != 'example'
                or optical[0]['source_repo'] != 'S-Pillow/praxis'
                or optical[0]['source_ref'] != 'f91f0ee5f74bc8396ada33225a16c2142e220963'
                or optical[0]['redistribution_status'] != 'reference_only'
                or blob_sha(files['catalog/examples/prism-optical-matter.html']) != '171cb1c18a5266fbf8b5eeb4f5c43ceab764abae'):
            raise ValueError('PRISM optical inventory or source identity mismatch')
        expected_count += 1
    atmosphere_path = 'catalog/entries/praxis-atmosphere-examples.json'
    if atmosphere_path in files:
        atmosphere = json.loads(files[atmosphere_path])
        if (optical_path not in files or len(atmosphere) != 1
                or atmosphere[0]['catalog_id'] != 'praxis:examples:vesper-living-atmosphere'
                or atmosphere[0]['entry_type'] != 'example'
                or atmosphere[0]['source_repo'] != 'S-Pillow/praxis'
                or atmosphere[0]['source_ref'] != 'c681ccc8f9f6c51d0b3c8b648a80f4dd733eb623'
                or atmosphere[0]['redistribution_status'] != 'reference_only'
                or blob_sha(files['catalog/examples/vesper-living-atmosphere.html']) != 'ecb02a5eb85d689aa179e88001d0ba165b5030bd'):
            raise ValueError('VESPER atmosphere inventory or source identity mismatch')
        expected_count += 1
    material_path = 'catalog/entries/praxis-material-examples.json'
    if material_path in files:
        material = json.loads(files[material_path])
        if (atmosphere_path not in files or len(material) != 1
                or material[0]['catalog_id'] != 'praxis:examples:mercury-liquid-surface'
                or material[0]['entry_type'] != 'example'
                or material[0]['source_repo'] != 'S-Pillow/praxis'
                or material[0]['source_ref'] != 'b22ee5b14ca7c906dac8422541c684e112cd9eb3'
                or material[0]['redistribution_status'] != 'reference_only'
                or blob_sha(files['catalog/examples/mercury-liquid-surface.html']) != '627052a5db39d7a6abae0b6957f9435510895288'):
            raise ValueError('MERCURY material inventory or source identity mismatch')
        expected_count += 1
    typography_path = 'catalog/entries/praxis-kinetic-type-examples.json'
    if typography_path in files:
        typography = json.loads(files[typography_path])
        if (material_path not in files or len(typography) != 1
                or typography[0]['catalog_id'] != 'praxis:examples:aurora-kinetic-typography'
                or typography[0]['entry_type'] != 'example'
                or typography[0]['source_repo'] != 'S-Pillow/praxis'
                or typography[0]['source_ref'] != 'd690e283c0c2c5c08ca36e41f9e577abb805f395'
                or typography[0]['redistribution_status'] != 'reference_only'
                or blob_sha(files['catalog/examples/aurora-kinetic-typography.html']) != '53b8890fb3b6e0790ef5987b9a7bdd0ee58682f4'):
            raise ValueError('AURORA typography inventory or source identity mismatch')
        expected_count += 1
    spatial_path = 'catalog/entries/praxis-spatial-examples.json'
    if spatial_path in files:
        spatial = json.loads(files[spatial_path])
        if (typography_path not in files or len(spatial) != 1
                or spatial[0]['catalog_id'] != 'praxis:examples:forma-geometry-of-light'
                or spatial[0]['entry_type'] != 'example'
                or spatial[0]['source_repo'] != 'S-Pillow/praxis'
                or spatial[0]['source_ref'] != 'e523838f78c3112be63e5e8a0bf881a4699ac0cf'
                or spatial[0]['redistribution_status'] != 'reference_only'
                or blob_sha(files['catalog/examples/forma-geometry-of-light.html']) != 'd36887f3f3bcafc43d908103b62b04d15c049d2a'):
            raise ValueError('FORMA spatial inventory or source identity mismatch')
        expected_count += 1
    particle_path = 'catalog/entries/praxis-particle-examples.json'
    if particle_path in files:
        particles = json.loads(files[particle_path])
        if (spatial_path not in files or len(particles) != 1
                or particles[0]['catalog_id'] != 'praxis:examples:nebula-order-within-chaos'
                or particles[0]['entry_type'] != 'example'
                or particles[0]['source_repo'] != 'S-Pillow/praxis'
                or particles[0]['source_ref'] != '5b732413cd491dccc7c88a2bbe9c1d1a9bfae36b'
                or particles[0]['redistribution_status'] != 'reference_only'
                or blob_sha(files['catalog/examples/nebula-order-within-chaos.html']) != '45ce700546cdbba54cd28520c33e5ec00ffb43ba'):
            raise ValueError('NEBULA particle inventory or source identity mismatch')
        expected_count += 1
    cinematic_path = 'catalog/entries/praxis-cinematic-examples.json'
    if cinematic_path in files:
        cinematic = json.loads(files[cinematic_path])
        if (particle_path not in files or len(cinematic) != 1
                or cinematic[0]['catalog_id'] != 'praxis:examples:solstice-field-experience'
                or cinematic[0]['entry_type'] != 'example'
                or cinematic[0]['source_repo'] != 'S-Pillow/praxis'
                or cinematic[0]['source_ref'] != 'eb8967459b90e0370412f3580cda7399e58e0483'
                or cinematic[0]['redistribution_status'] != 'reference_only'
                or blob_sha(files['catalog/examples/solstice-field-experience.html']) != '5651fc8ded0fe6562f70112877e4b25c94c9cdef'):
            raise ValueError('SOLSTICE cinematic inventory or source identity mismatch')
        expected_count += 1
    section_path = 'catalog/entries/praxis-cutaway-examples.json'
    if section_path in files:
        rows = json.loads(files[section_path])
        if (len(rows) != 1 or rows[0]['catalog_id'] != 'praxis:examples:section-geometric-cutaway'
                or rows[0]['source_repo'] != 'S-Pillow/praxis'
                or rows[0]['source_ref'] != '55b0cb7576312ef0328321a49370d19b9947b1c5'
                or rows[0]['source_path_or_key'] != 'catalog/examples/section-geometric-cutaway.html'
                or rows[0]['entry_type'] != 'example'
                or rows[0]['redistribution_status'] != 'reference_only'
                or blob_sha(files['catalog/examples/section-geometric-cutaway.html']) != '1407b7e62df4f0fc81f7d92f62826409c05096bd'):
            raise ValueError('SECTION reference inventory or source identity mismatch')
        expected_count += 1
    landscape_path = 'catalog/entries/mengto-landscape-examples.json'
    if landscape_path in files:
        rows = json.loads(files[landscape_path])
        expected_blobs = {
            'catalog/examples/mengto-landscape/index.html': '0596646ee26bf7bba7393023f1bd748d732c3023',
            'catalog/examples/mengto-landscape/assets/three.min.js': '4494cf4e8d37049896b6051da6edfe44a83355af',
            'catalog/examples/mengto-landscape/LICENSE-MENGTO.txt': 'b3a5f823a69b4b010f92930ac09e8a776daf65c6',
            'catalog/examples/mengto-landscape/LICENSE-THREE.txt': 'd07e209686512b9ac93d7df5481a4a6f622093e7',
            'catalog/examples/mengto-landscape/README.md': '5fdba416973206ae1e77faa2128dd17d32300997',
        }
        if (section_path not in files or len(rows) != 1
                or rows[0]['catalog_id'] != 'mengto:examples:threejs-landscape'
                or rows[0]['source_repo'] != 'MengTo/Skills'
                or rows[0]['source_ref'] != '3cc93458c4949c39a04e938ea7892a1d6d3d40bf'
                or rows[0]['source_path_or_key'] != 'agent-skills/web-design/threejs-landscape/demo/index.html'
                or rows[0]['preview_reference'] != 'catalog/examples/mengto-landscape/index.html'
                or rows[0]['entry_type'] != 'example'
                or rows[0]['redistribution_status'] != 'approved_for_bundle'
                or any(path not in files or blob_sha(files[path]) != sha for path, sha in expected_blobs.items())):
            raise ValueError('MengTo landscape inventory, source or license identity mismatch')
        expected_count += 1
    adaptation_path = 'catalog/entries/praxis-landscape-adaptation-examples.json'
    if adaptation_path in files:
        rows = json.loads(files[adaptation_path])
        source = 'catalog/examples/mengto-landscape/accessible.html'
        # The original entry's check above already pins the shared library and both notices.
        if (landscape_path not in files or len(rows) != 1
                or rows[0]['catalog_id'] != 'praxis:examples:landscape-motion-optional'
                or rows[0]['source_repo'] != 'S-Pillow/praxis'
                or rows[0]['source_ref'] != 'bab0398e912062b7f24a7e4677d14a2dd9bf4eed'
                or rows[0]['source_path_or_key'] != source
                or rows[0]['preview_reference'] != source
                or rows[0]['entry_type'] != 'example'
                or rows[0]['redistribution_status'] != 'approved_for_bundle'
                or source not in files or blob_sha(files[source]) != '9d7084f5e5ced6e8750e9dd47ea520f254c6ac07'):
            raise ValueError('Landscape adaptation inventory or source identity mismatch')
        expected_count += 1
    underwater_path = 'catalog/entries/mengto-underwater-examples.json'
    if underwater_path in files:
        rows = json.loads(files[underwater_path])
        expected_blobs = {
            'catalog/examples/mengto-underwater/underwater-light.mjs': '21296c0b26daa8a277db01ca80eceb874114e0a5',
            'catalog/examples/mengto-underwater/LICENSE-MENGTO.txt': 'b3a5f823a69b4b010f92930ac09e8a776daf65c6',
            'catalog/examples/mengto-underwater/README.md': '2dec94c288fc66504066b72bdc9a624d412f8902',
            'catalog/examples/mengto-underwater/host.mjs': 'a73e613bd9964867c1b807b54c4b9a79ad950999',
            'catalog/examples/mengto-underwater/sea-life.mjs': 'd68eba64f92ef18664ffd1678e6641874402351b',
            'catalog/examples/mengto-underwater/index.html': 'd426de266232a1ded110c642da3aa7448c4567e9',
            'catalog/examples/mengto-landscape/assets/three.min.js': '4494cf4e8d37049896b6051da6edfe44a83355af',
            'catalog/examples/mengto-landscape/LICENSE-THREE.txt': 'd07e209686512b9ac93d7df5481a4a6f622093e7',
        }
        if (landscape_path not in files or len(rows) != 1
                or rows[0]['catalog_id'] != 'mengto:examples:underwater-lighting'
                or rows[0]['source_repo'] != 'MengTo/Skills'
                or rows[0]['source_ref'] != '3cc93458c4949c39a04e938ea7892a1d6d3d40bf'
                or rows[0]['source_path_or_key'] != 'agent-skills/3d/3d-underwater-god-rays/assets/underwater-light.mjs'
                or rows[0]['preview_reference'] != 'catalog/examples/mengto-underwater/index.html'
                or rows[0]['entry_type'] != 'example'
                or rows[0]['redistribution_status'] != 'approved_for_bundle'
                or any(path not in files or blob_sha(files[path]) != sha for path, sha in expected_blobs.items())):
            raise ValueError('Underwater resource, dependency or license identity mismatch')
        expected_count += 1
    # Original Praxis samples that bundle pinned, permissively licensed libraries. Every shipped file is identified.
    shared_r182 = {
        'catalog/examples/start.py': 'fcbb82b655d2bad00a6bfa4844eb488ca94f32da',
        'catalog/examples/shared-three-r182/three.module.min.js': '261543eb54d196334b22c22e446734d253e9eb86',
        'catalog/examples/shared-three-r182/three.core.min.js': 'db045ec27f549562a59fa5b4697ad9f04f04f782',
        'catalog/examples/shared-three-r182/LICENSE-THREE.txt': 'cf781430404b0ae0ba7d8dea3457a3515dd7c9b9',
        'catalog/examples/shared-three-r182/README.md': '0976b9994d5d2b0bdf3338bd62e92b348c66aea0',
    }
    source_refs = {
        'praxis-particle-trail-examples': 'e11f14a639a3613e5cbe752002e1e56b679ec8c4',
        'praxis-boolean-examples': 'e11f14a639a3613e5cbe752002e1e56b679ec8c4',
        'praxis-volumetric-cloud-examples': '04199f36a6e19f2961a15d7127958f6011fcf79e',
        'praxis-light-shaft-examples': 'e11f14a639a3613e5cbe752002e1e56b679ec8c4',
        'praxis-distance-field-examples': 'ec63faa366748165f50cc5856e2db386fda73d6d',
        'praxis-environment-transition-examples': '04199f36a6e19f2961a15d7127958f6011fcf79e',
        'praxis-planet-atmosphere-examples': 'bab0398e912062b7f24a7e4677d14a2dd9bf4eed',
        'praxis-portal-examples': '04199f36a6e19f2961a15d7127958f6011fcf79e',
        'praxis-glass-examples': 'e11f14a639a3613e5cbe752002e1e56b679ec8c4',
        'praxis-procedural-object-examples': '04199f36a6e19f2961a15d7127958f6011fcf79e',
        'praxis-reference-object-examples': 'ec63faa366748165f50cc5856e2db386fda73d6d',
        'praxis-soundscape-examples': '92e0c12384493dba82d100bf1c8db9d8a006add0',
        'praxis-interface-sound-examples': '92e0c12384493dba82d100bf1c8db9d8a006add0',
        'praxis-audio-reactive-examples': 'dd4c0bf17a85800bcf23e7225ab306ecb8ecd733',
        'praxis-asset-optimization-examples': 'ec63faa366748165f50cc5856e2db386fda73d6d',
        'praxis-rigid-body-examples': '6366ca6696ed86d61cbdfd06cf78525f13e8c122',
        'praxis-constraint-examples': '6366ca6696ed86d61cbdfd06cf78525f13e8c122',
        'praxis-walkable-examples': '5a2a3620bfa6805f19f2dd19e7479ff1a6c11a6c',
    }
    # Original geometry helpers shared by the two object samples.
    object_kit = {
        'shared-object-kit/README.md': 'a211b4efea19678a6cefff9748e14e726fa41878',
        'shared-object-kit/glb.mjs': '6c7517ba4a3f19a3247e8722422f69c4758f675c',
        'shared-object-kit/shapes.mjs': '7d79e465621b5d4ae0dc9add4c77ca9e5e0e8e93',
    }
    shared_rapier = {
        'shared-rapier-0-21/LICENSE-RAPIER.txt': 'e579674df63f86fde1903c3295a7125d15d83826',
        'shared-rapier-0-21/LICENSE-RUST-CRATES.txt': 'dbd8220ef56b4048faa410204feacfd638067d22',
        'shared-rapier-0-21/README.md': 'd26014d250c7d8ad2057099e7262e4901101c14d',
        'shared-rapier-0-21/rapier.mjs': 'd5f311bcc987cd451b6e8ced77532a2fb0166ef7',
        'shared-rapier-0-21/stage.mjs': '74a915d0abcf54e7c75154c0ed9cb5a1144bc659',
    }
    # Original outdoor scenery and surface patterns shared by DOORWAY, SEACHANGE, OVERTURE and FILAMENT.
    nature_kit = {
        'shared-nature-kit/README.md': 'dde83c89a0dfd673e172450ab48a1e28c5389317',
        'shared-nature-kit/nature.mjs': '0446af44cf0c10edb43105b454e0e23bca84fcb8',
    }
    # Original volume drawing steps shared by CUMULUS and NAVE.
    volume_pass = {
        'shared-volume-pass/README.md': 'efc9f704eaab233d681374cd02e71dbf2d258cdf',
        'shared-volume-pass/volume.mjs': 'a1a8c0883ebeaec3659f9d7ecd6a3b885495cb18',
    }
    for name, catalog_id, source, blobs in (
        ('praxis-boolean-examples', 'praxis:examples:carve-boolean-solid', 'carve-boolean-solid/solid.mjs', {
            'carve-boolean-solid/LICENSE-BVH-CSG.txt': '8a8c70c7a41d7e1e9c6fa5b7bdcb16fa6872dba3',
            'carve-boolean-solid/LICENSE-CDT2D-FAMILY.txt': 'f9820d7a853cd21aca95b31fbb5fbac3eef25e9c',
            'carve-boolean-solid/LICENSE-MESH-BVH.txt': '1ef1648d29324453fcd04a27bb8c6e385f6807c8',
            'carve-boolean-solid/README.md': 'bb7a54dacd7b18f248537914d70458c6b07c4b49',
            'carve-boolean-solid/index.html': 'd1d2e5229ad7788ff8e41f8532ae71f5364f1fd8',
            'carve-boolean-solid/lib/three-bvh-csg.module.js': 'f3a1d2a2b142374fc959a576e8d7674b46ea1db6',
            'carve-boolean-solid/lib/three-mesh-bvh.module.js': '3476fbcdbc8de0d5e20822f01f5ae68de711a921',
            'carve-boolean-solid/scene.mjs': '31463a8442e314ee51f951eefb95d7906f530fd6',
            'carve-boolean-solid/solid.mjs': '63265a5ba7a450d79d7d0b9a542554c2618e0050',
        }),
        ('praxis-particle-trail-examples', 'praxis:examples:wake-particle-trails', 'wake-particle-trails/effects.mjs', {
            'wake-particle-trails/LICENSE-QUARKS.txt': '890b3cad25fc3b6aeeb50c7a1c5d2a21646744f5',
            'wake-particle-trails/README.md': 'eff66dc2af8da9475349df8870335f5cb894d4c8',
            'wake-particle-trails/effects.mjs': 'c1376ce5ce60188169f8beabc830a07124c5ec82',
            'wake-particle-trails/index.html': '06e3f586e56fe3993b7270f137bc5e4670b4f580',
            'wake-particle-trails/lib/quarks.core.module.js': '31e3598eed6a217920cfc29c419b43ddfbae0b3f',
            'wake-particle-trails/lib/three.quarks.module.js': '8c1927ee8e05909d194a7d56ddf89a2c8cb3f822',
            'wake-particle-trails/scene.mjs': '27bda0520ce8f714fd4438836499fd8ba8b79462',
        }),
        ('praxis-planet-atmosphere-examples', 'praxis:examples:ascent-atmosphere', 'ascent-atmosphere/atmosphere.mjs', {
            'ascent-atmosphere/LICENSE-BRUNETON.txt': 'ceac418bdb6742cf12d102c070863a3964ec37f5',
            'ascent-atmosphere/LICENSE-TAKRAM.txt': '90e987ab9a4a06db5891d74f048c41e946d8d7c8',
            'ascent-atmosphere/LICENSE-TINY-INVARIANT.txt': 'f3dcb580722abf344fe352e2ac43c5c7ac0a37cf',
            'ascent-atmosphere/README.md': '6a38e7e7439506782b29f8f3a24a8380c41c338c',
            'ascent-atmosphere/atmosphere.mjs': 'cd18fa34afb790f159dc6b7e9630075f375bf20e',
            'ascent-atmosphere/index.html': '9d7740da38937c7f2f6a60904f1376b57d53d88e',
            'ascent-atmosphere/lib/bruneton-atmosphere.module.js': '70ab45ccaf6724190e37f3b740704f9d422f4915',
            'ascent-atmosphere/lib/build.mjs': '5d2e51894082244f45495930c695cd6f87932a1c',
            'ascent-atmosphere/scene.mjs': '5dbed322b856c7d744966d4a0d38cd01a551783c',
        }),
        ('praxis-portal-examples', 'praxis:examples:doorway-portal', 'doorway-portal/doorway.mjs', {
            **nature_kit,
            'doorway-portal/README.md': '80d8715fde2c9658c4ba9613578ff2ebb0ebc781',
            'doorway-portal/doorway.mjs': 'cf5fb4814d7ff4283c0e866eb5fcdda1eb5ec87d',
            'doorway-portal/index.html': '1ec70561546bdf559d17945c3ba8fc3e58ebf9f2',
            'doorway-portal/scene.mjs': 'd8fee0417bb8c3299516c433232c0311abf322b1',
            'doorway-portal/worlds.mjs': '61ccf215b2477b78c2918f40361b76dfe9c5104a',
            'shared-drei-vanilla/LICENSE-DREI-VANILLA.txt': 'bfcf643396d66ac2e4ab93781eb6b8ad44463340',
            'shared-drei-vanilla/README.md': '13dcb9bb916325dd31c2678a41d8f08a07bd23eb',
            'shared-drei-vanilla/build.mjs': '643e7dc9a2970331e3756ea6923f1a73f03557e1',
            'shared-drei-vanilla/drei-subset.module.js': '8f68440bc1f807b2d00b88722d170e4c9152793d',
        }),
        ('praxis-glass-examples', 'praxis:examples:glasswork-refraction', 'glasswork-refraction/glass.mjs', {
            'glasswork-refraction/README.md': '448aca8975de829f9fb66bc08df46dd2f42ed72d',
            'glasswork-refraction/glass.mjs': 'f344d9a8dd5f5476f530b083bf9d7df5a30a07a8',
            'glasswork-refraction/index.html': '6a7e0e938bf54da27ecc10d1260f2a5d2b759186',
            'glasswork-refraction/scene.mjs': 'c2b0e6a344fd4ffdf96e87b8954d6d1a8c520831',
        }),
        ('praxis-procedural-object-examples', 'praxis:examples:filament-procedural-lamp', 'filament-procedural-lamp/lamp.mjs', {
            **object_kit,
            **nature_kit,
            'filament-procedural-lamp/README.md': '9e6cc1c9c6e11cc989166c3876f8766d9740bd22',
            'filament-procedural-lamp/index.html': 'e127dbbc280073d90d44ee930a6fc15f2e5eeaaa',
            'filament-procedural-lamp/lamp.mjs': '54d8edbec9396b370f80527052479c5e1313f72b',
            'filament-procedural-lamp/room.mjs': '717285e9219c62b50e76ee1c0989461a670f4a5d',
            'filament-procedural-lamp/scene.mjs': 'c353205ec445474ee8bd4c6f7d9d7eb3d0d52240',
        }),
        ('praxis-reference-object-examples', 'praxis:examples:trace-reference-object', 'trace-reference-object/trace.mjs', {
            **object_kit,
            'trace-reference-object/README.md': '5ce3f4dd38bf815df90b3752facbc9a8e27ec903',
            'trace-reference-object/index.html': '1590bb9d894c7fca9ef3f84d4441eeeea6a1e1a2',
            'trace-reference-object/scene.mjs': '152d0d3fabbdaabf7824545e9d744cda9563b9f7',
            'trace-reference-object/trace.mjs': 'edb7ee2e9fc7db6ca990764d3e4d289974f0241b',
        }),
        ('praxis-soundscape-examples', 'praxis:examples:tidebell-generative-soundscape', 'tidebell-generative-soundscape/score.mjs', {
            'tidebell-generative-soundscape/LICENSE-TONE.txt': 'fda325ba33e6b003f45f1482ea8d416735a52d68',
            'tidebell-generative-soundscape/README.md': '156d0e2ab58f994d2b9c8fad2d096b10685b563f',
            'tidebell-generative-soundscape/index.html': '79a9998264b5320232393fc5cfcd7b4b6b2518d6',
            'tidebell-generative-soundscape/lib/Tone.js': 'd7b9e2075a4117d290b95f95c530eec5429eaa27',
            'tidebell-generative-soundscape/scene.mjs': 'adc7724280ccc39c6b2c23024caaa59ea5ed58ee',
            'tidebell-generative-soundscape/score.mjs': 'ededdbf82862d1b480d8353b57f309733c87e4e5',
            'tidebell-generative-soundscape/shore.mjs': 'ce21a62f6a6e2bd8537fc6de2c8299047d0ff346',
        }),
        ('praxis-interface-sound-examples', 'praxis:examples:detent-interface-sounds', 'detent-interface-sounds/ui-sound.mjs', {
            'detent-interface-sounds/README.md': '224c6c88310730c33177fc735dca8238ed9d83f3',
            'detent-interface-sounds/index.html': '6d59b99e1de69cecf6fb2373362efbe47fccd3bc',
            'detent-interface-sounds/timer.mjs': '8caf921056983c56b5a965e96398d02228cc5e0d',
            'detent-interface-sounds/ui-sound.mjs': '8390c7817f15d7585cc50aa09c254ffc36d2ba22',
        }),
        ('praxis-audio-reactive-examples', 'praxis:examples:pressing-audio-print', 'pressing-audio-print/listen.mjs', {
            'pressing-audio-print/README.md': '0dbe9340f275b589c95706f832829458e75a728b',
            'pressing-audio-print/deck.mjs': '126c35b5689ab59b89f9f50426f08dcc95dfcfb5',
            'pressing-audio-print/index.html': '1fe8059c7c118dec042659c01acb8dfa57209365',
            'pressing-audio-print/listen.mjs': 'f754247cd6a3cecea021f3eca89495c6d60275e0',
            'pressing-audio-print/press.mjs': '15e19017b871cb291d9bac07b36d128e486aabd9',
            'pressing-audio-print/print.mjs': 'd981a8c4a59c71c4e4067335f2bb4bb17c2896d0',
        }),
        ('praxis-asset-optimization-examples', 'praxis:examples:tare-model-weight', 'tare-model-weight/tare.mjs', {
            **object_kit,
            'filament-procedural-lamp/lamp.mjs': '54d8edbec9396b370f80527052479c5e1313f72b',
            'tare-model-weight/LICENSES.txt': '4a603b9e8de9a9129e942311956dd457cf41fd4d',
            'tare-model-weight/README.md': '18a2c8c2e52be2747f3ff96ff4dbb7a1630b621a',
            'tare-model-weight/index.html': 'df3ee373066448401f41cd7027d7846520faec27',
            'tare-model-weight/jar.mjs': '80b312a8fd7195fcbdb25edd03dda196699d16b7',
            'tare-model-weight/lib/build.mjs': '061fb1619d9eae636d031fcb4ee112623b8aa0b3',
            'tare-model-weight/lib/gltf-loader.module.js': '1730d8cd06be99a7b6069fa248583d5c0fca4b61',
            'tare-model-weight/lib/model-tools.module.js': 'a313846878cacc7ded0ac104a742e5ee5b419d38',
            'tare-model-weight/scene.mjs': '3b5715dfd73eab4d638d7599a3c1a5b23464cf82',
            'tare-model-weight/tare-cli.mjs': 'e467cf28ee64551212e5a96761d00699c4b67cf8',
            'tare-model-weight/tare.mjs': '57507b50b0ee7aa9991c1ed319b63e10c4a42fe7',
            'tare-model-weight/worker.mjs': '383e2827c2f987bf0f7c06c551759ea502f72181',
        }),
        ('praxis-rigid-body-examples', 'praxis:examples:heft-rigid-bodies', 'heft-rigid-bodies/bodies.mjs', {
            **shared_rapier,
            'heft-rigid-bodies/README.md': 'c2d6f528632332393d9ba6dd6e6c1c9cc79504af',
            'heft-rigid-bodies/bodies.mjs': 'a45ea5048fab2c7309b8f5fdea2d742f7d3ca3a3',
            'heft-rigid-bodies/index.html': 'c1e3551733ad1244faefe6b36935ecf1ab2133f7',
            'heft-rigid-bodies/scene.mjs': 'b2e84d36f0ff0303c16880cb822329007643d629',
        }),
        ('praxis-constraint-examples', 'praxis:examples:tether-balanced-mobile', 'tether-balanced-mobile/mobile.mjs', {
            **shared_rapier,
            'tether-balanced-mobile/README.md': '48032e39a1adc062dac067faded8e2e25cd55b4c',
            'tether-balanced-mobile/index.html': 'ae245f53776c653c6972cbb96c082fade768323d',
            'tether-balanced-mobile/mobile.mjs': '0188122fa46f3a63d83e6fb1501cb84c4fc263f7',
            'tether-balanced-mobile/scene.mjs': 'd4ae5aa406ac4b635b5fd158b43c0d1c8e296340',
        }),
        ('praxis-walkable-examples', 'praxis:examples:atrium-walkable-gallery', 'atrium-walkable-gallery/walk.mjs', {
            **shared_rapier,
            'atrium-walkable-gallery/LICENSE-RECAST.txt': '1e4493a19e906c7866f689379a4a0827c800aee4',
            'atrium-walkable-gallery/README.md': 'b73b4955eefe31ca13e75c9d4f46bfb3523aab8d',
            'atrium-walkable-gallery/gallery.mjs': '3c104f1359ce3e0e9c9e817d291be2e622bcf41c',
            'atrium-walkable-gallery/index.html': '9b1bab2d6ea841b5e5443f92ad460c206e0b3833',
            'atrium-walkable-gallery/lib/recast-core.mjs': '61ddb4c17d5c32cb30721c95e40d113a76bb6a70',
            'atrium-walkable-gallery/lib/recast-generators.mjs': 'a002e08c445e28bd71cf3fbad603688891aa076e',
            'atrium-walkable-gallery/lib/recast-wasm.mjs': '178a17c9474066742e944399c8695053310e71e0',
            'atrium-walkable-gallery/light.mjs': '5f56794ef0b2eb57a3cc026d199b82cd1abb8632',
            'atrium-walkable-gallery/looks.mjs': '3798085a023955f5049b22e66c6257add7be3a42',
            'atrium-walkable-gallery/scene.mjs': 'da3ae49cb7ead1237a9001c204186bd891144400',
            'atrium-walkable-gallery/walk.mjs': '5c8d87ee2fb1bb1e296c34280f7d112e1826d4c2',
        }),
        ('praxis-volumetric-cloud-examples', 'praxis:examples:cumulus-volumetric-clouds', 'cumulus-volumetric-clouds/clouds.mjs', {
            **volume_pass,
            'cumulus-volumetric-clouds/README.md': '86c5a4a75f9e2b943caa39d1cd836ee4d0ad59dd',
            'cumulus-volumetric-clouds/clouds.mjs': '66f5d3aafa0bbe826cf8982130087e677e58ad9d',
            'cumulus-volumetric-clouds/index.html': '2b0095063a0711e382bc7a3c3e238805aec17261',
            'cumulus-volumetric-clouds/scene.mjs': '7135f3b33638f05c713f47d1ccf893161edbdaf3',
        }),
        ('praxis-light-shaft-examples', 'praxis:examples:nave-light-shafts', 'nave-light-shafts/shafts.mjs', {
            **volume_pass,
            'nave-light-shafts/README.md': '8c1e547920e56c21ad812a8dcdebe8508d18b92b',
            'nave-light-shafts/hall.mjs': 'd372342cb8489d10fd18a22c738f6b4539cbef28',
            'nave-light-shafts/index.html': '3fbe60610f50b846596e5c1daded202b79563e54',
            'nave-light-shafts/scene.mjs': '06ab112371b1d17b4fb0d95efe805bf4e0863210',
            'nave-light-shafts/shafts.mjs': '7b2101fce61ecc8e5b8ce3a2daa2a43269a9bfc1',
        }),
        ('praxis-distance-field-examples', 'praxis:examples:meld-distance-sculpture', 'meld-distance-sculpture/sculpt.mjs', {
            'meld-distance-sculpture/README.md': '1cf68cb146b2f7c2c9878f8b0c44fc5447a7e3dd',
            'meld-distance-sculpture/index.html': 'f41cb18e9896bb0b9cc5f1434741127d84984a68',
            'meld-distance-sculpture/scene.mjs': 'd620db6b90b72e9968008f6e94c02d67301648da',
            'meld-distance-sculpture/sculpt.mjs': 'ace8c7849f9a85277df87d6193ecc05e7a8f346d',
        }),
        ('praxis-environment-transition-examples', 'praxis:examples:seachange-environment-transition', 'seachange-environment-transition/passage.mjs', {
            **nature_kit,
            'seachange-environment-transition/README.md': '32d864495b950c5427a50d029df58e0d745ce713',
            'seachange-environment-transition/index.html': '015a29be6a90445f9c8dca8bf0df7af893edf848',
            'seachange-environment-transition/passage.mjs': '1f372716cf51e5b5793b8267bc226f7470058d64',
            'seachange-environment-transition/places.mjs': '3c58e476f418c0a5d5478026305d45d59184c8bd',
            'seachange-environment-transition/scene.mjs': 'e55329a2bd8959c0ea3969b19fcbb68f3952b59c',
        }),
    ):
        entry_path = 'catalog/entries/' + name + '.json'
        if entry_path not in files:
            continue
        rows = json.loads(files[entry_path])
        expected_blobs = {**shared_r182, **{'catalog/examples/' + path: sha for path, sha in blobs.items()}}
        if (len(rows) != 1 or rows[0]['catalog_id'] != catalog_id
                or rows[0]['source_repo'] != 'S-Pillow/praxis'
                or rows[0]['source_ref'] != source_refs.get(name, '0317c09b9936ed1f3e87c37c3f70075ff79d0da7')
                or rows[0]['source_path_or_key'] != 'catalog/examples/' + source
                or rows[0]['preview_reference'] != 'catalog/examples/' + source.split('/')[0] + '/index.html'
                or rows[0]['entry_type'] != 'example'
                or rows[0]['redistribution_status'] != 'approved_for_bundle'
                or any(path not in files or blob_sha(files[path]) != sha for path, sha in expected_blobs.items())):
            raise ValueError(catalog_id + ' inventory, source, library or license identity mismatch')
        expected_count += 1
    typography_path = 'catalog/entries/praxis-typography-examples.json'
    if typography_path in files:
        rows = json.loads(files[typography_path])
        sources = {
            'praxis:examples:cadence-text-motion': 'cadence-text-motion/cadence.mjs',
            'praxis:examples:elastic-variable-type': 'elastic-variable-type/elastic.mjs',
            'praxis:examples:slipstream-text-flow': 'slipstream-text-flow/flow.mjs',
            'praxis:examples:monolith-lettering': 'monolith-lettering/lettering.mjs',
            'praxis:examples:folio-editorial': 'folio-editorial/index.html',
        }
        expected_blobs = {**shared_r182, **{'catalog/examples/' + path: sha for path, sha in {
            'shared-type/LICENSE-ANYBODY.txt': '56c7c2c5efd308df1b18e246728688fd5732aa01',
            'shared-type/LICENSE-FRAUNCES.txt': '22fa7ce5733434d0c634f6e55116f410858e938c',
            'shared-type/LICENSE-LITERATA.txt': '9d3b4e3b1e9068fbda799f57833ff831d05cc271',
            'shared-type/README.md': '35c1d40e2c5799882586b67098dd5330a5fd9867',
            'shared-type/anybody.woff2': 'f6eacc4d3c64fe6f151abfd01bd1373111718e75',
            'shared-type/fonts.css': 'f7670fe1b6fcd8e87747633158c7a842605d4eea',
            'shared-type/fraunces.woff2': '5c63a25fbc4733f557c6ae1f5991bbc3ec654701',
            'shared-type/literata-italic.woff2': '39910c23bc7e1ee3ff8cc7ce43301a5e1e79aff3',
            'shared-type/literata.woff2': '65eba03090be711297f4ebc4c2abec714ec40dd2',
            'cadence-text-motion/LICENSE-ESM-ENV.txt': '124fd2cab2eedaefcf6b32fabc9346f036953128',
            'cadence-text-motion/LICENSE-NUMBER-FLOW.txt': '36fb6d8571ba3d6bff597ca5657eb0027c1041cf',
            'cadence-text-motion/README.md': 'ba38039425cfa6e2d911dbbc0f8586b55c2bc24d',
            'cadence-text-motion/cadence.mjs': '7fc1d30bb4ea808b08f205bccbc624772a2d0af8',
            'cadence-text-motion/index.html': 'c1d1e3f2d55d1f3b3e515fd327a83bcd56bdd490',
            'cadence-text-motion/lib/build.sh': '8bdac0b4a7ac67df1fb07af14371434f9b43f66e',
            'cadence-text-motion/lib/number-flow.module.js': '9ddb5aa348e32a0b0caa7cef1c6a39a95f66f80f',
            'cadence-text-motion/page.mjs': '4d7211cded9783e9e318b7b928f65c192379f79a',
            'elastic-variable-type/README.md': 'e80d1fb94708cea6c7cf972cee9afa08f5da8fd8',
            'elastic-variable-type/elastic.mjs': 'e948c224eada69d9eb63decd296e447842ade6b8',
            'elastic-variable-type/index.html': 'b5da1f7cbeed82c2b57014ccbf5ca7017f4e9f04',
            'elastic-variable-type/page.mjs': '3a0b1b478e86c3ba97eeca9eddb2807ecdbada8c',
            'folio-editorial/README.md': '6f94f1b08b3c41bcf2107d2ca805dee0c7cb0895',
            'folio-editorial/index.html': '79b5e097cbc4b0117a66998b5a6fd9abf996f776',
            'monolith-lettering/README.md': '9151ccc7bceccba2d44314e65ebc1bacfd41bd3c',
            'monolith-lettering/index.html': 'dcd2e56fb13e58bf84bdc987ff57e5cbfced00a9',
            'monolith-lettering/lettering.mjs': 'a01804f4e578649c07bb9a568cb4ffc6804ab973',
            'monolith-lettering/lib/FontLoader.js': 'a47d0b7545587a78263fc36f4140c59b0aed5c50',
            'monolith-lettering/lib/anybody-black.typeface.json': '094274fea7102be58605d84ed2d9040cde55cea4',
            'monolith-lettering/lib/convert.py': 'a139bc492bae004644167b40929ccb4f0f7db2bd',
            'monolith-lettering/scene.mjs': '8458633135905774374932f1b4099dc81fa9635b',
            'slipstream-text-flow/LICENSE-PRETEXT.txt': '7b2c0883ac2e14cde4297d0033fab296b6cfece5',
            'slipstream-text-flow/README.md': '79d719b3db86a6983a73049dd45998e725c7743e',
            'slipstream-text-flow/flow.mjs': '500b696f573f2c51ab2889b8d9f52c9b070fe140',
            'slipstream-text-flow/index.html': 'eccc8a1d389fe1630f5adea64b66fcb4ab4af87d',
            'slipstream-text-flow/lib/build.sh': 'dff011e6cfc9f179301d5281f763277c4a25ad31',
            'slipstream-text-flow/lib/pretext.module.js': '3db733ef81ef0295bd6b6084a269b77b6a153ed7',
            'slipstream-text-flow/page.mjs': 'abdc3cabbc6c335c50f564a3503e0e1d0397c2f5',
        }.items()}}
        if (len(rows) != len(sources) or {row['catalog_id'] for row in rows} != set(sources)
                or any(row['source_repo'] != 'S-Pillow/praxis'
                       or row['source_ref'] != 'a324679a9c8871642e2bfd3c307833d697539d52'
                       or row['source_path_or_key'] != 'catalog/examples/' + sources[row['catalog_id']]
                       or row['preview_reference'] != 'catalog/examples/' + sources[row['catalog_id']].split('/')[0] + '/index.html'
                       or row['entry_type'] != 'example'
                       or row['redistribution_status'] != 'approved_for_bundle' for row in rows)
                or any(path not in files or blob_sha(files[path]) != sha for path, sha in expected_blobs.items())):
            raise ValueError('Typography samples inventory, source, font or license identity mismatch')
        expected_count += len(rows)
    # Complete templates and component kits. Every shipped file is identified.
    for name, kind, folders, blobs in (
        ('praxis-complete-templates', 'template', {
            'praxis:templates:quay-operations': 'template-quay-operations',
            'praxis:templates:tidehouse-restaurant': 'template-tidehouse-restaurant',
            'praxis:templates:loudfield-festival': 'template-loudfield-festival',
            'praxis:templates:margin-longread': 'template-margin-longread',
        }, {
            'template-quay-operations/README.md': 'fc3a19a2ffc48793997ec171dddc68f0c444ea64',
            'template-quay-operations/app.js': '4d855141df374bc9c32f247f2f7e77e0fef21646',
            'template-quay-operations/index.html': '5fa60eeae6ee7dfaca5f29d8c851bb097e6f36f6',
            'template-quay-operations/styles.css': '33fb10b3f11454dc10008b86e6a9711591d66379',
            'template-tidehouse-restaurant/README.md': 'fa5f5ba14329baeaa59b00239ac63bbdf1e3a85d',
            'template-tidehouse-restaurant/app.js': 'e7dbf2d2776b704c37001422676a47fd14926071',
            'template-tidehouse-restaurant/fonts/LICENSE-YOUNG-SERIF.txt': 'b2a30e42dcbdcb4c70cd83e7dd70e472fef04b7a',
            'template-tidehouse-restaurant/fonts/young-serif-latin-400-normal.woff2': 'b0b5b2a2f30926a822383ae0050d3897d6fec07a',
            'template-tidehouse-restaurant/index.html': 'cc57aea4e652c5bcbaa4d9d7ffdce9df4a50fe4a',
            'template-tidehouse-restaurant/styles.css': '92d4195ceecb507f1cbbbb5e8fcdac9c8f7eb221',
            'template-loudfield-festival/README.md': 'fc7f56ca3f99fa0ca12a036d46a5e4f89eaedba4',
            'template-loudfield-festival/app.js': '5861d7de861123382e5ba7e8e0a6867adc2e0b89',
            'template-loudfield-festival/fonts/LICENSE-BIG-SHOULDERS.txt': 'b5a4e0dff07361d6a5da5d7bb403796d3e08a8be',
            'template-loudfield-festival/fonts/big-shoulders-display-latin-wght-normal.woff2': 'eb851a53be61576a270672538035977183d36802',
            'template-loudfield-festival/index.html': 'f67f08d46f81f086f24ef43030acc2e90f19b7cb',
            'template-loudfield-festival/styles.css': 'dcc5e5eadc60d8acfb62fde4f3ebce422b5187fb',
            'template-margin-longread/README.md': '98375bf087d2c7270367ae525907323f7e98683d',
            'template-margin-longread/app.js': 'a676acb0d0e9903008f9cd7897b4786c04bb1eed',
            'template-margin-longread/fonts/LICENSE-LITERATA.txt': '9d3b4e3b1e9068fbda799f57833ff831d05cc271',
            'template-margin-longread/fonts/literata-latin-wght-italic.woff2': '25dac6410c91c656a1268252b381c40bd845cdf2',
            'template-margin-longread/fonts/literata-latin-wght-normal.woff2': '3ef7fe2cf5f06980cb2f4efdf539b5a6c6fd1ca3',
            'template-margin-longread/index.html': '5bb51aff184c2a6b92ab56dd040f083e9b95c4c6',
            'template-margin-longread/styles.css': 'aacb6b00c33a5d8f35a767337b447fb02ea5fdaf',
        }),
        ('praxis-component-kit-examples', 'example', {
            'praxis:examples:tactile-controls': 'components-tactile-controls',
            'praxis:examples:working-parts': 'components-working-parts',
        }, {
            'components-tactile-controls/LICENSE-UIVERSE.txt': 'f6c794ca60b0f6f02588f6ed8138972f2215b35a',
            'components-tactile-controls/README.md': 'a5182f28e2081157d7732d0503276d75039761fd',
            'components-tactile-controls/controls.css': '62f943b6db76295ec26e306fb95275bd46a2a0b6',
            'components-tactile-controls/controls.js': '440bc7893411cd3164fc8a067d82bebdd5981c00',
            'components-tactile-controls/index.html': '26c3afada506ffc091af53480050841230175bd6',
            'components-working-parts/README.md': 'd13221470283b00f6d3e29cb839ed43d647efbf9',
            'components-working-parts/index.html': 'ac92968c8cb9e3a2bfc07d2da0ed76b3a8c739d0',
            'components-working-parts/parts.css': '102640ac8bb7176685e9507e4fbd77e35e8a56b2',
            'components-working-parts/parts.js': '896aadaaaa40a836da0e8f1e37a40a969e57467a',
        }),
    ):
        entry_path = 'catalog/entries/' + name + '.json'
        if entry_path not in files:
            continue
        rows = json.loads(files[entry_path])
        shipped = {path for path in files if path.startswith(tuple('catalog/examples/' + folder + '/' for folder in folders.values()))}
        if (len(rows) != len(folders) or {row['catalog_id'] for row in rows} != set(folders)
                or any(row['source_repo'] != 'S-Pillow/praxis'
                       or row['source_ref'] != 'f40d331dccf97ce0e0259bfb4be0d5781960cf31'
                       or row['source_path_or_key'] != 'catalog/examples/' + folders[row['catalog_id']] + '/index.html'
                       or row['preview_reference'] != row['source_path_or_key']
                       or row['entry_type'] != kind
                       or row['redistribution_status'] != 'approved_for_bundle' for row in rows)
                or shipped != {'catalog/examples/' + path for path in blobs}
                or any(blob_sha(files['catalog/examples/' + path]) != sha for path, sha in blobs.items())):
            raise ValueError(name + ' inventory, source, font or license identity mismatch')
        expected_count += len(rows)
    immersive_template_path = 'catalog/entries/praxis-immersive-template.json'
    if immersive_template_path in files:
        # ADIT needs the shared Three.js build and shared typefaces beside it.
        rows = json.loads(files[immersive_template_path])
        folder = 'catalog/examples/template-adit-descent/'
        expected_blobs = {**shared_r182, **{'catalog/examples/' + path: sha for path, sha in {
            'template-adit-descent/README.md': '980b738b76c0a89230fb1e7cfaef37f4193001b8',
            'template-adit-descent/index.html': '2db565d557eb8fff27522c96ab485e172732af11',
            'template-adit-descent/journey.mjs': 'f1c34c06e3e0add54c6dcec9f0f510457ff448b5',
            'template-adit-descent/light.mjs': '123da515b9123edcb694d52cecb8c05cf74c23ee',
            'template-adit-descent/looks.mjs': 'e538b8c4a6abb118a354a9fc36c7b6f12780cbb6',
            'template-adit-descent/mine.mjs': '60716c4d74781311adf25dd0489f77230966bdec',
            'template-adit-descent/page.mjs': '45d0fd22b0bd1619e3ab417fa37c3f45169881cd',
            'template-adit-descent/styles.css': '19bb41a17a3a245f4121d265af47ba31e9ba236e',
        }.items()}}
        shared_type = ('fonts.css', 'anybody.woff2', 'literata.woff2', 'LICENSE-ANYBODY.txt', 'LICENSE-LITERATA.txt')
        if (len(rows) != 1 or rows[0]['catalog_id'] != 'praxis:templates:adit-descent'
                or rows[0]['source_repo'] != 'S-Pillow/praxis'
                or rows[0]['source_ref'] != 'd30d214ed29668d95f1394cf04fba5b88fa6234a'
                or rows[0]['source_path_or_key'] != folder + 'index.html'
                or rows[0]['preview_reference'] != folder + 'index.html'
                or rows[0]['entry_type'] != 'template'
                or rows[0]['redistribution_status'] != 'approved_for_bundle'
                or any('catalog/examples/shared-type/' + name not in files for name in shared_type)
                or any(path not in files or blob_sha(files[path]) != sha for path, sha in expected_blobs.items())):
            raise ValueError('ADIT inventory, source, library, font or license identity mismatch')
        expected_count += 1
    star_flight_path = 'catalog/entries/praxis-star-flight-examples.json'
    if star_flight_path in files:
        # OUTBOUND needs the shared Three.js build, timeline and typefaces beside it.
        rows = json.loads(files[star_flight_path])
        folder = 'catalog/examples/outbound-star-flight/'
        expected_blobs = {**shared_r182, **{'catalog/examples/' + path: sha for path, sha in {
            'outbound-star-flight/LICENSE-HOSHI-STARS.txt': '4e437e376251f43361be6c158c905bcfb6990feb',
            'outbound-star-flight/README.md': '7c42673a378a3dfbfe12db5857ab2770a82387f6',
            'outbound-star-flight/flight.mjs': '2f54c6e8f57227b5c65c14c50306a6d401d02269',
            'outbound-star-flight/index.html': '29114f10ab44cf4d00ee8231531a7089b734b2b1',
            'outbound-star-flight/scene.mjs': '52cb58dc5e068f099abf53c9ad93d5cd4fba2ea2',
            'outbound-star-flight/stars.mjs': '742809d35d4381b3f5db358403eb7c4f942d2ec3',
            'shared-motion/timeline.mjs': '2d62c663669824e86318da0c3db82c04b66a132d',
        }.items()}}
        shared_type = ('fonts.css', 'anybody.woff2', 'literata.woff2', 'LICENSE-ANYBODY.txt', 'LICENSE-LITERATA.txt')
        if (len(rows) != 1 or rows[0]['catalog_id'] != 'praxis:examples:outbound-star-flight'
                or rows[0]['source_repo'] != 'S-Pillow/praxis'
                or rows[0]['source_ref'] != '41bf22e638917e96590b37109bd252f624380046'
                or rows[0]['source_path_or_key'] != folder + 'index.html'
                or rows[0]['preview_reference'] != folder + 'index.html'
                or rows[0]['entry_type'] != 'example'
                or rows[0]['redistribution_status'] != 'approved_for_bundle'
                or any('catalog/examples/shared-type/' + name not in files for name in shared_type)
                or any(path not in files or blob_sha(files[path]) != sha for path, sha in expected_blobs.items())):
            raise ValueError('OUTBOUND inventory, source, star data, library, font or license identity mismatch')
        expected_count += 1
    diorama_path = 'catalog/entries/praxis-diorama-examples.json'
    if diorama_path in files:
        # BEACON ISLAND is complete in its own folder.
        rows = json.loads(files[diorama_path])
        folder = 'catalog/examples/beacon-island-diorama/'
        blobs = {
            'README.md': 'c0146b28a914647d34bbb32290033961ea9d7e82',
            'diorama.js': '9f88efd43ce66504a5a48618c2e3459719cf918d',
            'index.html': '2f32ceb8081e86252c4307744598dbdf873e7887',
            'island.js': '8fcdf55157d7572d1bfc38bafbba2b25132903e8',
            'page.js': '6f4d0b8e0ac9618a3b339faaa3944eb5f2678e5b',
        }
        if (len(rows) != 1 or rows[0]['catalog_id'] != 'praxis:examples:beacon-island-diorama'
                or rows[0]['source_repo'] != 'S-Pillow/praxis'
                or rows[0]['source_ref'] != 'b6bb080567b63ee721c4ae10d0ded35fa390a00b'
                or rows[0]['source_path_or_key'] != folder + 'index.html'
                or rows[0]['preview_reference'] != folder + 'index.html'
                or rows[0]['redistribution_status'] != 'approved_for_bundle'
                or {path for path in files if path.startswith(folder)} != {folder + name for name in blobs}
                or any(blob_sha(files[folder + name]) != sha for name, sha in blobs.items())):
            raise ValueError('BEACON ISLAND inventory or source identity mismatch')
        expected_count += 1
    face_path = 'catalog/entries/praxis-living-face-examples.json'
    if face_path in files:
        # ORION is complete in its own folder, font and font license included.
        rows = json.loads(files[face_path])
        folder = 'catalog/examples/orion-living-face/'
        blobs = {
            'README.md': 'c90bf5dee6c0144ad7b2551f39de0d419f58a723',
            'face.js': '55191da9d26722eff7449ae4622a44c7cf337464',
            'fonts/LICENSE-ATKINSON.txt': '88955733b80000358ef3e5521f3369b276e066a9',
            'fonts/atkinson-hyperlegible-next.woff2': '924a22bab7322667ab90a127a2be34f8a609b519',
            'index.html': 'eb1b4238af227f8f016d303727a0b8bdba149ff7',
            'page.js': '7a5488276e10bf4de5e1f7b0fc07706422319c39',
            'sky.js': 'fab5ff9ec1920d6c500d618a8b048a93fa2c7bd8',
        }
        if (len(rows) != 1 or rows[0]['catalog_id'] != 'praxis:examples:orion-living-face'
                or rows[0]['source_repo'] != 'S-Pillow/praxis'
                or rows[0]['source_ref'] != '6c93c74085b5bb1b9183537f2bfa27d1303bfa11'
                or rows[0]['source_path_or_key'] != folder + 'index.html'
                or rows[0]['preview_reference'] != folder + 'index.html'
                or rows[0]['redistribution_status'] != 'approved_for_bundle'
                or {path for path in files if path.startswith(folder)} != {folder + name for name in blobs}
                or any(blob_sha(files[folder + name]) != sha for name, sha in blobs.items())):
            raise ValueError('ORION inventory, source, font or license identity mismatch')
        expected_count += 1
    motion_path = 'catalog/entries/praxis-motion-examples.json'
    if motion_path in files:
        # Four samples and the modules they share are one unit: all present, or none.
        rows = {row['catalog_id']: row for row in json.loads(files[motion_path])}
        expected_blobs = {**shared_r182, **{'catalog/examples/' + path: sha for path, sha in {
            'shared-motion/LICENSE-EMIL.txt': '57b46f1fd11dc62351ea548104a88aa3f659c11b',
            'shared-motion/README.md': '7444f59752fd5f470b4753c4b97f2922e797596e',
            'shared-motion/gesture.mjs': 'da2677168ae65ec25900b25b78dd5ced0e3a5e9f',
            'shared-motion/layout.mjs': 'c90dbddc19e40dca7c21a9c0958a9f44d38e9897',
            'shared-motion/loop.mjs': '50eec93deaf75a6a5c6303ac671c5c560b35558a',
            'shared-motion/measure.mjs': '03bc1ba0409c3a5cb677ff51e350c4f8e1d9f4fd',
            'shared-motion/spring.mjs': 'eb2719f617736dd1c7d8b627fd3136b164ee385b',
            'shared-motion/timeline.mjs': '2d62c663669824e86318da0c3db82c04b66a132d',
            'hawser-gesture-sheet/README.md': 'fdb4f5f9ff1de436855699117568a2bb2c554905',
            'hawser-gesture-sheet/app.mjs': '975c7f7181400a375ff8b9a92643d9debeca245d',
            'hawser-gesture-sheet/index.html': '0e50f276eb506324d76f3e01d06e25af6dc074e5',
            'relay-shared-continuity/README.md': '53da4ee18e3b09964666fe10b96ee0cc7f3c3811',
            'relay-shared-continuity/app.mjs': 'e12338067e67c576de9c0c3a61867b5e34e618c6',
            'relay-shared-continuity/index.html': 'a5093dcba6c35cf5a5b8e86c84f0bf156e950508',
            'relay-shared-continuity/moths.mjs': '08971c08722a30456ef76a3fd1d53ed0a747090b',
            'shared-nature-kit/README.md': 'dde83c89a0dfd673e172450ab48a1e28c5389317',
            'shared-nature-kit/nature.mjs': '0446af44cf0c10edb43105b454e0e23bca84fcb8',
            'overture-timeline-scene/README.md': '45c23300fcd9a772ce958b2dc6baaf5297c1afda',
            'overture-timeline-scene/app.mjs': '8c75ae90614627b6a749785f4f098da5308fd53c',
            'overture-timeline-scene/index.html': 'f860edde66b1c9d7092cd415e2d9e6e10f6a1d48',
            'overture-timeline-scene/pavilion.mjs': '85607d431246977dd08478234fe6f47d11dcd049',
            'overture-timeline-scene/score.mjs': '9982748c2eaef4b5875ccc6bc972a5296021bf56',
            'reversal-interruption-bench/README.md': 'f5c14e8be39f08b9e65a6a7820defebb6f504390',
            'reversal-interruption-bench/app.mjs': 'd9ead5fc38b947590a521b50a4f8f52eb436b4b0',
            'reversal-interruption-bench/index.html': 'd554251f2a1a1edf1d9fa64025ef7034cf50707e',
        }.items()}}
        sources = {
            'praxis:examples:hawser-gesture-sheet': 'catalog/examples/hawser-gesture-sheet/app.mjs',
            'praxis:examples:relay-shared-continuity': 'catalog/examples/relay-shared-continuity/app.mjs',
            'praxis:examples:overture-timeline-scene': 'catalog/examples/overture-timeline-scene/score.mjs',
            'praxis:examples:reversal-interruption-bench': 'catalog/examples/reversal-interruption-bench/app.mjs',
        }
        if (list(rows) != list(sources) or len(json.loads(files[motion_path])) != len(sources)
                or any(row['source_repo'] != 'S-Pillow/praxis' or row['source_ref'] != '04199f36a6e19f2961a15d7127958f6011fcf79e'
                       or row['source_path_or_key'] != sources[cid]
                       or row['preview_reference'] != sources[cid].rsplit('/', 1)[0] + '/index.html'
                       or row['entry_type'] != 'example' or row['redistribution_status'] != 'approved_for_bundle'
                       for cid, row in rows.items())
                or any(path not in files or blob_sha(files[path]) != sha for path, sha in expected_blobs.items())):
            raise ValueError('Motion samples inventory, source, library or license identity mismatch')
        expected_count += len(sources)
    if (framework['framework_version'], len(registry), len(catalog), len(starter)) != ('8.12', 5, expected_count, 9):
        raise ValueError('Update distribution adapters for changed framework or inventory')
    return {
        'distribution': 'Praxis GitHub-distributed skills-only package',
        'package_state': state, 'plugin_version': version, 'source_release': None if state == 'candidate' else 'v' + version,
        'source_repository': 'https://github.com/S-Pillow/praxis',
        'source_commit': commit, 'source_git_tree_sha1': tree,
        'source_root': 'references/release/', 'source_file_count': len(files),
        'source_uncompressed_bytes': sum(map(len, files.values())),
        'framework_version': framework['framework_version'],
        'framework_canonical_docx_sha256_recorded': framework['source_sha256'],
        'framework_full_projection_sha256_verified': full.hexdigest(),
        'framework_projection_manifest_sha256_verified': digest(files['framework/projection-manifest.json']),
        'specialists': [{k: s[k] for k in ('id', 'version', 'skill')} for s in registry],
        'catalog_unique_records': len(catalog), 'illustrative_starter_records': len(starter),
        'source_files': [{'path': p, 'bytes': len(data), 'git_blob_sha1': blob_sha(data),
                          'sha256': digest(data)} for p, data in sorted(files.items())],
    }


def archive_bytes(files):
    """Portable deterministic ZIP: no platform/zlib-dependent compression metadata."""
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, 'w', compression=zipfile.ZIP_STORED) as archive:
        for path, data in sorted(files.items()):
            info = zipfile.ZipInfo(safe_path(path), date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data)
    payload = stream.getvalue()
    if read_zip(payload) != files:
        raise ValueError('Generated ZIP inventory or bytes differ from expected files')
    return payload


def package_state(root, ref, commit, version, candidate):
    if not candidate:
        tag = 'refs/tags/v' + version
        if ref not in (tag, 'v' + version) or git(root, 'rev-parse', '--verify', tag + '^{commit}').decode().strip() != commit:
            raise ValueError('Release build requires the exact matching version tag; use --candidate for evaluation')
    return 'candidate' if candidate else 'tag-bound (publication not asserted)'


def package(root, ref, candidate=False):
    commit, tree, files = snapshot(root, ref)
    version = source_version(files)
    state = package_state(root, ref, commit, version, candidate)
    identity = source_identity(files, commit, tree, version, state)
    chatgpt = {PREFIX + p: data for p, data in files.items()}
    replacements = {'@VERSION@': version, '@COMMIT@': commit, '@FILE_COUNT@': str(len(files)), '@STATE@': state}
    for source, target in TEMPLATES.items():
        data = files['packaging/chatgpt/' + source]
        if source.endswith('.in'):
            rendered = data.decode('utf-8')
            for placeholder, value in replacements.items():
                rendered = rendered.replace(placeholder, value)
            if re.search(r'@[A-Z_]+@', rendered):
                raise ValueError('Unresolved package template: ' + source)
            data = rendered.encode('utf-8')
        chatgpt[target] = data
    manifest = json.loads(chatgpt['praxis/plugin.json'])
    if (manifest['$schema'] != 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json' or
            manifest['name'] != 'praxis' or manifest['version'] != version or
            'apps' in manifest or 'mcpServers' in manifest or
            'apps' in manifest.get('extensions', {}).get('com.openai', {})):
        raise ValueError('ChatGPT plugin identity or skills-only contract mismatch')
    interface = manifest['extensions']['com.openai']['interface']
    if len(interface['shortDescription']) > 30 or any('praxis/' + interface[k].removeprefix('./') not in chatgpt for k in ('logo', 'composerIcon')):
        raise ValueError('ChatGPT plugin listing or icon reference mismatch')
    chatgpt['praxis/skills/praxis/references/PACKAGE-IDENTITY.json'] = json_bytes(identity)
    suffix = '-candidate-' + commit[:12] if candidate else ''
    assets = {
        'Praxis_ChatGPT_Plugin_v' + version + suffix + '.zip': archive_bytes(chatgpt),
        'Praxis_Claude_v' + version + suffix + '.plugin': archive_bytes(files),
    }
    sums = ['# Praxis v' + version + ' | ' + state, '# Source commit: ' + commit, '# Git tree: ' + tree]
    sums.extend(digest(data) + '  ' + name for name, data in sorted(assets.items()))
    assets['SHA256SUMS.txt'] = ('\n'.join(sums) + '\n').encode('ascii')
    return identity, assets


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ref', required=True, help='Exact release tag, or candidate Git ref with --candidate')
    parser.add_argument('--out', required=True, type=Path, help='New output directory (never overwrite)')
    parser.add_argument('--candidate', action='store_true', help='Build evaluation assets, not release-labeled files')
    args = parser.parse_args()
    try:
        identity, assets = package(ROOT, args.ref, args.candidate)
        args.out.mkdir(parents=True, exist_ok=False)
        for name, data in assets.items():
            with (args.out / name).open('xb') as target:
                target.write(data)
        print(assets['SHA256SUMS.txt'].decode('ascii'), end='')
        print('Verified source files:', identity['source_file_count'])
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError, zipfile.BadZipFile) as exc:
        parser.exit(2, 'Packaging failed: ' + str(exc) + '\n')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
