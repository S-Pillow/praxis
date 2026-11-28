#!/usr/bin/env python3
"""Build all Praxis candidate distributions from one immutable Git commit."""
import argparse
import json
from pathlib import Path

try:
    from . import package_plugins as core, package_agent_skills as agents, package_vscode as vscode
except ImportError:
    import package_plugins as core
    import package_agent_skills as agents
    import package_vscode as vscode


def build(root, ref):
    commit, tree, source = core.snapshot(root, ref)
    version = core.source_version(source, require_cursor=True)
    identity = core.source_identity(source, commit, tree, version, 'candidate')
    identity['distribution'] = 'Praxis consolidated candidate'
    outputs = {}
    for meta, assets in (core.package(root, commit, candidate=True), agents.build(root, commit)):
        for key in ('source_commit', 'source_git_tree_sha1', 'source_files', 'plugin_version',
                    'package_state', 'source_release'):
            if meta[key] != identity[key]:
                raise ValueError('Distribution identity mismatch: ' + key)
        for name, data in assets.items():
            if name == 'SHA256SUMS.txt':
                continue
            name = name.replace('Praxis_ChatGPT_Plugin_', 'Praxis_OpenAI_Plugin_')
            if name in outputs:
                raise ValueError('Duplicate output: ' + name)
            outputs[name] = data
    outputs['Praxis_Cursor_Plugin_v' + version + '-candidate-' + commit[:12] + '.zip'] = core.archive_bytes(source)
    meta, stage = vscode.stage(root, commit)
    for key in ('source_commit', 'source_git_tree_sha1', 'source_files', 'plugin_version',
                'package_state', 'source_release'):
        if meta[key] != identity[key]:
            raise ValueError('VS Code stage identity mismatch: ' + key)
    outputs.update({'vscode-stage/' + name: data for name, data in stage.items()})
    outputs['DISTRIBUTION-IDENTITY.json'] = core.json_bytes(identity)
    sums = ['# Praxis v' + version + ' | candidate only', '# Source commit: ' + commit, '# Git tree: ' + tree]
    sums.extend(core.digest(data) + '  ' + name for name, data in sorted(outputs.items()))
    outputs['SHA256SUMS.txt'] = ('\n'.join(sums) + '\n').encode('ascii')
    return identity, outputs


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ref', required=True)
    parser.add_argument('--out', required=True, type=Path, help='New directory outside the checkout')
    args = parser.parse_args()
    out = args.out.resolve()
    if out == core.ROOT or core.ROOT in out.parents:
        parser.error('Output must be outside the source checkout')
    identity, outputs = build(core.ROOT, args.ref)
    out.mkdir(parents=True, exist_ok=False)
    for name, data in outputs.items():
        target = out / core.safe_path(name)
        target.parent.mkdir(parents=True, exist_ok=True)
        with target.open('xb') as stream:
            stream.write(data)
    print('Candidate:', identity['plugin_version'], identity['source_commit'], identity['source_git_tree_sha1'])
    print('Verified source files:', identity['source_file_count'])
    print('Archives:', sum(name.endswith(('.zip', '.plugin')) for name in outputs))
    print('VS Code stage only; official VSIX is a separate build and verification gate.')
    print('Checksums:', out / 'SHA256SUMS.txt')


if __name__ == '__main__':
    main()
