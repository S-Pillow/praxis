#!/usr/bin/env python3
"""Stage a native and skill-contributing VS Code extension from exact Git bytes; candidate or exact-tag VSIX."""
import argparse
import json
import mimetypes
from pathlib import Path, PurePosixPath
import re
import xml.etree.ElementTree as ET

try:
    from . import package_plugins as core
except ImportError:
    import package_plugins as core

PREFIX = 'skills/praxis/'
SOURCE = PREFIX + 'references/release/'
IDENTITY = PREFIX + 'references/PACKAGE-IDENTITY.json'
NS = 'http://schemas.microsoft.com/developer/vsx-schema/2011'
CT = 'http://schemas.openxmlformats.org/package/2006/content-types'
PUBLISHER = 'ForgeForward'
COMMANDS = ['praxis.doctor', 'praxis.verifyInstallation', 'praxis.browseSpecialists', 'praxis.searchDesignCatalog']


def render(data, values):
    text = data.decode('utf-8')
    for key, value in values.items():
        text = text.replace('@' + key + '@', value)
    if re.search(r'@[A-Z_]+@', text):
        raise ValueError('Unresolved template placeholder')
    return text.encode('utf-8')


def stage(root, ref, release=False):
    commit, tree, source = core.snapshot(root, ref)
    version = core.source_version(source)
    state = core.package_state(root, ref, commit, version, not release)
    identity = core.source_identity(source, commit, tree, version, state)
    identity.update(distribution='Praxis VS Code Marketplace extension ' + state,
                    extension_id=PUBLISHER + '.praxis')
    values = dict(VERSION=version, COMMIT=commit, TREE=tree, STATE=state,
                  HOST_POLICY='disable-model-invocation: true\n')
    files = {SOURCE + path: data for path, data in source.items()}
    files[PREFIX + 'SKILL.md'] = render(source['packaging/agent-skills/SKILL.md.in'], values)
    files[PREFIX + 'agents/openai.yaml'] = source['packaging/chatgpt/openai.yaml']
    files[IDENTITY] = core.json_bytes(identity)
    for name in ('extension.cjs', 'runtime.cjs'):
        files['native/' + name] = source['packaging/vscode/native/' + name]
    files['native/snapshot-anchor.json'] = core.json_bytes({
        'identitySha256': core.digest(files[IDENTITY]), 'sourceCommit': commit,
        'sourceTree': tree, 'sourceFileCount': len(source)})
    for name in ('package.json', 'README.md', 'CHANGELOG.md'):
        files[name] = render(source['packaging/vscode/' + name + '.in'], values)
    files['assets/praxis.png'] = source['packaging/vscode/praxis.png']
    for name in ('LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md'):
        files[name] = source[name]
    files['.vscodeignore'] = source['packaging/vscode/vscodeignore']
    validate_stage(files, source, identity)
    return identity, files


