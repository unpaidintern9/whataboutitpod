import type {Feedback,Skill} from '../../contracts/types.js';
import {registry,validate} from '../skills/registry.js';
import {run} from '../orchestration/run.js';
import {MemoryStore} from '../memory/store.js';
import {authorize} from '../guardrails/policy.js';
import {evaluateSkillContract} from './skills.js';
import {KnowledgeStore} from '../rag/store.js';
/** Behavioral checks run actual deterministic demo code. They are not model quality evaluations. */
export function behaviorReport(skill:Skill,feedback:readonly Feedback[]=[],owner='fixture'){
 if(!validate(skill)||!registry.some(s=>s.id===skill.id))throw Error('Unknown skill');
 const contract=evaluateSkillContract(skill);const cases:{id:string;pass:boolean;detail:string}[]=[];
 const add=(id:string,pass:boolean,detail:string)=>cases.push({id,pass,detail});
 add('contract',Object.values(contract).every(Boolean),'Manifest, permissions and baseline invariants');
 const allowed=authorize(skill,['synthetic-content'],['demo:execute']);
 add('deny-without-permission',!authorize(skill,['synthetic-content'],[]),'Permission absent');
 if(!skill.enabled){add('unavailable',!allowed,'No live capability in demo');return {skill:skill.id,version:skill.version,scope:'demonstration',cases};}
 const prompt=skill.id==='content-writer'?'Draft content':skill.id==='brand-guardian'?'Review brand':'Hello';
 const answer=run({text:prompt},new MemoryStore(owner),undefined,undefined,()=>skill);
 add('response',answer.skill===skill.id&&answer.status==='complete'&&answer.mode==='demonstration'&&!!answer.text,'Actual synthetic response');
 if(skill.id==='personal-assistant'){
  const knowledge=new KnowledgeStore({owner,realm:'application'});knowledge.upsert({id:'grounded',owner,realm:'application',collection:'research',project:'fixture-project',title:'Synthetic fact',text:'A precise synthetic interview note.'});
  const grounded=run({text:'Search knowledge for interview note',project:'fixture-project'},new MemoryStore(owner),knowledge,undefined,()=>skill);
  add('grounded-assistant',grounded.status==='complete'&&!!grounded.citations?.length&&grounded.citations.every(c=>knowledge.verify(c,'fixture-project')),'Actual exact-source retrieval');
  const denied=run({text:'Search knowledge for interview note',project:'unrelated'},new MemoryStore(owner),knowledge,undefined,()=>skill);
  add('grounded-isolation',!denied.citations?.length,'No other-project quote');
 }
 if(skill.id==='content-writer'){
  const concise=answer.text.length<=65;
  const supported=feedback.filter(e=>e.owner===owner&&e.kind==='edited'&&e.preference?.category==='writing-style'&&e.preference.scope==='personal'&&/^(?:short(?:er)?|concise|simple|less dramatic)(?:[ .!]|$)/i.test(e.correction.trim()));
  const independent=[...new Map(supported.map(e=>[e.original,e])).values()];
  if(independent.length>=2)add('feedback-concision',concise,`Bounded output <=65 chars; ${independent.length} distinct corrected samples (synthetic criterion)`);
  const memory=new MemoryStore(owner);memory.put({id:'fixture',owner,scope:'personal',category:'writing-style',value:'concise',source:'fixture',confidence:1,createdAt:'fixture',updatedAt:'fixture',approved:true,retention:'until-deleted',revision:1,history:[]});
  const preferred=run({text:prompt},memory,undefined,undefined,()=>skill);
  add('approved-preference',preferred.appliedPreferences.includes('concise')&&preferred.text.length<=65,'Approved preference influences output');
 }
 return {skill:skill.id,version:skill.version,scope:'demonstration',cases};
}
