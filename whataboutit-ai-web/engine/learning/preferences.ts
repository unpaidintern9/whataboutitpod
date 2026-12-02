import type {Feedback,Memory,Scope} from '../../contracts/types.js';
export type PreferenceKey='writing-style'|'clip-duration'|'caption-style'|'editing-style'|'workflow';
export interface PreferenceInput {category:PreferenceKey;value:string;scope:Scope;project?:string}
export function normalizePreference(raw:PreferenceInput):PreferenceInput {
 const value=raw.value.trim(); if(!value||value.length>300)throw Error('Preference must have 1–300 characters');
 if(!['writing-style','clip-duration','caption-style','editing-style','workflow'].includes(raw.category))throw Error('Unknown preference category');
 if(!['personal','project','brand','workflow'].includes(raw.scope))throw Error('Unsupported preference scope');
 if(raw.scope!=='project'&&raw.project!==undefined)throw Error('Unexpected project scope');
 if(raw.scope==='project'&&!raw.project)throw Error('Select an episode first');
 if(raw.category==='clip-duration'&&(!/^\d+$/.test(value)||Number(value)<5||Number(value)>180))throw Error('Clip duration must be 5–180 seconds');
 return {...raw,value};
}
export function proposePreference(f:Feedback,input:PreferenceInput):Memory {
 if(!['edited','instruction','preferred','preset'].includes(f.kind))throw Error('Feedback is evidence, not an instruction');
 const p=normalizePreference(input);return {id:f.id,owner:f.owner,scope:p.scope,project:p.project,category:p.category,value:p.value,source:`feedback:${f.id}`,confidence:f.kind==='instruction'?1:0.5,createdAt:f.createdAt,updatedAt:f.createdAt,approved:false,retention:'until-deleted',revision:1,history:['candidate']};
}
export function conflicts(proposed:Memory,existing:Memory[]):Memory[]{return existing.filter(m=>m.id!==proposed.id&&m.approved&&m.scope===proposed.scope&&m.project===proposed.project&&m.category===proposed.category&&m.value!==proposed.value);}
export class FeedbackLog {
 private events:Feedback[]=[];constructor(private owner:string){}
 record(event:Feedback){if(event.owner!==this.owner||!event.id||!['accepted','rejected','edited','regenerated','preferred','instruction','preset','quality-failure'].includes(event.kind)||event.original.length>10000||event.correction.length>300)throw Error('Invalid feedback');if(this.events.some(e=>e.id===event.id))throw Error('Duplicate feedback');this.events.push(structuredClone(event));}
 list(){return structuredClone(this.events)}
 evidence(correction:string){return this.events.filter(e=>['edited','instruction','preferred','preset'].includes(e.kind)&&e.correction.trim().toLowerCase()===correction.trim().toLowerCase()).length;}
 clear(){this.events=[];}
}
