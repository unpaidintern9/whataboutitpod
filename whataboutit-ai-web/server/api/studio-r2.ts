import {VerifiedHttp} from './verified-http.js';
import {StudioSourceReader,studioEpisodeRoutes} from '../../features/studio-source/catalog.js';
import type {StudioManifest} from '../../contracts/studio-source.js';
import type {StudioProjectBinding} from './studio-http.js';
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const bucket='whataboutit-collab-media';
/** Account API metadata only. No original bytes, mutations, generic object reads or browser access. */
export class StudioR2Metadata {
 private readonly http:VerifiedHttp;private readonly root:string;private readonly bindings:ReadonlyMap<string,string>;private readonly reader:StudioSourceReader;
 constructor(config:{accountId:string;token:string;fetcher?:typeof fetch},bindings:readonly StudioProjectBinding[]){
  if(!/^[a-fA-F0-9]{32}$/.test(config.accountId)||bindings.length>100)throw Error('Invalid Studio metadata configuration');
  this.http=new VerifiedHttp({origin:'https://api.cloudflare.com',header:'authorization',credential:config.token,fetcher:config.fetcher});this.root=`/client/v4/accounts/${config.accountId}/r2/buckets/${bucket}/objects`;
  const map=new Map<string,string>();for(const b of bindings){if(!/^[\w-]{1,128}$/.test(b.projectId)||map.has(b.projectId))throw Error('Invalid project binding');studioEpisodeRoutes(b.episodeId);map.set(b.projectId,b.episodeId);}this.bindings=map;
  this.reader=new StudioSourceReader({readManifest:(ep,signal)=>this.readManifest(ep,signal)},[...map.values()]);
 }
 async list(signal:AbortSignal){if(!this.bindings.size)return {projects:[],truncated:false};const raw=await this.http.json(this.root+'?prefix=episode-index%2F&per_page=100','GET',signal);if(!record(raw)||raw.success!==true||!Array.isArray(raw.result))throw Error('Invalid R2 catalog envelope');const available=new Set(raw.result.filter(record).map(o=>o.key));return {projects:[...this.bindings].flatMap(([projectId,episodeId])=>available.has(`episode-index/${episodeId}.json`)?[{projectId,episodeId}]:[]),truncated:record(raw.result_info)&&raw.result_info.is_truncated===true};}
 async discover(projectId:string,signal:AbortSignal){const episode=this.bindings.get(projectId);if(!episode)throw Error('Studio project not authorized');return this.reader.discover(episode,signal);}
 private async readManifest(episode:string,signal:AbortSignal):Promise<StudioManifest>{
  studioEpisodeRoutes(episode);const response=await this.http.request(`${this.root}/episodes/${encodeURIComponent(episode)}/manifest.json`,'GET',signal);const reader=response.body?.getReader();if(!reader)throw Error('Missing manifest');const chunks:Uint8Array[]=[];let size=0;
  try{while(true){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>2_000_000)throw Error('Manifest exceeds metadata budget');chunks.push(part.value);}signal.throwIfAborted();const bytes=new Uint8Array(size);let at=0;for(const p of chunks){bytes.set(p,at);at+=p.length;}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}finally{await reader.cancel().catch(()=>undefined);reader.releaseLock();}
 }
}
