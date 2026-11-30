'use strict';
const vscode = require('vscode');
const core = require('./runtime.cjs');
const commands = ['doctor','verifyInstallation','browseSpecialists','searchDesignCatalog'];
function activate(context) {
  const output = vscode.window.createOutputChannel('Praxis');
  context.subscriptions.push(output);
  const write = (label,value) => { output.clear(); output.appendLine(label); output.appendLine(typeof value==='string'?value:JSON.stringify(value,null,2)); output.show(true); };
  const wrap = handler => async (...args) => {
    try { return await handler(...args); }
    catch (err) { const error=String(err.message||err); write('Praxis verification failed',error); void vscode.window.showErrorMessage('Praxis: '+error); return {ok:false,error}; }
  };
  const verify=async()=>{
    const s=await core.loadVerified(context.extensionPath);
    const result={...core.report(s),extensionId:context.extension.id,extensionVersion:context.extension.packageJSON.version};
    write('Praxis installation verification',result); return result;
  };
  const handlers={
    doctor:verify, verifyInstallation:verify,
    browseSpecialists:async(id)=>{
      const s=await core.loadVerified(context.extensionPath);
      const options=s.registry.map(r=>({label:r.domain,description:r.id+' · v'+r.version,detail:r.purpose,id:r.id}));
      const chosen=typeof id==='string'?options.find(r=>r.id===id):await vscode.window.showQuickPick(options,{title:'Praxis — browse specialist guides',placeHolder:'Select a specialist (read-only)'});
      if(!chosen) { if(typeof id==='string') throw new Error('Unknown specialist ID'); return {ok:true,cancelled:true}; }
      const spec=s.registry.find(r=>r.id===chosen.id);
      const guide=s.files.get(spec.skill).toString('utf8');
      write(spec.domain+' · v'+spec.version+'\n'+spec.skill,guide);
      return {ok:true,specialist:spec,guide};
    },
    searchDesignCatalog:async(query)=>{
      const interactive=typeof query!=='string';
      if(interactive) query=await vscode.window.showInputBox({title:'Praxis — manual catalog search',prompt:'Keywords or exact catalog ID. Not a ranked recommendation.',validateInput:v=>!v.trim()||v.length>200?'Enter 1–200 characters':undefined});
      if(query===undefined) return {ok:true,cancelled:true};
      const s=await core.loadVerified(context.extensionPath);
      const result=core.search(s,query);
      if(interactive && result.records.length) {
        const chosen=await vscode.window.showQuickPick(result.records.map(r=>({label:r.normalized_name||r.original_name||r.catalog_id,description:r.entry_type,detail:r.catalog_id,record:r})),{title:`Praxis — ${result.total} matches (showing ${result.records.length})`,placeHolder:'Select to read full record and provenance'});
        if(chosen) write(result.scope,chosen.record);
      } else write(result.scope,result);
      return result;
    }
  };
  for(const id of commands) context.subscriptions.push(vscode.commands.registerCommand('praxis.'+id,wrap(handlers[id])));
}
module.exports={activate};
