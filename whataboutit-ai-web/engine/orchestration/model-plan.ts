import type {ProjectContext} from '../../contracts/project.js';
import type {Capability,Skill} from '../../contracts/types.js';
import type {AttachmentDescriptor,AssistantPlan,PlanStep} from '../../contracts/assistant.js';
import {registry} from '../skills/registry.js';
import {instructions} from '../skills/generated-manifests.js';
import type {KnowledgeStore} from '../rag/store.js';
import {assemble} from '../rag/context.js';
import {attachments} from './assistant.js';
import {authorize} from '../guardrails/policy.js';
import {relevantMemory} from '../memory/relevance.js';
import type {MemoryStore} from '../memory/store.js';

export interface PlanningInput {request:string;project?:string;attachments:readonly AttachmentDescriptor[];}
export interface PlanningMessage {request:string;project?:string;attachments:readonly AttachmentDescriptor[];projectContext?:ProjectContext;skills:readonly (Pick<Skill,'id'|'version'|'purpose'|'capabilities'|'enabled'|'approvalRequired'>&{instructions:string})[];evidence?:ReturnType<typeof assemble>;}
/** This is an internal contract, not an asserted Qwen/OpenAPI wire schema. */
export interface ModelPlanner {propose(input:PlanningMessage,signal:AbortSignal):Promise<unknown>}
interface ProposedStep {skill:string;dependsOn:string[]}
const exact=(value:unknown,keys:readonly string[]):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(value,k));
export function validateProposal(value:unknown):ProposedStep[]{
 if(!exact(value,['steps'])||!Array.isArray(value.steps)||value.steps.length<1||value.steps.length>15)throw Error('Invalid model plan envelope');
 const seen=new Set<string>();const out:ProposedStep[]=[];
 for(const item of value.steps){
  if(!exact(item,['skill','dependsOn'])||typeof item.skill!=='string'||!registry.some(s=>s.id===item.skill)||seen.has(item.skill)||!Array.isArray(item.dependsOn)||item.dependsOn.some(d=>typeof d!=='string'||!seen.has(d))||new Set(item.dependsOn).size!==item.dependsOn.length)throw Error('Unknown, duplicate or unordered model step');
  seen.add(item.skill);out.push({skill:item.skill,dependsOn:[...item.dependsOn]});
 }
 return out;
}
/** Model output never supplies permissions, capability availability, owner, project or execution status. */
export async function planWithModel(model:ModelPlanner,input:PlanningInput,memory:MemoryStore,available:readonly Capability[],signal:AbortSignal,knowledge?:KnowledgeStore,context?:ProjectContext):Promise<AssistantPlan>{
 if(typeof input.request!=='string'||!input.request.trim()||input.request.length>4000)throw Error('Invalid request');
 if(context&&context.project.id!==input.project)throw Error('Project context mismatch');signal.throwIfAborted();const files=attachments(input.attachments);
 const message:PlanningMessage={request:input.request,project:input.project,attachments:files,projectContext:context,skills:registry.map(({id,version,purpose,capabilities,enabled,approvalRequired})=>({id,version,purpose,capabilities:[...capabilities],enabled,approvalRequired,instructions:instructions[id]})),evidence:knowledge?assemble(knowledge,input.request.slice(0,2000),'planning',[],input.project):undefined};
 const proposal=validateProposal(await model.propose(structuredClone(message),signal));signal.throwIfAborted();
 const steps:PlanStep[]=proposal.map(p=>{const skill=registry.find(s=>s.id===p.skill)!;const missing=skill.capabilities.filter(c=>!available.includes(c));const ready=authorize(skill,[...available],['demo:execute']);return {skill:skill.id,version:skill.version,dependsOn:p.dependsOn,status:ready?'ready':'unavailable',missing,reason:ready?'Synthetic planning available':missing.length?'Backend capability not connected':'Skill disabled or approval required',preferences:relevantMemory(memory,skill,input.project).map(m=>({category:m.category,value:m.value}))};});
 const requiresMedia=steps.some(s=>registry.find(x=>x.id===s.skill)!.capabilities.some(c=>['vision','transcription','audio-enhancement','episode-processing','clip-generation'].includes(c)));
 return {mode:'demonstration',projectContext:context,request:input.request,project:input.project,attachments:files,steps,requiresMedia,warnings:['Model proposal validated for planning only. No tool executed.']};
}
