#!/usr/bin/env python3
"""Build self-contained Agent Skills and Copilot plugin candidates from Git."""
import argparse
import json
from pathlib import Path
import re

try:
    from . import package_plugins as core
except ImportError:
    import package_plugins as core


def build(root, ref, release=False):
    commit, tree, source = core.snapshot(root, ref)
    version = core.source_version(source)
    state = core.package_state(root, ref, commit, version, not release)
    identity = core.source_identity(source, commit, tree, version, state)
    identity['distribution'] = 'Praxis portable Agent Skill / Copilot plugin ' + state
    template = source['packaging/agent-skills/SKILL.md.in'].decode('utf-8')
    shared = {'references/release/' + path: data for path, data in source.items()}
    shared['references/PACKAGE-IDENTITY.json'] = core.json_bytes(identity)
    shared['agents/openai.yaml'] = source['packaging/chatgpt/openai.yaml']

    def skill(policy):
        rendered = template
        for key, value in {'VERSION': version, 'COMMIT': commit, 'STATE': state,
                           'HOST_POLICY': policy}.items():
            rendered = rendered.replace('@' + key + '@', value)
        if re.search(r'@[A-Z_]+@', rendered):
            raise ValueError('Unresolved skill template')
        return dict(shared, **{'SKILL.md': rendered.encode('utf-8')})

    portable = skill('')
    copilot = skill('disable-model-invocation: true\n')
    manifest = {'$schema': 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
                'name': 'praxis', 'version': version, 'license': 'Apache-2.0',
                'description': 'Praxis: explicitly selected AIPF governance and five advisory specialists.',
                'homepage': 'https://github.com/S-Pillow/praxis',
                'repository': 'https://github.com/S-Pillow/praxis'}
    plugin = {'praxis/plugin.json': core.json_bytes(manifest)}
    plugin.update({'praxis/skills/praxis/' + path: data for path, data in copilot.items()})
    plugin['praxis/README.md'] = source['docs/AGENT-SKILLS.md']
    suffix = ('' if release else '-candidate-' + commit[:12]) + '.zip'
    assets = {
        'Praxis_Agent_Skill_v' + version + suffix: core.archive_bytes(
            {'praxis/' + path: data for path, data in portable.items()}),
        'Praxis_Copilot_Skill_v' + version + suffix: core.archive_bytes(
            {'praxis/' + path: data for path, data in copilot.items()}),
        'Praxis_Copilot_Plugin_v' + version + suffix: core.archive_bytes(plugin),
    }
    sums = ['# ' + ('Candidate only' if not release else state) + ' | source commit: ' + commit, '# Git tree: ' + tree]
    sums.extend(core.digest(data) + '  ' + name for name, data in sorted(assets.items()))
    assets['SHA256SUMS.txt'] = ('\n'.join(sums) + '\n').encode('ascii')
    return identity, assets


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ref', required=True)
    parser.add_argument('--out', required=True, type=Path, help='New output directory')
    parser.add_argument('--release', action='store_true', help='Require exact version tag')
    args = parser.parse_args()
    identity, assets = build(core.ROOT, args.ref, release=args.release)
    args.out.mkdir(parents=True, exist_ok=False)
    for name, data in assets.items():
        with (args.out / name).open('xb') as target:
            target.write(data)
    print(assets['SHA256SUMS.txt'].decode('ascii'), end='')
    print('Verified source files:', identity['source_file_count'])


if __name__ == '__main__':
    main()
