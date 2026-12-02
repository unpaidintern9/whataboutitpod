import type {Access,SourceInput,Source,Citation,EmbeddingAdapter,IndexAdapter,Collection} from '../../contracts/rag.js';
import {chunks} from './extract.js';import {LexicalEmbedding,MemoryIndex,tokens,cosine} from './adapters.js';
const collections:Collection[]=['podcast','brand','creative','research','performance','production','personal','engineering'];
const stop=new Set(['a','an','the','in','on','of','to','for','and','is','it','find','search','what','did','say','about','my','previous','episode','episodes','me']);
export class KnowledgeStore {
 private sources=new Map<string,Source>();private revisions=new Map<string,number>();
 constructor(private identity:Omit<Access,'project'>,private embedding:EmbeddingAdapter=new LexicalEmbedding(),private index:IndexAdapter=new MemoryIndex()){if(!identity.owner||!['application','development'].includes(identity.realm))throw Error('Invalid identity');this.identity={...identity};}
 private visible(s:Source,project?:string){return s.owner===this.identity.owner&&s.realm===this.identity.realm&&(!s.project||s.project===project);}
 list(project?:string){return [...this.sources.values()].filter(s=>this.visible(s,project)).map(s=>structuredClone(s));}
 upsert(input:SourceInput){if(input.owner!==this.identity.owner||input.realm!==this.identity.realm)throw Error('Scope mismatch');if(!collections.includes(input.collection)||(input.realm==='development')!==(input.collection==='engineering'))throw Error('Collection not permitted');if(!/^[\w-]{1,128}$/.test(input.id)||!input.title.trim()||input.title.length>200||!input.text.trim()||input.text.length>100000||input.project!==undefined&&!input.project.trim()||input.duration!==undefined&&(!Number.isFinite(input.duration)||input.duration<=0||input.duration>86400))throw Error('Invalid source');
  const old=this.sources.get(input.id);if(old&&(old.project!==input.project||old.collection!==input.collection))throw Error('Cannot change source scope');
  if(old&&old.text===input.text&&old.title===input.title&&old.duration===input.duration)return structuredClone(old);
  if([...this.sources.values()].some(s=>s.id!==input.id&&s.project===input.project&&s.collection===input.collection&&s.text.trim()===input.text.trim()&&input.collection!=='podcast'))throw Error('Duplicate source');
  const source:Source={...input,revision:(this.revisions.get(input.id)??0)+1};const parts=chunks(source);const records=parts.map(chunk=>({chunk,vector:this.embedding.embed(chunk.text)}));for(const r of records)cosine(r.vector,r.vector);this.index.replace(source.id,records);this.sources.set(source.id,source);this.revisions.set(source.id,source.revision);return structuredClone(source);
 }
 exportSnapshot(){return {sources:[...this.sources.values()].map(s=>structuredClone(s)),revisions:[...this.revisions.entries()]};}
 /** Rebuild vectors from validated source, preserve citation identity. */
 restoreSource(s:Source){if(!Number.isInteger(s.revision)||s.revision<1||this.sources.has(s.id))throw Error('Invalid source revision');this.revisions.set(s.id,s.revision-1);return this.upsert(s);}
 restoreRevisionCounters(entries:[string,number][]){for(const [id,rev] of entries){if(!Number.isInteger(rev)||rev<1||rev<(this.revisions.get(id)??0))throw Error('Invalid counter');this.revisions.set(id,rev);}}
 remove(id:string,project?:string){const s=this.sources.get(id);if(!s||!this.visible(s,project))return false;this.index.remove(id);this.sources.delete(id);return true;}
 clear(){for(const id of this.sources.keys())this.index.remove(id);this.sources.clear();this.revisions.clear();}
 search(query:string,project?:string,limit=5,boost:Readonly<Partial<Record<Collection,number>>>={}):Citation[]{if(!query.trim()||query.length>2000||!Number.isInteger(limit)||limit<1||limit>10)throw Error('Invalid retrieval request');const terms=[...new Set(tokens(query).filter(t=>!stop.has(t)))];if(!terms.length)return [];const vector=this.embedding.embed(terms.join(' '));const matches:Citation[]=[];
  for(const s of this.list(project)){for(const r of this.index.get(s.id)){const c=r.chunk;if(c.sourceId!==s.id||c.revision!==s.revision||s.text.slice(c.startOffset,c.endOffset)!==c.text)continue;const words=new Set(tokens(c.text));const lexical=terms.filter(t=>words.has(t)).length/terms.length;const similarity=cosine(vector,r.vector);if(lexical===0)continue;const adjustment=boost[s.collection]??0;if(!Number.isFinite(adjustment)||adjustment<0||adjustment>0.1)throw Error('Invalid ranking boost');matches.push({...c,title:s.title,collection:s.collection,score:0.8*lexical+0.2*similarity+adjustment});}}
  return matches.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,limit);
 }
 verify(c:Citation,project?:string){const s=this.sources.get(c.sourceId);return !!s&&this.visible(s,project)&&s.revision===c.revision&&s.title===c.title&&s.collection===c.collection&&this.index.get(s.id).some(r=>{const x=r.chunk;return x.id===c.id&&x.startOffset===c.startOffset&&x.endOffset===c.endOffset&&x.text===c.text&&x.startSeconds===c.startSeconds&&x.endSeconds===c.endSeconds;})&&s.text.slice(c.startOffset,c.endOffset)===c.text;}
}
