import type {SyntheticSource,PartReceipt,UploadSession} from '../../contracts/media.js';
import {multipartPlan,pendingParts,type UploadPart} from '../assistant/multipart.js';
const MiB=1024**2;
export function validateSource(s:SyntheticSource):SyntheticSource{
 if(!s||typeof s.name!=='string'||!s.name.trim()||s.name.length>255||/[\x00-\x1f/\\]/.test(s.name)||typeof s.type!=='string'||! /^(audio|video)\/[a-z0-9.+-]{1,80}$/i.test(s.type)||typeof s.identity!=='string'||!/^fixture-[\w-]{1,100}$/.test(s.identity))throw Error('Invalid synthetic source descriptor');multipartPlan(s.size);return {name:s.name,size:s.size,type:s.type,identity:s.identity};
}
export interface UploadTransport {readonly mode:'synthetic';send(session:Readonly<UploadSession>,part:UploadPart,signal:AbortSignal):Promise<PartReceipt>}
export function syntheticTransport():UploadTransport{return {mode:'synthetic',async send(session,part,signal){if(signal.aborted)throw Error('Cancelled');await new Promise<void>(resolve=>setTimeout(resolve,4));if(signal.aborted)throw Error('Cancelled');return {number:part.number,length:part.length,etag:`fixture-${session.id}-${part.number}-${part.length}`};}};}
export function validateUpload(u:UploadSession,projects:ReadonlySet<string>):UploadSession{
 if(!u||typeof u.id!=='string'||! /^[\w-]{1,128}$/.test(u.id)||!projects.has(u.project)||!['paused','running','failed','cancelled','complete'].includes(u.state)||!Number.isInteger(u.attempt)||u.attempt<0||u.attempt>10||!Array.isArray(u.receipts)||u.receipts.length>10000||u.error!==undefined&&(typeof u.error!=='string'||u.error.length>500))throw Error('Invalid upload session');
 const source=validateSource(u.source),plan=multipartPlan(source.size,u.partSize),receipts=u.receipts.map(r=>({number:r.number,length:r.length,etag:r.etag}));const pending=pendingParts(plan,receipts);if(u.state==='complete'&&pending.length)throw Error('Incomplete upload receipt');return {id:u.id,project:u.project,source,partSize:u.partSize,receipts,state:u.state==='running'?'paused':u.state,attempt:u.attempt,error:u.error};
}
export class UploadCoordinator {
 private sessions:UploadSession[]=[];private active=new Map<string,AbortController>();
 constructor(private projects:()=>ReadonlySet<string>,private id:()=>string,private transport:UploadTransport=syntheticTransport(),private changed:()=>void=()=>{}){}
 snapshot(){return structuredClone(this.sessions);}
 restore(values:UploadSession[]){if(this.active.size||!Array.isArray(values)||values.length>100||new Set(values.map(u=>u.id)).size!==values.length)throw Error('Invalid upload snapshot');this.sessions=values.map(u=>validateUpload(u,this.projects()));}
 create(project:string,source:SyntheticSource,partSize=32*MiB){if(this.sessions.length>=100)throw Error('Upload limit reached');const id=this.id();if(this.sessions.some(u=>u.id===id))throw Error('Duplicate upload ID');const u=validateUpload({id,project,source,partSize,receipts:[],state:'paused',attempt:0},this.projects());this.sessions.push(u);this.changed();return id;}
 private get(project:string,id:string){const u=this.sessions.find(u=>u.id===id&&u.project===project);if(!u||!this.projects().has(project))throw Error('Unknown scoped upload');return u;}
 progress(project:string,id:string){const u=this.get(project,id);return {bytes:u.receipts.reduce((sum,r)=>sum+r.length,0),total:u.source.size,parts:u.receipts.length,state:u.state};}
 async run(project:string,id:string,signal?:AbortSignal){const u=this.get(project,id);if(!['paused','failed','cancelled'].includes(u.state)||u.attempt>=10||this.active.has(id))throw Error('Upload cannot resume');if(signal?.aborted)throw Error('Cancelled');const c=new AbortController();this.active.set(id,c);const abort=()=>c.abort();signal?.addEventListener('abort',abort,{once:true});u.state='running';u.attempt++;delete u.error;this.changed();try{const plan=multipartPlan(u.source.size,u.partSize);for(const part of pendingParts(plan,u.receipts)){if(c.signal.aborted)break;const r=await this.transport.send(structuredClone(u),part,c.signal);if(c.signal.aborted)break;if(r.number!==part.number||r.length!==part.length)throw Error('Mismatched part receipt');pendingParts(plan,[...u.receipts,r]);u.receipts.push({number:r.number,length:r.length,etag:r.etag});this.changed();}u.state=c.signal.aborted?'cancelled':'complete';}catch(e){u.state=c.signal.aborted?'cancelled':'failed';if(u.state==='failed')u.error=String(e).slice(0,500);}finally{this.active.delete(id);signal?.removeEventListener('abort',abort);this.changed();}return structuredClone(u);}
 cancel(project:string,id:string){this.get(project,id);this.active.get(id)?.abort();}
 clear(){for(const c of this.active.values())c.abort();this.sessions=[];this.changed();}
}
