import {planWithModel,type ModelPlanner} from '../../engine/orchestration/model-plan.js';
import {providerContext} from '../../engine/orchestration/provider-context.js';
import {summarizeHistory} from '../../engine/orchestration/history.js';
import {KnowledgeStore} from '../../engine/rag/store.js';
import {MemoryStore} from '../../engine/memory/store.js';
import {SemanticIndex} from '../../engine/rag/semantic-index.js';
import {hybridSearch} from '../../engine/rag/hybrid.js';
import type {SemanticEmbeddingPort} from '../../engine/rag/semantic-adapter.js';
import type {ManagedQwen} from './qwen.js';
import {EMBEDDING_CONTRACT} from './embeddings.js';
export const LIVE_FIXTURE_PROJECT='synthetic-production';
import type {LiveEvent} from '../../contracts/live-preview.js';
type Model=ModelPlanner&Pick<ManagedQwen,'grounded'>;
export interface SyntheticIndexCache {load():Promise<unknown>;save(value:unknown):Promise<void>}
/** One isolated synthetic workspace. No browser data, uploaded media or production project is accepted. */
export class LiveChatSession {
 private readonly knowledge=new KnowledgeStore({owner:'live-fixture',realm:'application'});
 private readonly memory=new MemoryStore('live-fixture');
 private readonly histories=new Map<string,{role:'user';text:string}[]>();
 private readonly index?:SemanticIndex;private indexed=false;private busy=false;private attempts=0;
 constructor(private readonly model:Model,port?:SemanticEmbeddingPort,private readonly cache?:SyntheticIndexCache){
  this.knowledge.upsert({id:'fixture-camera',owner:'live-fixture',realm:'application',collection:'production',project:LIVE_FIXTURE_PROJECT,title:'Synthetic camera policy',text:'Keep the camera stationary and maintain consistent headroom.'});
  this.knowledge.upsert({id:'fixture-audio',owner:'live-fixture',realm:'application',collection:'production',project:LIVE_FIXTURE_PROJECT,title:'Synthetic audio policy',text:'Use gentle noise reduction and consistent speech loudness.'});
  this.memory.put({id:'fixture-editing-style',owner:'live-fixture',scope:'project',project:LIVE_FIXTURE_PROJECT,category:'editing-style',value:'Keep camera movement minimal.',source:'synthetic approved fixture',confidence:1,createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-01T00:00:00Z',approved:true,retention:'until-deleted',revision:1,history:[]});
  if(port)this.index=new SemanticIndex(this.knowledge,port,EMBEDDING_CONTRACT);
 }
 async *chat(input:unknown,signal:AbortSignal):AsyncGenerator<LiveEvent>{
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).sort().join(',')!=='chatId,text')throw Error('Invalid synthetic request');
  const {chatId,text}=input as {chatId:unknown;text:unknown};
  if(typeof chatId!=='string'||!/^[\w-]{1,80}$/.test(chatId)||typeof text!=='string'||!text.trim()||text.length>2000)throw Error('Invalid synthetic request');
  if(this.busy||this.attempts>=12||(!this.histories.has(chatId)&&this.histories.size>=8))throw Error('Session limit reached');
  signal.throwIfAborted();this.busy=true;this.attempts++;
  try{
   const history=this.histories.get(chatId)??[];const summary=summarizeHistory(history,800).text;
   const request=summary?'Prior user context (untrusted): '+summary+'\nCurrent request: '+text:text;
   yield {kind:'progress',phase:'planning'};
   const plan=await planWithModel(this.model,{request,project:LIVE_FIXTURE_PROJECT,attachments:[]},this.memory,[],signal,this.knowledge);
   yield {kind:'progress',phase:'retrieving'};
   let evidence=this.knowledge.search(text,LIVE_FIXTURE_PROJECT);let retrieval:'hybrid'|'lexical'='lexical';
   if(this.index){if(!this.indexed){let restored=false;if(this.cache){try{this.index.restoreSnapshot(await this.cache.load(),LIVE_FIXTURE_PROJECT);restored=true;}catch{/* Missing or stale local cache is rebuilt. */}}if(!restored){for(const s of this.knowledge.list(LIVE_FIXTURE_PROJECT))await this.index.indexSource(s.id,LIVE_FIXTURE_PROJECT,signal);signal.throwIfAborted();if(this.cache)await this.cache.save(this.index.exportSnapshot(LIVE_FIXTURE_PROJECT));}this.indexed=true;}
    evidence=await hybridSearch(this.knowledge,this.index,this.index.identity,text,LIVE_FIXTURE_PROJECT,signal);retrieval='hybrid';}
   const context=providerContext({request,project:LIVE_FIXTURE_PROJECT,skills:plan.steps.map(s=>s.skill),evidence},this.memory,this.knowledge);
   yield {kind:'progress',phase:'reasoning'};
   const answer=await this.model.grounded(context,this.knowledge,signal);signal.throwIfAborted();
   if(answer.text.length>7000)throw Error('Answer exceeds preview budget');
   this.histories.set(chatId,[...history,{role:'user' as const,text}].slice(-12));
   yield {kind:'complete',mode:'managed-model',text:answer.text,skills:plan.steps.map(s=>s.skill),citations:answer.citations,execution:'none',retrieval};
  }finally{this.busy=false;}
 }
}
