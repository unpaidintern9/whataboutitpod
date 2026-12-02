import type {Citation} from '../../contracts/rag.js';import type {KnowledgeStore} from './store.js';import type {SemanticIndex,SemanticIdentity} from './semantic-index.js';
/** Reciprocal rank fusion; both channels preserve the current scope and exact source revision. */
export async function hybridSearch(store:KnowledgeStore,index:SemanticIndex,identity:SemanticIdentity,query:string,project:string|undefined,signal:AbortSignal,limit=5):Promise<Citation[]>{
 if(!Number.isInteger(limit)||limit<1||limit>10)throw Error('Invalid hybrid limit');signal.throwIfAborted();const lexical=store.search(query,project,10);const semantic=await index.search(query,project,identity,signal,10);signal.throwIfAborted();const ranked=new Map<string,Citation>();
 for(const channel of [lexical,semantic]){const seen=new Set<string>();for(const [i,c] of channel.entries()){if(!store.verify(c,project)||seen.has(c.id))continue;seen.add(c.id);const previous=ranked.get(c.id);ranked.set(c.id,{...c,score:(previous?.score??0)+1/(60+i+1)});}}
 return [...ranked.values()].sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,limit);
}
