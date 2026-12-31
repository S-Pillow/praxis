'use strict';
// Runs in a real isolated VS Code extension development host, not in the published extension.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vscode=require('vscode');
// Same contract as the staged runtime test, so the catalog can grow without this file going stale.
const {current_records: CURRENT_RECORDS}=require('../current-catalog-contract.json');
async function run(){
  const dest=process.env.PRAXIS_NATIVE_REPORT;
  if(!dest) throw new Error('PRAXIS_NATIVE_REPORT was not supplied');
  const result={vscodeVersion:vscode.version,platform:process.platform,architecture:process.arch,artifactSha256:process.env.PRAXIS_VSIX_SHA256,adapterStageSha256:process.env.PRAXIS_STAGE_SHA256,tests:[],status:'FAIL'};
  async function check(name,fn){try{const evidence=await fn(); result.tests.push({name,status:'PASS',evidence});}catch(err){result.tests.push({name,status:'FAIL',error:String(err.stack||err)});throw err;}}
  try{
    let ext;
    await check('Real extension host identity and installed payload location',()=>{
      ext=vscode.extensions.getExtension('ForgeForward.praxis')||vscode.extensions.getExtension('forgeforward.praxis');assert.ok(ext,'Extension missing');
      assert.equal(ext.packageJSON.version,process.env.PRAXIS_EXPECTED_VERSION);assert.equal(ext.packageJSON.publisher.toLowerCase(),'forgeforward');
      const actual=fs.realpathSync(ext.extensionPath),expected=fs.realpathSync(process.env.PRAXIS_NATIVE_EXTENSION);
      assert.equal(process.platform==='win32'?actual.toLowerCase():actual,process.platform==='win32'?expected.toLowerCase():expected);
      assert.deepEqual(ext.packageJSON.contributes.chatSkills,[{path:'./skills/praxis/SKILL.md'}]);
      return {id:ext.id,version:ext.packageJSON.version,extensionPath:actual};
    });
    await check('Explicit command activation and Doctor',async()=>{
      const r=await vscode.commands.executeCommand('praxis.doctor');assert.ok(r&&r.ok,JSON.stringify(r));assert.equal(r.verifiedFiles,Number(process.env.PRAXIS_EXPECTED_FILE_COUNT));assert.equal(r.framework,'8.12');assert.equal(r.catalogRecords,CURRENT_RECORDS);assert.equal(r.sourceCommit,process.env.PRAXIS_EXPECTED_SOURCE_COMMIT);assert.ok(ext.isActive);return r;
    });
    await check('Verify Installation and command registration',async()=>{
      const ids=await vscode.commands.getCommands(true);for(const c of ext.packageJSON.contributes.commands)assert.ok(ids.includes(c.command),c.command);
      const r=await vscode.commands.executeCommand('praxis.verifyInstallation');assert.ok(r.ok);assert.equal(r.verifiedFiles,Number(process.env.PRAXIS_EXPECTED_FILE_COUNT));return r;
    });
    await check('Browse all five real specialist guides',async()=>{
      const expected={'aipf-ui-ux':'0.3','aipf-architecture':'0.1','aipf-security-privacy':'0.1','aipf-qa-engineering-quality':'0.1','aipf-devops-reliability':'0.1'};const results=[];
      for(const [id,v] of Object.entries(expected)){const r=await vscode.commands.executeCommand('praxis.browseSpecialists',id);assert.ok(r.ok);assert.equal(r.specialist.id,id);assert.equal(r.specialist.version,v);assert.ok(r.guide.length>100);results.push({id,version:v,guideCharacters:r.guide.length});}return results;
    });
    await check('Financial dashboard catalog search with provenance',async()=>{
      const r=await vscode.commands.executeCommand('praxis.searchDesignCatalog','financial dashboard');assert.ok(r.ok);assert.equal(r.total,6);assert.ok(r.records.some(x=>x.catalog_id==='uupm:colors:6'));assert.ok(r.records.every(x=>x.source_url&&x.source_ref&&x.redistribution_status));return r.records.map(x=>({id:x.catalog_id,source:x.source_url,redistribution:x.redistribution_status}));
    });
    await check('Exact ID and empty-result control',async()=>{
      const r=await vscode.commands.executeCommand('praxis.searchDesignCatalog','uupm:colors:6');assert.ok(r.ok);assert.equal(r.total,1);assert.equal(r.records[0].catalog_id,'uupm:colors:6');const miss=await vscode.commands.executeCommand('praxis.searchDesignCatalog','qzxqpraxismissing123');assert.ok(miss.ok);assert.equal(miss.total,0);return {exact:r.records[0].catalog_id,missing:miss.total};
    });
    result.status='PASS';
  }finally{fs.writeFileSync(dest,JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log('PRAXIS_NATIVE_RESULT',result.status,dest);}
}
module.exports={run};
