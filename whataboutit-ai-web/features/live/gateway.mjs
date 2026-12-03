import {hashFile} from './file-sha256.mjs';
// Browser-only transport; no credentials, owner IDs or access codes persisted.
export const GATEWAY='https://whataboutit-ai-gateway.whataboutit-collab.workers.dev';
export const BACKEND='https://whataboutit-ai.whataboutit-collab.workers.dev';
const hex=/^[a-f0-9]{32}$/,uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const partSize=8388608;
export const key=()=>crypto.randomUUID();
export class GatewayError extends Error{constructor(status,code,message){super(message);this.status=status;this.code=code;}}
const id=(s,kind='hex')=>{if(typeof s!=='string'||!(kind==='hex'?hex:uuid).test(s))throw Error('Invalid reference');return s;};
const artifactPattern=/^\/v1\/(?:jobs\/[a-f0-9-]{36}\/artifacts\/(?:result|media|files\/[A-Za-z0-9_.-]{1,80})|episodes\/[a-f0-9]{32}\/(?:preview|export|artifacts\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/\d+))$/;
export const artifactPath=p=>typeof p==='string'&&artifactPattern.test(p)&&!p.includes('..');
export class Gateway{
 #token=null;#expires=0;#refresh=null;#generation=0;
 constructor(fetcher=(...args)=>globalThis.fetch(...args),now=()=>Date.now()){this.fetcher=fetcher;this.now=now;}
 #clear(){this.#generation++;this.#token=null;this.#expires=0;}
 #set(v){if(typeof v.access_token!=='string'||v.access_token.length>4096||!Number.isFinite(v.token_expires_at)||v.token_expires_at*1000<=this.now())throw Error('Invalid session response');this.#token=v.access_token;this.#expires=v.token_expires_at*1000;}
 async #call(path,{method='GET',body,signal,auth=true}={}){
  if(typeof path!=='string'||!/^\/(?:auth\/|v1\/|gateway\/)/.test(path)||path.includes('..')||path.includes('\\'))throw Error('Invalid gateway route');
  const headers={accept:'application/json'};if(body!==undefined)headers['content-type']='application/json';if(auth&&this.#token&&this.#expires>this.now())headers.authorization='Bearer '+this.#token;
  const response=await this.fetcher(GATEWAY+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),credentials:'include',redirect:'error',cache:'no-store',signal});
  let value;try{value=await response.json();}catch{throw new GatewayError(response.status,'INVALID_RESPONSE','The studio returned an unreadable response.');}
  if(!response.ok)throw new GatewayError(response.status,value?.error?.code||'HTTP_ERROR',value?.error?.message||'Studio request failed.');return value;
 }
 async login(code){if(typeof code!=='string'||!code.trim()||code.length>256)throw Error('Enter your access code.');this.#clear();const g=this.#generation;const v=await this.#call('/auth/session',{method:'POST',body:{access_code:code.trim()},auth:false});if(g!==this.#generation)throw Error('Sign-in cancelled');this.#set(v);return v;}
 async refresh(){if(!this.#refresh){const g=this.#generation;this.#refresh=this.#call('/auth/refresh',{method:'POST',body:{}}).then(v=>{if(g!==this.#generation)throw Error('Session ended');this.#set(v);return v;}).finally(()=>{this.#refresh=null;});}return this.#refresh;}
 async restore(){const g=this.#generation;try{await this.refresh();if(g!==this.#generation)return null;return await this.request('/auth/me');}catch{if(g===this.#generation)this.#clear();return null;}}
 async logout(){const request=this.#call('/auth/logout',{method:'POST',body:{}});this.#clear();return request;}
 forget(){this.#clear();}
 async request(path,options={}){const g=this.#generation;const fence=()=>{if(g!==this.#generation)throw new DOMException('Session ended','AbortError');};try{if(this.#expires-this.now()<60000)await this.refresh();fence();const value=await this.#call(path,options);fence();return value;}catch(e){fence();if(e.status===401)this.#clear();throw e;}}
 capabilities(signal){return this.request('/v1/capabilities',{signal});}
 startTurn(message,context={},conversation,previous,idem=key(),signal){if(typeof message!=='string'||!message.trim()||message.length>4000)throw Error('Enter a message of up to 4,000 characters.');const path=conversation?'/v1/conversations/'+id(conversation)+'/turns':'/v1/conversations';return this.request(path,{method:'POST',body:{message,context,idempotency_key:idem,...(previous?{previous_turn_id:id(previous)}:{})},signal});}
 turn(c,t,signal){return this.request('/v1/conversations/'+id(c)+'/turns/'+id(t),{signal});}
 conversation(c,signal){return this.request('/v1/conversations/'+id(c),{signal});}
 approve(c,t,hash,budget,idem=key(),signal){if(!/^[a-f0-9]{64}$/.test(hash)||!Number.isFinite(budget)||budget<0||budget>.25)throw Error('Invalid plan or budget');return this.request('/v1/conversations/'+id(c)+'/turns/'+id(t)+'/approve',{method:'POST',body:{plan_hash:hash,max_usd:budget,idempotency_key:idem},signal});}
 execute(c,t,e,signal){return this.request('/v1/conversations/'+id(c)+'/turns/'+id(t)+'/execute',{method:'POST',body:{execution_id:id(e)},signal});}
 execution(e,signal){return this.request('/v1/executions/'+id(e),{signal});}
 control(e,action,signal){if(!['cancel','resume'].includes(action))throw Error('Invalid action');return this.request('/v1/executions/'+id(e)+'/'+action,{method:'POST',body:{},signal});}
 job(j,signal){return this.request('/v1/jobs/'+id(j,'uuid'),{signal});}
 estimateEpisode(spec,signal){return this.request('/v1/episodes/estimate',{method:'POST',body:spec,signal});}
 createEpisode(spec,idem=key(),signal){return this.request('/v1/episodes',{method:'POST',body:{...spec,idempotency_key:idem},signal});}
 episodeControl(e,action,signal){if(!['cancel','resume'].includes(action))throw Error('Invalid episode action');return this.request('/v1/episodes/'+id(e)+'/'+action,{method:'POST',body:{},signal});}
 episode(e,signal){return this.request('/v1/episodes/'+id(e),{signal});}
 manifest(e,signal){return this.request('/v1/episodes/'+id(e)+'/manifest',{signal});}
 transcript(e,cursor=0,signal){if(!Number.isSafeInteger(cursor)||cursor<0)throw Error('Invalid cursor');return this.request('/v1/episodes/'+id(e)+'/transcript?cursor='+cursor+'&limit=4',{signal});}
 result(j,signal){return this.request('/v1/jobs/'+id(j,'uuid')+'/artifacts/result',{signal});}
 async playback(path,signal){if(!artifactPath(path))throw Error('Invalid artifact reference');const v=await this.request('/gateway/playback-ticket',{method:'POST',body:{path},signal});const u=new URL(v.url);if(u.origin!==GATEWAY||u.pathname!=='/gateway/playback'||!u.searchParams.get('ticket')||u.username||u.password||u.hash||v.range_supported!==true)throw Error('Invalid playback ticket');return {url:u.href,expires_at:v.expires_at};}
 uploadStatus(uploadId,signal){return this.request('/v1/media/uploads/'+id(uploadId,'uuid'),{signal});}
 async beginUpload(file,signal,onHashProgress){if(!Number.isSafeInteger(file.size)||file.size<1)throw Error('Choose a nonempty file');const sha256=await hashFile(file,{signal,onProgress:onHashProgress});const v=await this.request('/v1/media/uploads',{method:'POST',body:{bytes:file.size,sha256},signal});return {...v,expected_sha256:sha256};}
 async upload(file,uploadId,{signal,onProgress=()=>{},onHashProgress=()=>{},expectedSha256}={}){
  const u=await this.uploadStatus(uploadId,signal);if(u.bytes!==file.size||!['uploading','complete'].includes(u.status)||!Array.isArray(u.parts))throw Error('Upload is not resumable for this file size.');
  const sha256=expectedSha256??await hashFile(file,{signal,onProgress:onHashProgress});if(!/^[a-f0-9]{64}$/.test(sha256)||u.integrity?.expected_sha256!==sha256)throw Error('Recording digest does not match the original upload. Select the identical file.');
  if(u.status==='complete'){if(u.id!==uploadId||!u.revision||!u.object_key||u.integrity?.sha256!==sha256||!u.integrity?.verified_at)throw Error('Backend integrity receipt missing');onProgress(file.size,file.size);return {id:u.id,bytes:u.bytes,key:u.object_key,revision:u.revision,sha256};}
  const count=Math.ceil(file.size/partSize),done=new Map();for(const p of u.parts){if(!Number.isInteger(p.partNumber)||p.partNumber<1||p.partNumber>count||p.bytes!==Math.min(partSize,file.size-(p.partNumber-1)*partSize))throw Error('Unexpected stored part');done.set(p.partNumber,p.bytes);}
  let sent=[...done.values()].reduce((a,b)=>a+b,0);onProgress(sent,file.size);
  for(let n=1;n<=count;n++){signal?.throwIfAborted();if(done.has(n))continue;const blob=file.slice((n-1)*partSize,Math.min(n*partSize,file.size));
   const ticket=await this.request('/gateway/upload-ticket',{method:'POST',body:{upload_id:uploadId,part_number:n},signal});const url=BACKEND+'/v1/media/uploads/'+uploadId+'/parts/'+n;
   if(ticket.url!==url||ticket.method!=='PUT'||typeof ticket.authorization!=='string'||!ticket.authorization.startsWith('Bearer ')||ticket.expected_bytes!==blob.size)throw Error('Invalid upload authorization');
   const r=await this.fetcher(url,{method:'PUT',headers:{authorization:ticket.authorization,'content-type':'application/octet-stream'},body:blob,credentials:'omit',redirect:'error',signal});if(!r.ok)throw new GatewayError(r.status,'PART_FAILED','Upload paused; retry this file to resume.');await r.body?.cancel();sent+=blob.size;onProgress(sent,file.size);
  }
  const v=await this.request('/v1/media/uploads/'+uploadId+'/complete',{method:'POST',body:{},signal});
  const sha=v.sha256??v.integrity?.sha256;if(v.id!==uploadId||v.bytes!==file.size||!v.revision||!v.key||sha!==sha256||!(v.readback_verified===true||v.integrity?.verified_at))throw Error('Backend integrity receipt missing');return {...v,sha256:sha};
 }
 abortUpload(u,signal){return this.request('/v1/media/uploads/'+id(u,'uuid')+'/abort',{method:'POST',body:{},signal});}
}
export const terminal=s=>['succeeded','failed','cancelled','paused'].includes(s);
export async function poll(read,{signal,onUpdate=()=>{},interval=2500,limit=120}={}){
 for(let n=0;n<limit;n++){signal?.throwIfAborted();const v=await read(signal);onUpdate(v);if(terminal(v.status))return v;if(n===limit-1)break;await new Promise((resolve,reject)=>{const done=()=>{signal?.removeEventListener('abort',stop);resolve();};const timer=setTimeout(done,interval);function stop(){clearTimeout(timer);signal?.removeEventListener('abort',stop);reject(signal.reason??new DOMException('Aborted','AbortError'));}if(signal?.aborted)stop();else signal?.addEventListener('abort',stop,{once:true});});}
 throw Error('Monitoring paused. Reopen the job to check its current status.');
}
