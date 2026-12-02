import type {AssistantPlan,PlanningJob} from '../../contracts/assistant.js';
/** Local, in-memory planning state. No media job or network operation is simulated as complete. */
export class PlanningJobs {private rows=new Map<string,PlanningJob>();constructor(private id:()=>string){}
 list(conversation:string){return [...this.rows.values()].filter(j=>j.conversation===conversation).map(j=>structuredClone(j));}
 private get(conversation:string,id:string){const j=this.rows.get(id);if(!j||j.conversation!==conversation)throw Error('Unknown planning job');return j;}
 create(conversation:string,plan:AssistantPlan){if(!conversation||plan.mode!=='demonstration'||!plan.steps.length)throw Error('Invalid planning request');if(this.rows.size>=100)throw Error('Demo job limit reached');const j:PlanningJob={id:this.id(),conversation,state:'queued',revision:1,plan:structuredClone(plan)};this.rows.set(j.id,j);return structuredClone(j);}
 advance(conversation:string,id:string){const j=this.get(conversation,id);if(j.state==='queued')j.state='planning';else if(j.state==='planning'){j.state='review';j.artifact={kind:'production-plan',mode:'plan-only',revision:j.revision,plan:structuredClone(j.plan)};}else throw Error('Cannot advance job');return structuredClone(j);}
 cancel(conversation:string,id:string){const j=this.get(conversation,id);if(!['queued','planning','review'].includes(j.state))throw Error('Cannot cancel terminal job');j.state='cancelled';delete j.artifact;return structuredClone(j);}
 approve(conversation:string,id:string,revision:number){const j=this.get(conversation,id);if(j.state!=='review'||j.revision!==revision||!j.artifact)throw Error('Review current revision first');j.state='approved';return structuredClone(j);}
 revise(conversation:string,id:string,revision:number,note:string,plan:AssistantPlan){const j=this.get(conversation,id);if(!['review','approved'].includes(j.state)||j.revision!==revision||!note.trim()||note.length>1000||plan.project!==j.plan.project)throw Error('Invalid revision');j.revision++;j.state='queued';j.plan=structuredClone(plan);j.revisionNote=note;delete j.artifact;return structuredClone(j);}
 clear(conversation?:string){for(const [id,j] of this.rows)if(conversation===undefined||j.conversation===conversation)this.rows.delete(id);}
}
