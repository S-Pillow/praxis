#!/usr/bin/env node
// Strict validation of this candidate's intended Cursor component surface, not a native-host or signature check.
import { readFile, lstat, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const SKILL = 'packaging/cursor/skills/praxis/SKILL.md';
const COMMANDS = ['builder-payload', 'recommend-design'];
const RULE = 'rules/praxis-plugin-paths.mdc';
const URL = 'https://github.com/S-Pillow/praxis';
const KEYS = ['name', 'version', 'description', 'author', 'homepage', 'repository', 'license', 'keywords', 'logo', 'skills', 'commands', 'rules'];
const text = value => typeof value === 'string' && value.trim().length > 0;

export async function validate(root) {
  root = path.resolve(root);
  async function entry(rel, directory = false) {
    assert(typeof rel === 'string' && rel.length && !rel.includes('\\') && !rel.includes(':') && rel.split('/').every(p => p && p !== '.' && p !== '..'), `Unsafe path: ${rel}`);
    let target = root;
    const parts = rel.split('/');
    for (let i = 0; i < parts.length; i++) {
      target = path.join(target, parts[i]);
      const stat = await lstat(target);
      assert(!stat.isSymbolicLink(), `Symbolic link: ${rel}`);
      assert(i < parts.length - 1 || directory ? stat.isDirectory() : stat.isFile(), `Wrong file type: ${rel}`);
    }
    return target;
  }
  const read = async rel => readFile(await entry(rel), 'utf8');
  const json = async rel => JSON.parse(await read(rel));
  async function exactDir(rel, names) {
    assert.deepEqual((await readdir(await entry(rel, true))).sort(), [...names].sort(), `Unexpected or missing components: ${rel}`);
  }
  async function frontmatter(rel, expected) {
    const raw = (await read(rel)).replace(/\r\n/g, '\n');
    const match = raw.match(/^---\n([\s\S]+?)\n---\n([\s\S]+)$/);
    assert(match && text(match[2]), `Missing frontmatter/body: ${rel}`);
    const fields = Object.create(null);
    for (const line of match[1].split('\n')) {
      const pair = line.match(/^([a-zA-Z][a-zA-Z-]*): (\S.*)$/);
      assert(pair && !(pair[1] in fields), `Invalid or duplicate frontmatter field: ${rel}`);
      fields[pair[1]] = pair[2];
    }
    assert.deepEqual(Object.keys(fields).sort(), [...Object.keys(expected), 'description'].sort(), `Unexpected frontmatter fields: ${rel}`);
    assert(text(fields.description), `Missing description: ${rel}`);
    for (const [key, value] of Object.entries(expected)) assert.equal(fields[key], value, `${rel}: ${key}`);
    return match[2];
  }
  const m = await json('.cursor-plugin/plugin.json');
  const canonical = await json('.claude-plugin/plugin.json');
  assert.deepEqual(Object.keys(m).sort(), [...KEYS].sort(), 'Unexpected/missing manifest fields');
  assert.equal(m.name, 'praxis');
  assert(typeof m.version === 'string' && /^[0-9]+\.[0-9]+\.[0-9]+$/.test(m.version), 'Missing/invalid version');
  assert.equal(m.version, canonical.version, 'Version differs from canonical plugin');
  assert.equal(canonical.name, 'praxis');
  assert.equal(m.license, 'Apache-2.0');
  assert(text(m.description));
  assert.deepEqual(Object.keys(m.author), ['name'], 'Only public author name is permitted');
  assert(text(m.author.name));
  assert.equal(m.homepage, URL);
  assert.equal(m.repository, URL);
  assert(Array.isArray(m.keywords) && m.keywords.length && m.keywords.every(text));
  assert.equal(m.logo, 'assets/logo.svg');
  assert.match(await read(m.logo), /^<svg\b/);
  assert.equal(m.skills, './packaging/cursor/skills/');
  assert.equal(m.commands, './commands/');
  assert.equal(m.rules, './rules/');
  await exactDir('packaging/cursor/skills', ['praxis']);
  await exactDir('packaging/cursor/skills/praxis', ['SKILL.md']);
  await exactDir('commands', COMMANDS.map(c => c + '.md'));
  await exactDir('rules', ['praxis-plugin-paths.mdc']);
  const rootEntries = await readdir(root);
  for (const p of ['plugin.json', 'SKILL.md', 'agents', 'hooks', 'hooks.json', 'mcp.json', '.mcp.json']) assert(!rootEntries.includes(p), `Unexpected default-discovered component: ${p}`);
  const loader = await frontmatter(SKILL, {name: 'praxis', 'disable-model-invocation': 'true'});
  assert.match(loader, /Activate only when the user or an authorized controlling project selects Praxis/);
  assert.match(loader, /canonical Praxis entry/);
  for (const c of COMMANDS) await frontmatter(`commands/${c}.md`, {name: c});
  const lookup = await read('commands/recommend-design.md');
  assert(!/--platform\s+(web|mobile|desktop)\b/.test(lookup), 'Hardcoded platform');
  assert.match(lookup, /otherwise omit it/);
  await frontmatter(RULE, {alwaysApply: 'false'});
  for (const rel of ['README.md', 'LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md', 'docs/PLUGIN-CURSOR.md', 'skills/praxis/SKILL.md', 'skills/praxis/references/builder-payload.md', 'framework/projection-manifest.json', 'framework/references/overview.md', 'framework/references/operational-entry.md', 'framework/references/canonical.md', 'framework/references/manifest.json', 'scripts/framework_delivery.py', 'scripts/host_initialization.py', 'catalog/SEARCH.md', 'scripts/recommend_design.py', 'knowledge/capabilities/INDEX.md', 'knowledge/repository-quality/INDEX.md']) await entry(rel);
  await entry('catalog/entries', true);
  const registry = (await json('skills/specialists.json')).specialists;
  assert(Array.isArray(registry) && registry.length === 5 && new Set(registry.map(s => s.id)).size === 5, 'Specialist registry mismatch');
  for (const s of registry) await entry(s.skill);
  return {name: m.name, version: m.version, skills: 1, commands: COMMANDS.length, rules: 1, specialists: registry.length};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    assert(process.argv.length <= 3, 'Usage: node scripts/validate-cursor-plugin.mjs [checkout-root]');
    console.log('Cursor candidate static validation passed:', JSON.stringify(await validate(process.argv[2] || process.cwd())));
  } catch (e) {
    console.error('Cursor candidate validation failed:', e.message);
    process.exitCode = 1;
  }
}
