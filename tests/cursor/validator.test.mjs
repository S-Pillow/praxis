import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, rm, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { validate } from '../../scripts/validate-cursor-plugin.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const manifest = '.cursor-plugin/plugin.json';
const loader = 'packaging/cursor/skills/praxis/SKILL.md';
const rule = 'rules/praxis-plugin-paths.mdc';
const lookup = 'commands/recommend-design.md';
async function fixture(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'praxis-cursor-'));
  t.after(() => rm(dir, {recursive: true, force: true}));
  for (const rel of ['.cursor-plugin', '.claude-plugin', 'assets', 'commands', 'rules', 'packaging/cursor', 'skills', 'framework', 'knowledge', 'catalog/SEARCH.md', 'scripts/recommend_design.py', 'README.md', 'LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md', 'docs/PLUGIN-CURSOR.md']) {
    const dest = path.join(dir, rel);
    await mkdir(path.dirname(dest), {recursive: true});
    await cp(path.join(root, rel), dest, {recursive: true});
  }
  await mkdir(path.join(dir, 'catalog/entries'), {recursive: true});
  return dir;
}
async function edit(dir, rel, fn) {
  const target = path.join(dir, rel);
  await writeFile(target, fn(await readFile(target, 'utf8')));
}
async function mutateManifest(dir, fn) {
  await edit(dir, manifest, raw => { const m = JSON.parse(raw); fn(m); return JSON.stringify(m); });
}

test('actual checkout and explicit component surface', async () => {
  assert.deepEqual(await validate(root), {name: 'praxis', version: JSON.parse(await readFile(path.join(root, '.claude-plugin/plugin.json'), 'utf8')).version, skills: 1, commands: 2, rules: 1, specialists: 5});
});
for (const rel of [manifest, loader, rule, lookup, 'commands/builder-payload.md', 'assets/logo.svg', 'skills/architecture/SKILL.md']) {
  test(`reject missing ${rel}`, async t => {
    const dir = await fixture(t);
    await rm(path.join(dir, rel));
    await assert.rejects(validate(dir));
  });
}
for (const [name, change] of [
  ['missing version', m => delete m.version],
  ['mismatched version', m => {m.version = '0.0.0';}],
  ['unsafe logo', m => {m.logo = '../outside.svg';}],
  ['default specialist discovery', m => delete m.skills],
  ['unexpected MCP', m => {m.mcpServers = {};}],
  ['private email field', m => {m.author.email = 'example@example.invalid';}],
]) {
  test(`reject ${name}`, async t => {
    const dir = await fixture(t);
    await mutateManifest(dir, change);
    await assert.rejects(validate(dir));
  });
}
for (const [name, rel, change] of [
  ['automatic skill invocation', loader, raw => raw.replace('disable-model-invocation: true', 'disable-model-invocation: false')],
  ['always-applied rule', rule, raw => raw.replace('alwaysApply: false', 'alwaysApply: true')],
  ['duplicate rule key', rule, raw => raw.replace('alwaysApply: false', 'alwaysApply: false\nalwaysApply: true')],
  ['fixed platform', lookup, raw => raw + '\n--platform web\n'],
]) {
  test(`reject ${name}`, async t => {
    const dir = await fixture(t);
    await edit(dir, rel, change);
    await assert.rejects(validate(dir));
  });
}
test('reject unexpected default component', async t => {
  const dir = await fixture(t);
  await writeFile(path.join(dir, 'mcp.json'), '{}');
  await assert.rejects(validate(dir), /Unexpected default-discovered component/);
});
test('reject duplicate activation command', async t => {
  const dir = await fixture(t);
  await writeFile(path.join(dir, 'commands/praxis.md'), 'duplicate');
  await assert.rejects(validate(dir), /Unexpected or missing components/);
});