def validate_stage(files, source, identity):
    manifest = json.loads(files['package.json'])
    if (manifest['publisher'] != PUBLISHER or manifest['name'] != 'praxis' or
            manifest['version'] != identity['plugin_version'] or
            manifest['engines']['vscode'] != '^1.109.0' or
            manifest.get('main') != './native/extension.cjs' or manifest.get('extensionKind') != ['ui'] or
            set(manifest['contributes']) != {'chatSkills', 'commands'} or
            manifest['contributes']['chatSkills'] != [{'path': './skills/praxis/SKILL.md'}] or
            [x['command'] for x in manifest['contributes']['commands']] != COMMANDS or
            manifest.get('activationEvents') != ['onCommand:' + c for c in COMMANDS]):
        raise ValueError('Extension identity or contribution mismatch')
    forbidden = {'browser', 'extensionDependencies', 'extensionPack', 'enabledApiProposals', 'scripts', 'dependencies'}
    if forbidden & manifest.keys():
        raise ValueError('Unexpected runtime or dependency contribution')
    for name in ('extension.cjs', 'runtime.cjs'):
        if files.get('native/' + name) != source['packaging/vscode/native/' + name]:
            raise ValueError('Native adapter mismatch: ' + name)
    if json.loads(files['native/snapshot-anchor.json']) != {
            'identitySha256': core.digest(files[IDENTITY]), 'sourceCommit': identity['source_commit'],
            'sourceTree': identity['source_git_tree_sha1'], 'sourceFileCount': len(source)}:
        raise ValueError('Native snapshot anchor mismatch')
    if not files[manifest['icon']].startswith(b'\x89PNG\r\n\x1a\n'):
        raise ValueError('Missing PNG icon')
    loader = files[PREFIX + 'SKILL.md'].decode('utf-8')
    frontmatter = loader.split('---\n', 2)[1]
    if ('name: praxis\n' not in frontmatter or
            'disable-model-invocation: true\n' not in frontmatter or
            'Activate only when' not in loader or identity['source_commit'] not in loader):
        raise ValueError('Explicit activation or source identity missing')
    if {p[len(SOURCE):]: b for p, b in files.items() if p.startswith(SOURCE)} != source:
        raise ValueError('Source inventory or bytes differ')
    if json.loads(files[IDENTITY]) != identity:
        raise ValueError('Package identity mismatch')
    for name in ('LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md'):
        if files[name] != source[name]:
            raise ValueError('Missing or altered notice: ' + name)


def xml_bytes(node):
    return ET.tostring(node, encoding='utf-8', xml_declaration=True)


def local_test_vsix(files):
    """Create a deterministic unsigned VSIX for local trials, NOT a vsce release."""
    m = json.loads(files['package.json'])
    root = ET.Element('PackageManifest', {'Version': '2.0.0', 'xmlns': NS})
    meta = ET.SubElement(root, 'Metadata')
    ET.SubElement(meta, 'Identity', Language='en-US', Id=m['name'],
                  Version=m['version'], Publisher=m['publisher'])
    for name, value in [('DisplayName', m['displayName']), ('Description', m['description']),
                        ('Tags', ','.join(m['keywords'])), ('Categories', ','.join(m['categories'])),
                        ('GalleryFlags', 'Public')]:
        ET.SubElement(meta, name).text = value
    props = ET.SubElement(meta, 'Properties')
    for key, value in {'Microsoft.VisualStudio.Code.Engine': m['engines']['vscode'],
                       'Microsoft.VisualStudio.Code.ExecutesCode': 'false',
                       'Microsoft.VisualStudio.Services.Links.Source': m['homepage'],
                       'Microsoft.VisualStudio.Services.Links.Support': m['bugs']['url'],
                       'Microsoft.VisualStudio.Services.Content.Pricing': 'Free'}.items():
        ET.SubElement(props, 'Property', Id=key, Value=value)
    ET.SubElement(meta, 'License').text = 'extension/LICENSE'
    ET.SubElement(meta, 'Icon').text = 'extension/' + m['icon']
    install = ET.SubElement(root, 'Installation')
    ET.SubElement(install, 'InstallationTarget', Id='Microsoft.VisualStudio.Code')
    ET.SubElement(root, 'Dependencies')
    assets = ET.SubElement(root, 'Assets')
    for kind, path in [('Microsoft.VisualStudio.Code.Manifest', 'package.json'),
                       ('Microsoft.VisualStudio.Services.Content.Details', 'README.md'),
                       ('Microsoft.VisualStudio.Services.Content.Changelog', 'CHANGELOG.md'),
                       ('Microsoft.VisualStudio.Services.Content.License', 'LICENSE'),
                       ('Microsoft.VisualStudio.Services.Icons.Default', m['icon'])]:
        ET.SubElement(assets, 'Asset', Type=kind, Path='extension/' + path, Addressable='true')
    entries = {'extension/' + p: b for p, b in files.items() if p != '.vscodeignore'}
    entries['extension.vsixmanifest'] = xml_bytes(root)
    types = ET.Element('Types', xmlns=CT)
    extensions = {PurePosixPath(p).suffix.lower().lstrip('.') for p in entries}
    for ext in sorted(extensions - {''}):
        mime = {'vsixmanifest': 'text/xml', 'json': 'application/json'}.get(ext)
        ET.SubElement(types, 'Default', Extension=ext,
                      ContentType=mime or mimetypes.guess_type('file.' + ext)[0] or 'application/octet-stream')
    for p in sorted(entries):
        if not PurePosixPath(p).suffix:
            ET.SubElement(types, 'Override', PartName='/' + p, ContentType='application/octet-stream')
    entries['[Content_Types].xml'] = xml_bytes(types)
    return core.archive_bytes(entries)


