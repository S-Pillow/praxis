'use strict';
// Read-only local desktop runtime. No network, child processes or workspace writes.
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const anchor = require('./snapshot-anchor.json');
const sha = (data, algorithm = 'sha256') => crypto.createHash(algorithm).update(data).digest('hex');
const blobSha = data => sha(Buffer.concat([Buffer.from(`blob ${data.length}\0`), data]), 'sha1');
const parse = (bytes, label) => { try { return JSON.parse(bytes.toString('utf8')); } catch { throw new Error(`Invalid JSON: ${label}`); } };
function checkedPath(p) {
  if (typeof p !== 'string' || !p || p.includes('\\') || p.includes(':') || p.split('/').some(s => !s || s === '.' || s === '..')) throw new Error('Unsafe snapshot path');
  return p;
}
async function regular(file) {
  const stat = await fs.lstat(file);
  if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('Not a regular file: ' + file);
  return fs.readFile(file);
}
async function inventory(root, prefix = '') {
  const stat = await fs.lstat(root);
  if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('Not a regular directory: ' + root);
  const found = [];
  for (const entry of await fs.readdir(root, {withFileTypes: true})) {
    const rel = checkedPath(prefix + entry.name);
    if (entry.isDirectory() && !entry.isSymbolicLink()) found.push(...await inventory(path.join(root, entry.name), rel + '/'));
    else if (entry.isFile() && !entry.isSymbolicLink()) found.push(rel);
    else throw new Error('Unexpected non-regular snapshot entry: ' + rel);
  }
  return found;
}
async function loadVerified(extensionPath) {
  const refs = path.join(extensionPath, 'skills', 'praxis', 'references');
  const root = path.join(refs, 'release');
  const bytes = await regular(path.join(refs, 'PACKAGE-IDENTITY.json'));
  if (sha(bytes) !== anchor.identitySha256) throw new Error('Package identity digest mismatch');
  const identity = parse(bytes, 'PACKAGE-IDENTITY.json');
  const validState = (identity.package_state === 'candidate' && identity.source_release === null) ||
    (identity.package_state === 'tag-bound (publication not asserted)' && typeof identity.plugin_version === 'string' && /^\d+\.\d+\.\d+$/.test(identity.plugin_version) && identity.source_release === 'v' + identity.plugin_version);
  if (identity.source_commit !== anchor.sourceCommit || identity.source_git_tree_sha1 !== anchor.sourceTree || identity.source_file_count !== anchor.sourceFileCount || !validState) throw new Error('Unexpected snapshot identity');
  const expected = new Map();
  for (const row of identity.source_files) {
    const rel = checkedPath(row.path);
    if (expected.has(rel)) throw new Error('Duplicate inventory path: ' + rel);
    expected.set(rel, row);
  }
  const found = await inventory(root);
  if (found.length !== expected.size || expected.size !== identity.source_file_count || found.some(p => !expected.has(p))) throw new Error('Snapshot inventory mismatch (missing or unexpected file)');
  const files = new Map();
  for (const rel of found) {
    const data = await regular(path.join(root, ...rel.split('/')));
    const row = expected.get(rel);
    if (data.length !== row.bytes || sha(data) !== row.sha256 || blobSha(data) !== row.git_blob_sha1) throw new Error('Snapshot hash mismatch: ' + rel);
    files.set(rel, data);
  }
  const json = p => { if (!files.has(p)) throw new Error('Missing resource: ' + p); return parse(files.get(p), p); };
  const registry = json('skills/specialists.json').specialists;
  if (!Array.isArray(registry) || registry.length !== identity.specialists.length) throw new Error('Specialist registry count mismatch');
  for (const s of registry) {
    if (!identity.specialists.some(x => x.id === s.id && x.version === s.version && x.skill === s.skill) || !files.has(s.skill)) throw new Error('Specialist identity mismatch: ' + s.id);
  }
  for (const p of ['framework/references/overview.md','framework/references/operational-entry.md', 'framework/references/canonical.md', 'framework/references/manifest.json', 'scripts/framework_delivery.py', 'scripts/host_initialization.py','knowledge/capabilities/INDEX.md','knowledge/repository-quality/INDEX.md']) if (!files.has(p)) throw new Error('Missing resource: ' + p);
  if (sha(files.get('framework/projection-manifest.json')) !== identity.framework_projection_manifest_sha256_verified) throw new Error('Framework projection manifest mismatch');
  const catalog = [];
  for (const p of [...files.keys()].sort()) {
    if (!/^catalog\/entries\/[^/]+\.json$/.test(p) || p === 'catalog/entries/starter.json') continue;
    const rows = json(p);
    if (!Array.isArray(rows)) throw new Error('Invalid catalog entries: ' + p);
    catalog.push(...rows);
  }
  if (catalog.length !== identity.catalog_unique_records || new Set(catalog.map(r=>r.catalog_id)).size !== catalog.length || catalog.some(r=>typeof r.catalog_id !== 'string')) throw new Error('Catalog inventory mismatch');
  return {identity, files, registry, catalog};
}
function report(snapshot) {
  const {identity:i, files, registry, catalog} = snapshot;
  return {ok:true, sourceState:i.package_state, sourceCommit:i.source_commit, sourceTree:i.source_git_tree_sha1, verifiedFiles:files.size, framework:i.framework_version, projectionManifestSha256:i.framework_projection_manifest_sha256_verified, specialists:registry.map(s=>({id:s.id,version:s.version,guide:s.skill})), catalogRecords:catalog.length, canonicalDocx:'Recorded identity only; not independently hashed here', scope:'Installed release snapshot consistency, not publisher signature or AI inference. No network required.'};
}
function search(snapshot, query, limit = 50) {
  if (typeof query !== 'string' || !query.trim() || query.length > 200) throw new Error('Enter a query of 1–200 characters');
  const q=query.trim().toLowerCase();
  const exact=snapshot.catalog.find(r=>r.catalog_id.toLowerCase()===q);
  const terms=q.split(/\s+/u);
  const matches=exact?[exact]:snapshot.catalog.filter(r=>{
    const hay=[r.original_name,r.normalized_name,r.entry_type,r.description,...(Array.isArray(r.keywords)?r.keywords:[])].join(' ').toLowerCase();
    return terms.every(t=>hay.includes(t));
  });
  matches.sort((a,b)=>a.catalog_id.localeCompare(b.catalog_id,'en'));
  return {ok:true, query:query.trim(), total:matches.length, records:matches.slice(0,limit), scope:'Manual keyword/ID filter, not ranked recommendations or asset reuse approval.'};
}
module.exports={loadVerified, report, search};
