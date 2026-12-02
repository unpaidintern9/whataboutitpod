import {KnowledgeStore} from './store.js';
import type {RetrievalCase} from './benchmark.js';
/** Distinguish chunk diversity, source precision and source recall; no invented relevance labels. */
export function retrievalMetrics(store:KnowledgeStore,cases:readonly RetrievalCase[],limit=5){
 if(!cases.length||cases.length>100||!Number.isInteger(limit)||limit<1||limit>10||new Set(cases.map(c=>c.id)).size!==cases.length)throw Error('Invalid benchmark');
 const rows=cases.map(c=>{if(new Set(c.expected).size!==c.expected.length||c.expected.some(id=>c.denied?.includes(id)))throw Error('Conflicting relevance labels');const hits=store.search(c.query,c.project,limit);const ids=[...new Set(hits.map(h=>h.sourceId))],relevant=ids.filter(id=>c.expected.includes(id)).length;return {id:c.id,precision:ids.length?relevant/ids.length:Number(c.expected.length===0),recall:c.expected.length?relevant/c.expected.length:Number(ids.length===0),diversity:hits.length?ids.length/hits.length:0,grounded:hits.every(h=>store.verify(h,c.project)),isolated:ids.every(id=>!c.denied?.includes(id)),ids};});
 return {rows,meanPrecision:rows.reduce((s,r)=>s+r.precision,0)/rows.length,meanRecall:rows.reduce((s,r)=>s+r.recall,0)/rows.length,meanDiversity:rows.reduce((s,r)=>s+r.diversity,0)/rows.length};
}