def verify_vsix(data, files):
    """Check actual payload (including an official vsce result) against the stage."""
    entries = core.read_zip(data)
    manifest = json.loads(entries['extension/package.json'])
    expected = json.loads(files['package.json'])
    if manifest != expected:
        raise ValueError('VSIX manifest differs from staged manifest')
    root = ET.fromstring(entries['extension.vsixmanifest'])
    tag = lambda name: '{' + NS + '}' + name
    ident = root.find('./' + tag('Metadata') + '/' + tag('Identity'))
    if ident is None or any(ident.get(k) != v for k, v in {'Id': expected['name'],
            'Publisher': expected['publisher'], 'Version': expected['version']}.items()):
        raise ValueError('VSIX XML identity mismatch')
    target = root.find('./' + tag('Installation') + '/' + tag('InstallationTarget'))
    if target is None or target.get('Id') != 'Microsoft.VisualStudio.Code':
        raise ValueError('Incorrect installation target')
    ET.fromstring(entries['[Content_Types].xml'])
    if any(not p.startswith('extension/') and p not in {'extension.vsixmanifest','[Content_Types].xml'} for p in entries):
        raise ValueError('Unexpected archive root entry')
    packaged = {p.removeprefix('extension/'): b for p, b in entries.items() if p.startswith('extension/')}
    aliases = {'LICENSE': 'LICENSE.txt', 'README.md': 'readme.md', 'CHANGELOG.md': 'changelog.md'}
    used = set()
    for p, data in files.items():
        if p == '.vscodeignore':
            continue
        candidates = [k for k in (p, aliases.get(p)) if k in packaged]
        if len(candidates) != 1:
            raise ValueError('Missing or duplicate packaged path: ' + p)
        key = candidates[0]
        used.add(key)
        if p == 'package.json':
            if json.loads(packaged[key]) != json.loads(data):
                raise ValueError('Packaged manifest changed')
        elif packaged[key] != data:
            raise ValueError('Packaged bytes changed: ' + p)
    if used != set(packaged):
        raise ValueError('Unexpected packaged files')
    return packaged


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ref', required=True)
    parser.add_argument('--out', type=Path, help='New staging directory')
    parser.add_argument('--local-test-vsix', type=Path, help='Optional unsigned local trial artifact (not vsce)')
    parser.add_argument('--verify-vsix', type=Path, help='Verify existing package against this committed source')
    parser.add_argument('--release', action='store_true', help='Require exact version tag')
    args = parser.parse_args()
    if args.release and args.local_test_vsix:
        parser.error('Unsigned trial artifacts require candidate mode')
    if not (args.out or args.local_test_vsix or args.verify_vsix):
        parser.error('Select at least one output or verification action')
    identity, files = stage(core.ROOT, args.ref, release=args.release)
    if args.out:
        args.out.mkdir(parents=True, exist_ok=False)
        for p, b in files.items():
            target = args.out / p
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(b)
    if args.local_test_vsix:
        data = local_test_vsix(files)
        verify_vsix(data, files)
        with args.local_test_vsix.open('xb') as f:
            f.write(data)
        print('Unsigned local trial only:', core.digest(data))
    if args.verify_vsix:
        verify_vsix(args.verify_vsix.read_bytes(), files)
        print('VSIX payload verified:', core.digest(args.verify_vsix.read_bytes()))
    print('Source:', identity['source_commit'], identity['source_git_tree_sha1'], identity['source_file_count'])


if __name__ == '__main__':
    main()
