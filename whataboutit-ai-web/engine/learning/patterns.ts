import type {Feedback,Memory} from '../../contracts/types.js';
import {normalizePreference,conflicts,type PreferenceInput} from './preferences.js';
/** Only structured, repeated corrections qualify; never infer instructions from retrieved text. */
export function discoverPatterns(events:Feedback[],owner:string,input:PreferenceInput,existing:Memory[]):Memory|undefined{
 const p=normalizePreference(input), key=p.value.toLowerCase();
 const relevant=events.filter(e=>e.owner===owner&&e.preference?.category===p.category&&e.preference.scope===p.scope&&e.preference.project===p.project&&['edited','preferred'].includes(e.kind));
 const matched=relevant.filter(e=>e.correction.trim().toLowerCase()===key);
 const distinct=[...new Map(matched.map(e=>[e.original.trim(),e])).values()].filter(e=>e.original.trim());
 if(distinct.length<2||relevant.some(e=>e.correction.trim().toLowerCase()!==key))return;
 const ids=distinct.map(e=>e.id).sort();const id='pattern:'+ids.join(':');if(existing.some(m=>m.id===id||m.approved&&m.category===p.category&&m.scope===p.scope&&m.project===p.project&&m.value===p.value))return;
 const now=distinct[distinct.length-1].createdAt;const m:Memory={...p,id,owner,source:'feedback:'+ids.join(','),confidence:.75,createdAt:now,updatedAt:now,approved:false,retention:'until-deleted',revision:1,history:['candidate from repeated structured feedback']};
 if(conflicts(m,existing).length)return;return m;
}
/** Discover only repeated, noncontradictory structured corrections; approval remains explicit. */
export function discoverAllPatterns(events:Feedback[],owner:string,existing:Memory[]):Memory[]{const candidates:Memory[]=[];for(const e of events.filter(e=>e.owner===owner&&e.preference&&['edited','preferred'].includes(e.kind))){try{const p=discoverPatterns(events,owner,{category:e.preference!.category as PreferenceInput['category'],scope:e.preference!.scope,project:e.preference!.project,value:e.correction},[...existing,...candidates]);if(p)candidates.push(p);}catch{/* malformed candidate is not a preference */}}return candidates;}
