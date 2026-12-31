'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const Module=require('node:module');
const {current_records: CURRENT_RECORDS}=require('../current-catalog-contract.json');
const ROOT=path.resolve(process.env.PRAXIS_TEST_STAGE || (()=>{throw new Error('PRAXIS_TEST_STAGE required')})());
const anchor=require(path.join(ROOT,'native/snapshot-anchor.json'));
const runtime=require(path.join(ROOT,'native/runtime.cjs'));
const manifest=require(path.join(ROOT,'package.json'));
let snapshot;
test.before(async()=>{snapshot=await runtime.loadVerified(ROOT)});
test('exact prior source identity, framework, 5 specialists and expected unique catalog records',()=>{
  const r=runtime.report(snapshot);
  assert.equal(r.sourceCommit,anchor.sourceCommit);
  assert.equal(r.verifiedFiles,anchor.sourceFileCount);assert.equal(r.framework,'8.12');assert.equal(r.specialists.length,5);assert.equal(r.catalogRecords,CURRENT_RECORDS);
  assert.match(r.canonicalDocx,/not independently hashed/);
});
test('manual query returns real records including provenance and restrictions',()=>{
  const r=runtime.search(snapshot,'financial dashboard');
  // The recovered trading dashboard description adds one genuine match.
  assert.equal(r.total,6);
  assert.ok(r.records.some(x=>x.catalog_id==='uupm:colors:6'));
  assert.ok(r.records.some(x=>x.catalog_id==='open-design:templates:trading-analysis-dashboard-template'));
  assert.equal(r.records.length,r.total);
  assert.equal(new Set(r.records.map(x=>x.catalog_id)).size,r.total);
  for(const x of r.records){assert.ok(x.source_url);assert.ok(x.source_ref);assert.ok(x.redistribution_status);assert.ok(Array.isArray(x.compatibility_restrictions));assert.deepEqual(x,snapshot.catalog.find(y=>y.catalog_id===x.catalog_id));}
  assert.match(r.scope,/not ranked/);
});
test('exact ID, case handling, misses and bounded filtering',()=>{
  assert.equal(runtime.search(snapshot,' UUPM:COLORS:6 ').records[0].catalog_id,'uupm:colors:6');
  assert.equal(runtime.search(snapshot,'qzxqpraxismissing123').total,0);
  const r=runtime.search(snapshot,'icon');assert.ok(r.total>50);assert.equal(r.records.length,50);
  assert.throws(()=>runtime.search(snapshot,''),/query/);
  assert.throws(()=>runtime.search(snapshot,'x'.repeat(201)),/query/);
});
async function mutated(t,mutator,pattern){
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'praxis-node-test-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  await fs.cp(path.join(ROOT,'skills'),path.join(dir,'skills'),{recursive:true});
  const refs=path.join(dir,'skills/praxis/references');
  await mutator(refs); await assert.rejects(runtime.loadVerified(dir),pattern);
}
test('reject a modified framework file',t=>mutated(t,r=>fs.appendFile(path.join(r,'release/framework/references/overview.md'),'altered'),/hash mismatch/));
test('reject a missing registered guide',t=>mutated(t,r=>fs.unlink(path.join(r,'release/skills/architecture/SKILL.md')),/inventory mismatch/));
test('reject unexpected source file',t=>mutated(t,r=>fs.writeFile(path.join(r,'release/unexpected.txt'),'altered'),/inventory mismatch/));
test('reject an altered identity file',t=>mutated(t,r=>fs.appendFile(path.join(r,'PACKAGE-IDENTITY.json'),' '),/identity digest mismatch/));
test('manifest retains explicit chatSkills and only command activation',async()=>{
  assert.deepEqual(manifest.contributes.chatSkills,[{path:'./skills/praxis/SKILL.md'}]);
  assert.deepEqual(manifest.activationEvents,manifest.contributes.commands.map(x=>'onCommand:'+x.command));
  assert.equal(manifest.contributes.commands.length,4);
  assert.equal(manifest.main,'./native/extension.cjs');
  assert.match(await fs.readFile(path.join(ROOT,'skills/praxis/SKILL.md'),'utf8'),/disable-model-invocation: true/);
  for(const key of ['dependencies','extensionDependencies','browser','extensionPack','enabledApiProposals'])assert.ok(!(key in manifest));
});
test('command registration and handlers via mocked VS Code surface; cancellation and visible evidence',async()=>{
  const registered=new Map(); const lines=[]; let pickMode='first'; let input='financial dashboard';
  const channel={clear(){lines.length=0},appendLine(s){lines.push(s)},show(){},dispose(){}};
  const fake={window:{createOutputChannel:()=>channel,showErrorMessage:async()=>undefined,showQuickPick:async arr=>pickMode==='cancel'?undefined:arr[0],showInputBox:async()=>input},commands:{registerCommand(id,fn){registered.set(id,fn);return {dispose(){}};}}};
  const original=Module._load;
  let adapter; try{Module._load=function(id,...args){return id==='vscode'?fake:original.call(this,id,...args)};adapter=require(path.join(ROOT,'native/extension.cjs'));}finally{Module._load=original;}
  const subscriptions=[]; adapter.activate({extensionPath:ROOT,extension:{id:'ForgeForward.praxis',packageJSON:manifest},subscriptions});
  assert.deepEqual([...registered.keys()].sort(),manifest.contributes.commands.map(x=>x.command).sort());
  assert.equal(subscriptions.length,5);
  assert.equal((await registered.get('praxis.doctor')()).verifiedFiles,anchor.sourceFileCount);assert.match(lines.join('\n'),/installation verification/);
  assert.equal((await registered.get('praxis.verifyInstallation')()).catalogRecords,CURRENT_RECORDS);
  const browse=await registered.get('praxis.browseSpecialists')('aipf-architecture');assert.equal(browse.specialist.id,'aipf-architecture');assert.ok(browse.guide.includes('Architecture'));assert.ok(lines.join('\n').includes(browse.guide));
  const search=await registered.get('praxis.searchDesignCatalog')();
  assert.deepEqual(search,runtime.search(snapshot,input));
  assert.equal(search.total,6);assert.match(lines.join('\n'),/source_url/);
  pickMode='cancel';assert.equal((await registered.get('praxis.browseSpecialists')()).cancelled,true);
  input=undefined;assert.equal((await registered.get('praxis.searchDesignCatalog')()).cancelled,true);
  const failure=await registered.get('praxis.browseSpecialists')('unknown');assert.equal(failure.ok,false);assert.match(lines.join('\n'),/Unknown specialist/);
});
