import type {Collection} from '../../contracts/rag.js';
import {KnowledgeStore} from './store.js';
export interface RetrievalCase{id:string;query:string;project?:string;expected:string[];denied?:string[]}
/** Source-level ranking avoids giving duplicate chunks extra credit. */
export function retrievalBenchmark(store:KnowledgeStore,cases:readonly RetrievalCase[],boost:Partial<Record<Collection,number>>={}){
 if(!cases.length||cases.length>100||new Set(cases.map(c=>c.id)).size!==cases.length)throw Error('Invalid retrieval cases');
 const rows=cases.map(c=>{if(!c.id||new Set(c.expected).size!==c.expected.length||c.expected.some(x=>c.denied?.includes(x)))throw Error('Invalid expected source');const hits=store.search(c.query,c.project,10,boost);const ids=[...new Set(hits.map(h=>h.sourceId))];const relevant=ids.filter(x=>c.expected.includes(x));const first=ids.findIndex(x=>c.expected.includes(x));const grounded=hits.every(h=>store.verify(h,c.project));const isolated=ids.every(x=>!c.denied?.includes(x));return {id:c.id,ids,reciprocalRank:first<0?0:1/(first+1),recall:c.expected.length?relevant.length/c.expected.length:Number(ids.length===0),grounded,isolated,pass:grounded&&isolated&&(c.expected.length?relevant.length===c.expected.length:ids.length===0)};});
 return {rows,meanReciprocalRank:rows.reduce((sum,r)=>sum+r.reciprocalRank,0)/rows.length,passed:rows.filter(r=>r.pass).length,total:rows.length};
}
