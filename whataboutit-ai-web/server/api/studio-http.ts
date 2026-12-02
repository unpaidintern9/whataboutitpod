import type {StudioManifest,StudioAssetReference} from '../../contracts/studio-source.js';
import {StudioSourceReader,studioEpisodeRoutes} from '../../features/studio-source/catalog.js';
import {VerifiedHttp} from './verified-http.js';
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export interface StudioProjectBinding {projectId:string;episodeId:string}
/** Only authorized project/episode bindings are accepted from the server, never from model output. */
export class StudioHttpReader {
 private readonly bindings:ReadonlyMap<string,string>;private readonly reader:StudioSourceReader;
 constructor(private readonly http:VerifiedHttp,bindings:readonly StudioProjectBinding[]){
  const map=new Map<string,string>();for(const b of bindings){if(!/^[\w-]{1,128}$/.test(b.projectId)||map.has(b.projectId))throw Error('Invalid project binding');studioEpisodeRoutes(b.episodeId);map.set(b.projectId,b.episodeId);}this.bindings=map;
  this.reader=new StudioSourceReader({readManifest:async(id,signal)=>await http.json(studioEpisodeRoutes(id).manifest,'GET',signal) as StudioManifest},[...map.values()]);
 }
 private episode(project:string){const ep=this.bindings.get(project);if(!ep)throw Error('Studio project not authorized');return ep;}
 async list(signal:AbortSignal){if(!this.bindings.size)return [];const allowed=new Set(this.bindings.values());const raw=await this.http.json('/episodes','GET',signal);if(!record(raw)||!Array.isArray(raw.episodes))throw Error('Invalid Studio catalog');const seen=new Set<string>();return raw.episodes.flatMap(row=>{if(!record(row)||typeof row.id!=='string'||!allowed.has(row.id))return [];if(seen.has(row.id)||typeof row.title!=='string'||row.title.length>300)throw Error('Invalid authorized catalog row');seen.add(row.id);return [{episodeId:row.id,title:row.title}];});}
 async discover(project:string,signal:AbortSignal){return this.reader.discover(this.episode(project),signal);}
 async verify(project:string,reference:StudioAssetReference,signal:AbortSignal){
  const ep=this.episode(project);if(reference.episodeId!==ep||!await this.reader.revalidate(reference,signal))throw Error('Stale or unauthorized Studio reference');
  const response=await this.http.request(reference.readRoute,'HEAD',signal);const length=response.headers.get('content-length');const hash=response.headers.get('x-content-sha256');const receipt=response.headers.get('x-content-verified');
  if(length===null||!/^\d+$/.test(length)||Number(length)!==reference.bytes||hash?.toLowerCase()!==reference.contentHash||receipt!=='true')throw Error('Studio byte verification receipt missing or mismatched');
  if(!await this.reader.revalidate(reference,signal))throw Error('Studio revision changed during verification');
  return {reference:structuredClone(reference),verification:'studio-head-receipt' as const,processingAccess:'unverified' as const};
 }
}
