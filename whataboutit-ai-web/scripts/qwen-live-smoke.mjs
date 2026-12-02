// Server-only, synthetic CI smoke; no uploads, tools, job submission or user data.
import {ManagedQwen} from '../dist/server/api/qwen.js';
import {planWithModel} from '../dist/engine/orchestration/model-plan.js';
import {providerContext} from '../dist/engine/orchestration/provider-context.js';
import {KnowledgeStore} from '../dist/engine/rag/store.js';
import {MemoryStore} from '../dist/engine/memory/store.js';
const signal=()=>AbortSignal.timeout(65000);
const checks=[];
try{
 const qwen=new ManagedQwen({accountId:process.env.CLOUDFLARE_ACCOUNT_ID??'',token:process.env.CLOUDFLARE_API_TOKEN??''});
 const memory=new MemoryStore('ci-fixture');
 const knowledge=new KnowledgeStore({owner:'ci-fixture',realm:'application'});
 knowledge.upsert({id:'fixture-a',owner:'ci-fixture',realm:'application',collection:'production',project:'fixture',title:'Synthetic source',text:'Keep the camera stationary.'});
 try{
  const plan=await planWithModel(qwen,{request:'Use the content-writer skill to draft a short title. Select only content-writer.',project:'fixture',attachments:[]},memory,['synthetic-content'],signal(),knowledge);
  checks.push(['Qwen validated model plan',plan.steps.length===1&&plan.steps[0].skill==='content-writer'&&plan.mode==='demonstration']);
 }catch{checks.push(['Qwen validated model plan',false]);}
 try{
  const evidence=knowledge.search('camera','fixture');
  const context=providerContext({request:'Using the synthetic source, what camera behavior is preferred? Include the exact source citation ID.',project:'fixture',skills:['camera-director'],evidence},memory,knowledge);
  const answer=await qwen.grounded(context,knowledge,signal());
  checks.push(['Qwen grounded answer',answer.execution==='none'&&answer.citations.some(c=>c.sourceId==='fixture-a')&&/stationary/i.test(answer.text)]);
 }catch{checks.push(['Qwen grounded answer',false]);}
}catch{checks.push(['Server configuration',false]);}
for(const [name,ok] of checks)console.log(`${name}: ${ok?'PASS':'FAIL'}`);
if(checks.length!==2||checks.some(([,ok])=>!ok))process.exitCode=1;
