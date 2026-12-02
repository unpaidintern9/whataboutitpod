import type {ProductionDecision,ProjectContext,ProductionProfile} from '../../contracts/project.js';
import type {Feedback,Skill,Result} from '../../contracts/types.js';
import {validateProfile} from '../project/records.js';
import {productionDirector,continuityManager,contextManager} from '../project/context.js';
import {KnowledgeStore} from '../rag/store.js';
import {behaviorReport} from './behavior.js';
import {proposeSkill} from '../skills/revisions.js';
import {normalizePreference} from '../learning/preferences.js';

/** Evaluate plan metadata and evidence, never claim to measure rendered media. */
export function evaluateProductionProfile(expected:ProductionProfile,actual:ProductionProfile){
 const a=validateProfile(actual),e=validateProfile(expected);
 return (['camera','audio','captions','social','workflow'] as const).map(field=>({field,pass:JSON.stringify(a[field])===JSON.stringify(e[field])}));
}
export function evaluateGroundedClip(store:KnowledgeStore,project:string,clip:{start:number;end:number;quote:import('../../contracts/rag.js').Citation},duration:number){
 const {start,end,quote}=clip;
 return {bounds:Number.isFinite(start)&&Number.isFinite(end)&&Number.isFinite(duration)&&start>=0&&end>start&&end<=duration,grounded:store.verify(quote,project),containsQuote:typeof quote.startSeconds==='number'&&typeof quote.endSeconds==='number'&&start<=quote.startSeconds&&end>=quote.endSeconds};
}
export function candidateReport(context:ProjectContext){
 const director=productionDirector(context),continuity=continuityManager(context),manager=contextManager(context);
 return {scope:'synthetic-plan-only',director:{planOnly:director.mode==='plan-only',profile:JSON.stringify(director.profile)===JSON.stringify(context.decision?.profile),uniqueSteps:new Set(director.steps).size===director.steps.length},continuity:{requiresApproval:continuity.requiresApproval===!context.decision,previousRevision:continuity.previousRevision===context.previous?.decision.revision},context:{sourceCount:manager.sources.length===context.evidence.length,untrusted:manager.trust==='untrusted-evidence'}};
}
/** The candidate reports only observed approved decisions; no inferred automatic preference. */
export function creativeStyle(project:string,history:readonly {project:string;decision:ProductionDecision}[]){
 const approved=history.filter(x=>x.project===project&&x.decision.state==='approved'&&x.decision.approvedAt).map(x=>x.decision);
 const unique=[...new Map(approved.map(x=>[x.revision,x])).values()];
 const keys=['camera','audio','captions','social'] as const;
 return {candidate:'creative-style-analyst',scope:'synthetic',observations:keys.flatMap(key=>{const groups=new Map<string,number[]>();for(const d of unique){const p=validateProfile(d.profile),v=JSON.stringify(p[key]);groups.set(v,[...(groups.get(v)??[]),d.revision]);}return [...groups].filter(([,revisions])=>revisions.length>=2).map(([value,revisions])=>({key,value:JSON.parse(value),revisions,conflicting:groups.size>1,approvalRequired:true}));})};
}
export interface DecisionOutcome {owner:string;project:string;revision:number;feedbackId:string;artifact:{jobId:string;revision:number};preference:string;applied:boolean;outcome:'accepted'|'rejected'|'edited'}
export function linkOutcome(owner:string,project:string,decision:ProductionDecision,feedback:Feedback,artifact:{jobId:string;revision:number},preference:string,result:Result):DecisionOutcome{
 if(!owner||!project||feedback.owner!==owner||feedback.preference?.scope!=='project'||feedback.preference.project!==project||decision.state!=='approved'||!decision.approvedAt||!decision.artifact||decision.artifact.jobId!==artifact.jobId||decision.artifact.revision!==artifact.revision||!['accepted','rejected','edited'].includes(feedback.kind)||!preference.trim()||result.mode!=='demonstration'||result.status!=='complete'||feedback.original!==result.text)throw Error('Unlinked or unapproved outcome');
 return {owner,project,revision:decision.revision,feedbackId:feedback.id,artifact:{...artifact},preference,applied:result.appliedPreferences.includes(preference),outcome:feedback.kind as DecisionOutcome['outcome']};
}
export function preferenceOutcomes(rows:readonly DecisionOutcome[],owner:string,project:string,preference:string){
 const scoped=rows.filter(x=>x.owner===owner&&x.project===project&&x.preference===preference);if(new Set(scoped.map(x=>x.feedbackId)).size!==scoped.length)throw Error('Duplicate outcome evidence');
 const applied=scoped.filter(x=>x.applied),accepted=applied.filter(x=>x.outcome==='accepted').length;return {observations:scoped.length,applied:applied.length,accepted,rejected:applied.filter(x=>x.outcome==='rejected').length,edited:applied.filter(x=>x.outcome==='edited').length,acceptanceRate:applied.length?accepted/applied.length:null,scope:'observational-synthetic-not-causal'};
}
/** Structured feedback becomes a review case, not executable instructions. */
export function feedbackCases(events:readonly Feedback[],owner:string,project?:string){
 const groups=new Map<string,{values:Set<string>;ids:Set<string>;originals:Set<string>}>();for(const e of events){if(e.owner!==owner||!e.preference||!['edited','preferred'].includes(e.kind)||e.preference.project!==project)continue;try{const p=normalizePreference({...e.preference,category:e.preference.category as Parameters<typeof normalizePreference>[0]['category'],value:e.correction});const key=JSON.stringify([p.scope,p.project,p.category]);const g=groups.get(key)??{values:new Set<string>(),ids:new Set<string>(),originals:new Set<string>()};g.values.add(p.value.toLowerCase());g.ids.add(e.id);if(e.original.trim())g.originals.add(e.original.trim());groups.set(key,g);}catch{/* invalid corrections are not evaluation instructions */}}
 return [...groups].map(([key,g])=>({key,values:[...g.values],evidence:[...g.ids],conflict:g.values.size>1,ready:g.values.size===1&&g.originals.size>=2&&g.ids.size>=2,approvalRequired:true}));
}
export function compareBehavior(base:Skill,candidate:Skill,author:string,feedback:Feedback[],owner:string){
 const evidence=feedback.filter(e=>e.owner===owner).map(e=>e.id);const proposal=proposeSkill(base,candidate,author,evidence);const before=behaviorReport(base,feedback,owner),after=behaviorReport(candidate,feedback,owner);const regressions=before.cases.filter(c=>c.pass&&!after.cases.some(a=>a.id===c.id&&a.pass)).map(c=>c.id);return {proposal,before,after,regressions,eligible:regressions.length===0&&after.cases.every(c=>c.pass),approvalRequired:true};
}
