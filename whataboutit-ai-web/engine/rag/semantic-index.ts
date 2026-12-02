import type {Citation,Source} from '../../contracts/rag.js';import {SemanticEmbeddingPort} from './semantic-adapter.js';import {chunks} from './extract.js';import {cosine} from './adapters.js';import type {KnowledgeStore} from './store.js';
/** Async, scope-bound retrieval contract. In-memory fixture only, no semantic provider supplied here. */
export interface SemanticIdentity {model:string;version:string;dimension:number}
export class SemanticIndex {
 private index=new Map<string,{source:Source;rows:{citation:Citation;vector:number[]}[]}>();
 readonly identity:Readonly<SemanticIdentity>;
 constructor(private store:KnowledgeStore,private port:SemanticEmbeddingPort,version:string){if(!/^[\w.-]{1,80}$/.test(version))throw Error('Invalid embedding revision');this.identity=Object.freeze({model:port.model,dimension:port.dimension,version});}
 async indexSource(id:string,scope:string|undefined,signal:AbortSignal){const s=this.store.list(scope).find(s=>s.id===id);if(!s)throw Error('Source not visible');const parts=chunks(s);const rows:{citation:Citation;vector:number[]}[]=[];for(let i=0;i<parts.length;i+=32){const batch=parts.slice(i,i+32);const vectors=await this.port.embed(batch.map(c=>c.text),signal);for(const [j,c] of batch.entries())rows.push({citation:{...c,title:s.title,collection:s.collection,score:0},vector:vectors[j]});}signal.throwIfAborted();if(!this.store.list(scope).some(x=>x.id===s.id&&x.revision===s.revision&&x.project===s.project))throw Error('Source changed during indexing');this.index.set(id,{source:s,rows});}
 /** Restore only exact, currently visible source chunks from an identity-matched local cache. */
 exportSnapshot(scope:string|undefined){const visible=this.store.list(scope);return {identity:{...this.identity},entries:visible.flatMap(s=>{const e=this.index.get(s.id);return e&&e.source.revision===s.revision&&e.rows.every(r=>this.store.verify(r.citation,scope))?[{sourceId:s.id,revision:s.revision,rows:structuredClone(e.rows)}]:[];})};}
 restoreSnapshot(raw:unknown,scope:string|undefined){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid semantic cache');
  const value=raw as ReturnType<SemanticIndex['exportSnapshot']>;const i=value.identity;
  if(!i||i.model!==this.identity.model||i.version!==this.identity.version||i.dimension!==this.identity.dimension||!Array.isArray(value.entries)||value.entries.length>100)throw Error('Semantic cache identity mismatch');
  const visible=this.store.list(scope),next=new Map<string,{source:Source;rows:{citation:Citation;vector:number[]}[]}>();
  for(const e of value.entries){const s=visible.find(x=>x.id===e.sourceId&&x.revision===e.revision);if(!s||next.has(s.id)||!Array.isArray(e.rows))throw Error('Stale or duplicate semantic cache source');const expected=chunks(s);if(e.rows.length!==expected.length)throw Error('Incomplete semantic cache source');
   const rows:{citation:Citation;vector:number[]}[]=[];for(const [j,r] of e.rows.entries()){const c=expected[j];if(!r||!r.citation||r.citation.id!==c.id||!this.store.verify(r.citation,scope)||!Array.isArray(r.vector)||r.vector.length!==this.identity.dimension||r.vector.some(x=>typeof x!=='number'||!Number.isFinite(x))||!r.vector.some(x=>x!==0))throw Error('Invalid cached vector or citation');rows.push({citation:{...c,title:s.title,collection:s.collection,score:0},vector:[...r.vector]});}next.set(s.id,{source:s,rows});}
  if(next.size!==visible.length)throw Error('Incomplete semantic cache');for(const [id,e] of next)this.index.set(id,e);
 }
 remove(id:string){this.index.delete(id);}
 async search(query:string,scope:string|undefined,identity:SemanticIdentity,signal:AbortSignal,limit=5){if(identity.model!==this.identity.model||identity.version!==this.identity.version||identity.dimension!==this.identity.dimension||!Number.isInteger(limit)||limit<1||limit>10||!query.trim()||query.length>2000)throw Error('Invalid semantic query or model revision');const [v]=await this.port.embed([query],signal);const visible=new Set(this.store.list(scope).map(s=>s.id));const matches:Citation[]=[];for(const [id,e] of this.index){if(!visible.has(id))continue;for(const {citation,vector} of e.rows){if(!this.store.verify(citation,scope))continue;const score=cosine(v,vector);if(score>0)matches.push({...citation,score});}}return matches.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,limit);}
}
