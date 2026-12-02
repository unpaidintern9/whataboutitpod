import type {EmbeddingAdapter,IndexAdapter,IndexRecord} from '../../contracts/rag.js';
export const tokens=(text:string)=>text.toLowerCase().match(/[\p{L}\p{N}]+/gu)??[];
export class LexicalEmbedding implements EmbeddingAdapter {
 readonly model='demo-feature-hash-v1';embed(text:string){const v=Array<number>(128).fill(0);for(const w of tokens(text)){let h=2166136261;for(const c of w)h=Math.imul(h^c.charCodeAt(0),16777619);v[(h>>>0)%128]++;}const norm=Math.hypot(...v)||1;return v.map(x=>x/norm);}
}
export class MemoryIndex implements IndexAdapter {private records=new Map<string,IndexRecord[]>();replace(id:string,records:IndexRecord[]){this.records.set(id,structuredClone(records));}remove(id:string){this.records.delete(id);}get(id:string){return structuredClone(this.records.get(id)??[]);}}
export function cosine(a:number[],b:number[]){if(a.length!==b.length||!a.length||[...a,...b].some(x=>!Number.isFinite(x)))throw Error('Invalid embedding');const den=Math.hypot(...a)*Math.hypot(...b);return den?a.reduce((sum,v,i)=>sum+v*b[i],0)/den:0;}
