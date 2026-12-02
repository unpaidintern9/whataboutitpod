import type {Memory,Feedback} from '../../contracts/types.js';
/** Inspect actual links; never infer effectiveness or mark a memory approved. */
export function reviewMemory(m:Memory,events:readonly Feedback[],owner:string){
 if(m.owner!==owner)throw Error('Owner mismatch');const ids=m.source.startsWith('feedback:')?[...new Set(m.source.slice(9).split(',').filter(Boolean))]:[];
 const linked=events.filter(e=>e.owner===owner&&ids.includes(e.id));
 const relevant=events.filter(e=>e.owner===owner&&e.preference?.category===m.category&&e.preference.scope===m.scope&&e.preference.project===m.project);
 const matching=relevant.filter(e=>e.correction.trim().toLowerCase()===m.value.trim().toLowerCase());
 return {source:m.source,revision:m.revision,confidence:m.confidence,approved:m.approved,linked:linked.map(e=>({id:e.id,kind:e.kind,date:e.createdAt})),missing:ids.filter(id=>!linked.some(e=>e.id===id)).length,matchingCorrections:matching.filter(e=>['edited','preferred','instruction','preset'].includes(e.kind)).length,contraryCorrections:relevant.filter(e=>['edited','preferred','instruction','preset'].includes(e.kind)&&!matching.includes(e)).length,note:'Observed structured evidence only; not a causal effectiveness score.'};
}
