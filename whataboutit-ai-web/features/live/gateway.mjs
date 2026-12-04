import {hashFile} from './file-sha256.mjs';
// Browser-only transport; no credentials, owner IDs or access codes persisted.
export const GATEWAY='https://whataboutit-ai-gateway.whataboutit-collab.workers.dev';
export const BACKEND='https://whataboutit-ai.whataboutit-collab.workers.dev';
const hex=/^[a-f0-9]{32}$/,uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const partSize=8388608;
const studioId=s=>{if(typeof s!=='string'||! /^[A-Za-z0-9_-]{1,180}$/.test(s))throw Error('Invalid Studio episode');return s;};
export const key=()=>crypto.randomUUID();
export class GatewayError extends Error{constructor(status,code,message,retryAfter=null){super(message);this.status=status;this.code=code;this.retryAfter=retryAfter;}}
const id=(s,kind='hex')=>{if(typeof s!=='string'||!(kind==='hex'?hex:uuid).test(s))throw Error('Invalid reference');return s;};
export function waitFor(ms,signal){return new Promise((resolve,reject)=>{const finish=()=>{signal?.removeEventListener('abort',abort);resolve();};const timer=setTimeout(finish,ms);function abort(){clearTimeout(timer);signal?.removeEventListener('abort',abort);reject(signal.reason??new DOMException('Aborted','AbortError'));}if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});});}
const retryDelay=(e,now)=>{const h=e.retryAfter;if(h===null||h===undefined||h==='')return 61000;const seconds=Number(h),ms=Number.isFinite(seconds)?seconds*1000:Date.parse(h)-now;return Number.isFinite(ms)?Math.max(1000,ms):61000;};
const artifactPattern=/^\/v1\/(?:jobs\/[a-f0-9-]{36}\/artifacts\/(?:result|media|files\/[A-Za-z0-9_.-]{1,80})|episodes\/[a-f0-9]{32}\/(?:preview|export|artifacts\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/\d+)|studio\/sources\/[a-f0-9]{32}\/media)$/;
export const artifactPath=p=>typeof p==='string'&&artifactPattern.test(p)&&!p.includes('..');
export class Gateway{
 #token=null;#expires=0;#refresh=null;#generation=0;
 constructor(fetcher=(...args)=>globalThis.fetch(...args),now=()=>Date.now(),wait=waitFor){this.fetcher=fetcher;this.now=now;this.wait=wait;}
 #clear(){this.#generation++;this.#token=null;this.#expires=0;}
 #set(v){if(typeof v.access_token!=='string'||v.access_token.length>4096||!Number.isFinite(v.token_expires_at)||v.token_expires_at*1000<=this.now())throw Error('Invalid session response');this.#token=v.access_token;this.#expires=v.token_expires_at*1000;}
 async #call(path,{method='GET',body,signal,auth=true,idempotencyKey}={}){
  if(typeof path!=='string'||!/^\/(?:auth\/|v1\/|gateway\/)/.test(path)||path.split('?')[0].includes('..')||path.split('?')[0].includes('\\'))throw Error('Invalid gateway route');
  const headers={accept:'application/json'};if(idempotencyKey!==undefined){if(typeof idempotencyKey!=='string'||! /^[A-Za-z0-9_-]{1,120}$/.test(idempotencyKey))throw Error('Invalid idempotency key');headers['idempotency-key']=idempotencyKey;}if(body!==undefined)headers['content-type']='application/json';if(auth&&this.#token&&this.#expires>this.now())headers.authorization='Bearer '+this.#token;
  const response=await this.fetcher(GATEWAY+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),credentials:'include',redirect:'error',cache:'no-store',signal});
  let value;try{value=await response.json();}catch{throw new GatewayError(response.status,'INVALID_RESPONSE','The studio returned an unreadable response.');}
  if(!response.ok)throw new GatewayError(response.status,value?.error?.code||'HTTP_ERROR',value?.error?.message||'Studio request failed.',response.headers.get('retry-after'));return value;
 }
 async login(code){if(typeof code!=='string'||!code.trim()||code.length>256)throw Error('Enter your access code.');this.#clear();const g=this.#generation;const v=await this.#call('/auth/session',{method:'POST',body:{access_code:code.trim()},auth:false});if(g!==this.#generation)throw Error('Sign-in cancelled');this.#set(v);return v;}
 async refresh(){if(!this.#refresh){const g=this.#generation;this.#refresh=this.#call('/auth/refresh',{method:'POST',body:{}}).then(v=>{if(g!==this.#generation)throw Error('Session ended');this.#set(v);return v;}).finally(()=>{this.#refresh=null;});}return this.#refresh;}
 async restore(){const g=this.#generation;try{await this.refresh();if(g!==this.#generation)return null;return await this.request('/auth/me');}catch{if(g===this.#generation)this.#clear();return null;}}
 async logout(){const request=this.#call('/auth/logout',{method:'POST',body:{}});this.#clear();return request;}
 forget(){this.#clear();}
 async request(path,options={}){const g=this.#generation;const fence=()=>{if(g!==this.#generation)throw new DOMException('Session ended','AbortError');};try{if(this.#expires-this.now()<60000)await this.refresh();fence();const value=await this.#call(path,options);fence();return value;}catch(e){fence();if(e.status===401)this.#clear();throw e;}}
 capabilities(signal){return this.request('/v1/capabilities',{signal});}
 operatingPolicy(signal){return this.request('/v1/operating-policy',{signal});}
 studioList({q='',date='',cursor='',limit=20}={},signal){if(typeof q!=='string'||q.length>200||date&&!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isInteger(limit)||limit<1||limit>50)throw Error('Invalid episode search');const p=new URLSearchParams({limit:String(limit)});if(q.trim())p.set('q',q.trim());if(date)p.set('date',date);if(cursor)p.set('cursor',studioId(cursor));return this.request('/v1/studio/episodes?'+p,{signal});}
 studioResolve({query='',date='',latest=false}={},signal){if(typeof query!=='string'||query.length>2000||date&&!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Invalid episode lookup');const p=new URLSearchParams({query,latest:String(latest===true)});if(date)p.set('date',date);return this.request('/v1/studio/resolve?'+p,{signal});}
 studioAnalysis(e,signal){return this.request('/v1/studio/episodes/'+studioId(e)+'/analysis',{signal});}
 studioHighlights(e,signal){return this.request('/v1/studio/episodes/'+studioId(e)+'/highlights',{signal});}
 studioAdmission(e,signal){return this.request('/v1/studio/episodes/'+studioId(e)+'/production-admission',{signal});}
 studioProduce(e,options,idem=key(),signal){const allowed=['admission_id','start_ticks','duration_ticks','max_usd','auto_continue','analysis_only','highlight_job_id','candidate_id','candidate_sha256','published_revision'];if(!options||Object.keys(options).some(k=>!allowed.includes(k)))throw Error('Unsupported Studio production option');if(!Number.isFinite(options.max_usd)||options.max_usd<=0||options.max_usd>5)throw Error('Invalid production budget');if(options.highlight_job_id){id(options.highlight_job_id,'uuid');if(!/^candidate-[1-8]$/.test(options.candidate_id)||!/^[a-f0-9]{64}$/.test(options.candidate_sha256)||options.start_ticks!==undefined||options.duration_ticks!==undefined||options.analysis_only)throw Error('Select an exact grounded highlight');}else if(!Number.isSafeInteger(options.start_ticks)||options.start_ticks<0||!Number.isSafeInteger(options.duration_ticks)||options.duration_ticks<90000||options.duration_ticks>(options.analysis_only?360:120)*90000&&!options.admission_id)throw Error('Invalid Studio source window');return this.request('/v1/studio/episodes/'+studioId(e)+'/production',{method:'POST',body:{...options,idempotency_key:idem},signal});}
 productionExport(e,production,idem=key(),signal){return this.request('/v1/production-exports',{method:'POST',body:{episode_id:id(e),production,idempotency_key:idem},signal});}
 productionWindowExport(e,production,window,idem=key(),signal){if(!window||!Number.isSafeInteger(window.window_start_ticks)||!Number.isSafeInteger(window.window_end_ticks)||window.window_start_ticks<0||window.window_end_ticks<=window.window_start_ticks||window.window_end_ticks-window.window_start_ticks>120*90000)throw Error('Invalid bounded production window');return this.request('/v1/production-exports',{method:'POST',body:{episode_id:id(e),production,window_start_ticks:window.window_start_ticks,window_end_ticks:window.window_end_ticks,idempotency_key:idem},signal});}
 episodeEditorial(e,{max_usd=.5,count=5,goal='best',max_model_calls=24,editorial_source_job_id,discovery_mode}={},idem=key(),signal){if(!Number.isFinite(max_usd)||max_usd<=0||max_usd>5||!Number.isInteger(count)||count<1||count>5||!['best','funny','insightful'].includes(goal)||!Number.isInteger(max_model_calls)||max_model_calls<12||max_model_calls>64||discovery_mode!==undefined&&!['retained-boundaries','story-expansion'].includes(discovery_mode)||discovery_mode&&!editorial_source_job_id)throw Error('Invalid bounded editorial request');const source=editorial_source_job_id?id(editorial_source_job_id,'uuid'):undefined;return this.request('/v1/quality-reviews',{method:'POST',body:{episode_analysis:true,episode_id:id(e),max_usd,count,goal,max_model_calls,...(source?{editorial_source_job_id:source}:{}),...(discovery_mode?{discovery_mode}:{}),idempotency_key:idem},signal});}
 qualityReview(source,idem=key(),signal){const body=Array.isArray(source)?{editorial_job_ids:source.map(x=>id(x,'uuid'))}:{source_job_id:id(source,'uuid'),model_review:true};if(Array.isArray(source)&&(source.length<1||source.length>4))throw Error('Select up to four editorial jobs');return this.request('/v1/quality-reviews',{method:'POST',body:{...body,idempotency_key:idem},signal});}
 executionClips(e,signal){return this.request('/v1/executions/'+id(e)+'/clips',{signal});}
 clipControl(e,clip,action,signal){if(!/^[1-5]$/.test(String(clip))||!['cancel','retry'].includes(action))throw Error('Invalid clip action');return this.request('/v1/executions/'+id(e)+'/clips/'+clip+'/'+action,{method:'POST',body:{},signal});}
 studioEpisode(e,signal){return this.request('/v1/studio/episodes/'+studioId(e)+'/manifest',{signal});}
 studioRegister(e,asset,verify=false,signal){if(typeof asset!=='string'||!asset||asset.length>300)throw Error('Select a recording');return this.request('/v1/studio/episodes/'+studioId(e)+'/sources',{method:'POST',body:{asset_id:asset,verify:verify===true},signal});}
 studioSource(s,signal){return this.request('/v1/studio/sources/'+id(s),{signal});}
 studioVerify(s,signal){return this.request('/v1/studio/sources/'+id(s)+'/verify',{method:'POST',body:{},signal});}
 memories(project,signal){return this.request('/v1/memories'+(project?'?project='+id(project):''),{signal});}
 memoryHistory(m,signal){return this.request('/v1/memories/'+id(m)+'/history',{signal});}
 memoryCreate(value,idem=key(),signal){return this.request('/v1/memories',{method:'POST',body:{...value,idempotency_key:idem},signal});}
 memoryChange(m,action,revision,value={},signal){if(!['approve','revise','restore','delete'].includes(action)||!Number.isInteger(revision)||revision<1)throw Error('Invalid preference revision');return this.request('/v1/memories/'+id(m)+'/'+action,{method:'POST',body:{...value,expected_revision:revision},signal});}
 knowledgeSources(signal){return this.request('/v1/knowledge/sources',{signal});}
 knowledgeSource(s,signal){return this.request('/v1/knowledge/sources/'+id(s),{signal});}
 knowledgeSave(value,idem=key(),signal){return this.request('/v1/knowledge/sources',{method:'POST',body:{...value,realm:'application',idempotency_key:idem},signal});}
 knowledgeDelete(s,revision,signal){if(!Number.isInteger(revision)||revision<1)throw Error('Invalid source revision');return this.request('/v1/knowledge/sources/'+id(s)+'/delete',{method:'POST',body:{expected_revision:revision},signal});}
 knowledgeQuery(query,{project=null,mode='hybrid',limit=4,idem=key()}={},signal){if(typeof query!=='string'||!query.trim()||query.length>400||new TextEncoder().encode(query).length>480||!['lexical','semantic','hybrid'].includes(mode)||!Number.isInteger(limit)||limit<1||limit>4)throw Error('Enter a shorter search');return this.request('/v1/knowledge/query',{method:'POST',body:{query:query.trim(),project:project?id(project):null,mode,limit,idempotency_key:idem},signal});}
 feedback(value,idem=key(),signal){return this.request('/v1/feedback',{method:'POST',body:{...value,idempotency_key:idem},signal});}
 feedbackList(signal){return this.request('/v1/feedback',{signal});}

 startTurn(message,context={},conversation,previous,idem=key(),signal){if(typeof message!=='string'||!message.trim()||message.length>4000)throw Error('Enter a message of up to 4,000 characters.');const path=conversation?'/v1/conversations/'+id(conversation)+'/turns':'/v1/conversations';return this.request(path,{method:'POST',body:{message,context,idempotency_key:idem,...(previous?{previous_turn_id:id(previous)}:{})},signal});}
 turn(c,t,signal){return this.request('/v1/conversations/'+id(c)+'/turns/'+id(t),{signal});}
 conversation(c,signal){return this.request('/v1/conversations/'+id(c),{signal});}
 conversationList({q='',cursor='',archived=false,limit=20}={},signal){if(typeof q!=='string'||q.length>160||typeof cursor!=='string'||cursor.length>300||!Number.isInteger(limit)||limit<1||limit>50)throw Error('Invalid chat search');return this.request('/v1/conversations?'+new URLSearchParams({q,cursor,archived:String(!!archived),limit:String(limit)}),{signal});}
 conversationHistory(c,cursor='',signal){if(typeof cursor!=='string'||cursor.length>300)throw Error('Invalid history cursor');return this.request('/v1/conversations/'+id(c)+'/history?'+new URLSearchParams({cursor,limit:'20'}),{signal});}
 historyChange(c,action,revision,title,signal){if(!['rename','archive','restore'].includes(action)||!Number.isSafeInteger(revision)||revision<0)throw Error('Invalid chat change');const body={expected_revision:revision};if(action==='rename'){if(typeof title!=='string'||!title.trim()||title.length>160)throw Error('Enter a title of up to 160 characters');body.title=title.trim();}return this.request('/v1/conversations/'+id(c)+'/'+action,{method:'POST',body,signal});}
 memorySettings(signal){return this.request('/v1/conversations/memory-settings',{signal});}
 memorySettingsChange(enabled,revision,retention,signal){if(typeof enabled!=='boolean'||!Number.isSafeInteger(revision)||revision<0||retention!==undefined&&retention!==null&&(!Number.isInteger(retention)||retention<1||retention>3650))throw Error('Invalid memory settings');return this.request('/v1/conversations/memory-settings',{method:'POST',body:{historical_enabled:enabled,expected_revision:revision,...(retention===undefined?{}:{retention_days:retention})},signal});}
 memoryIndexStatus(signal){return this.request('/v1/conversations/index-status',{signal});}

 approve(c,t,hash,budget,idem=key(),signal){if(!/^[a-f0-9]{64}$/.test(hash)||!Number.isFinite(budget)||budget<0)throw Error('Invalid plan or budget');return this.request('/v1/conversations/'+id(c)+'/turns/'+id(t)+'/approve',{method:'POST',body:{plan_hash:hash,max_usd:budget,idempotency_key:idem},signal});}
 execute(c,t,e,signal){return this.request('/v1/conversations/'+id(c)+'/turns/'+id(t)+'/execute',{method:'POST',body:{execution_id:id(e)},signal});}
 execution(e,signal){return this.request('/v1/executions/'+id(e),{signal});}
 control(e,action,signal){if(!['cancel','resume'].includes(action))throw Error('Invalid action');return this.request('/v1/executions/'+id(e)+'/'+action,{method:'POST',body:{},signal});}
 job(j,signal){return this.request('/v1/jobs/'+id(j,'uuid'),{signal});}
 checkpointPage(j,cursor='',limit=16,signal){if(typeof cursor!=='string'||cursor.length>2048||!Number.isInteger(limit)||limit<1||limit>32)throw Error('Invalid checkpoint page');return this.request('/v1/jobs/'+id(j,'uuid')+'/checkpoints?'+new URLSearchParams({limit:String(limit),...(cursor?{cursor}:{})}),{signal});}
 studioEditingContract(signal){return this.request('/v1/studio/editing-contract',{signal});}
 jobControl(j,action,signal){if(!['cancel','resume'].includes(action))throw Error('Invalid job action');return this.request('/v1/jobs/'+id(j,'uuid')+'/'+action,{method:'POST',body:{},signal});}
 studioAudioJob(operation,source,start,duration,idem=key(),signal){const routes={'transcription':'/v1/transcriptions','audio-enhancement':'/v1/audio/enhancements','diarization':'/v1/diarizations'};if(!Object.hasOwn(routes,operation)||!Number.isSafeInteger(start)||start<0||!Number.isSafeInteger(duration)||duration<1||duration>900000||!Number.isSafeInteger(start+duration))throw Error('Select a valid audio preview of up to 10 seconds');return this.request(routes[operation],{method:'POST',body:{studio_source_id:id(source),start_ticks:start,duration_ticks:duration},idempotencyKey:idem,signal});}
 estimateEpisode(spec,signal){return this.request('/v1/episodes/estimate',{method:'POST',body:spec,signal});}
 createEpisode(spec,idem=key(),signal){return this.request('/v1/episodes',{method:'POST',body:{...spec,idempotency_key:idem},signal});}
 episodeControl(e,action,signal){if(!['cancel','resume'].includes(action))throw Error('Invalid episode action');return this.request('/v1/episodes/'+id(e)+'/'+action,{method:'POST',body:{},signal});}
 episode(e,signal){return this.request('/v1/episodes/'+id(e),{signal});}
 manifest(e,signal){return this.request('/v1/episodes/'+id(e)+'/manifest',{signal});}
 transcriptReuse(e,segment=0,signal){if(!Number.isSafeInteger(segment)||segment<0)throw Error('Invalid transcript segment');return this.request('/v1/episodes/'+id(e)+'/transcript?cursor='+segment+'&reuse_check=true',{signal});}
 transcript(e,cursor=0,signal){if(!Number.isSafeInteger(cursor)||cursor<0)throw Error('Invalid cursor');return this.request('/v1/episodes/'+id(e)+'/transcript?cursor='+cursor+'&limit=4',{signal});}
 result(j,signal){return this.request('/v1/jobs/'+id(j,'uuid')+'/artifacts/result',{signal});}
 async playback(path,signal){if(!artifactPath(path))throw Error('Invalid artifact reference');const v=await this.request('/gateway/playback-ticket',{method:'POST',body:{path},signal});const u=new URL(v.url);if(u.origin!==GATEWAY||u.pathname!=='/gateway/playback'||!u.searchParams.get('ticket')||u.username||u.password||u.hash||v.range_supported!==true)throw Error('Invalid playback ticket');return {url:u.href,expires_at:v.expires_at};}
 uploadStatus(uploadId,signal){return this.request('/v1/media/uploads/'+id(uploadId,'uuid'),{signal});}
 async beginUpload(file,signal,onHashProgress,onPhase=()=>{}){if(!Number.isSafeInteger(file.size)||file.size<1)throw Error('Choose a nonempty file');const sha256=await hashFile(file,{signal,onProgress:onHashProgress});onPhase('opening');const v=await this.request('/v1/media/uploads',{method:'POST',body:{bytes:file.size,sha256},signal});return {...v,expected_sha256:sha256};}
 async upload(file,uploadId,{signal,onProgress=()=>{},onHashProgress=()=>{},onPhase=()=>{},onWait=()=>{},expectedSha256}={}){
  const u=await this.uploadStatus(uploadId,signal);if(u.bytes!==file.size||!['uploading','complete'].includes(u.status)||!Array.isArray(u.parts))throw Error('Upload is not resumable for this file size.');
  if(!expectedSha256)onPhase('checking');const sha256=expectedSha256??await hashFile(file,{signal,onProgress:onHashProgress});if(!/^[a-f0-9]{64}$/.test(sha256)||u.integrity?.expected_sha256!==sha256)throw Error('Recording digest does not match the original upload. Select the identical file.');
  if(u.status==='complete'){if(u.id!==uploadId||!u.revision||!u.object_key||u.integrity?.sha256!==sha256||!u.integrity?.verified_at)throw Error('Backend integrity receipt missing');onProgress(file.size,file.size);return {id:u.id,bytes:u.bytes,key:u.object_key,revision:u.revision,sha256};}
  const count=Math.ceil(file.size/partSize),done=new Map();for(const p of u.parts){if(!Number.isInteger(p.partNumber)||p.partNumber<1||p.partNumber>count||p.bytes!==Math.min(partSize,file.size-(p.partNumber-1)*partSize))throw Error('Unexpected stored part');done.set(p.partNumber,p.bytes);}
  let sent=[...done.values()].reduce((a,b)=>a+b,0);onPhase('uploading');onProgress(sent,file.size);
  for(let n=1;n<=count;n++){signal?.throwIfAborted();if(done.has(n))continue;const blob=file.slice((n-1)*partSize,Math.min(n*partSize,file.size));
   let uploaded=false;
   for(let attempt=0;attempt<3&&!uploaded;attempt++){
    signal?.throwIfAborted();let ticket;
    try{ticket=await this.request('/gateway/upload-ticket',{method:'POST',body:{upload_id:uploadId,part_number:n},signal});}
    catch(e){if(e.status!==429||e.code!=='RATE_LIMITED'||attempt===2)throw e;const ms=retryDelay(e,this.now());if(ms>120000)throw e;onWait('Upload rate limit — retrying in '+Math.ceil(ms/1000)+'s');await this.wait(ms,signal);onPhase('uploading');continue;}
    const url=BACKEND+'/v1/media/uploads/'+uploadId+'/parts/'+n;
    if(ticket.url!==url||ticket.method!=='PUT'||typeof ticket.authorization!=='string'||!ticket.authorization.startsWith('Bearer ')||ticket.expected_bytes!==blob.size)throw Error('Invalid upload authorization');
    let response;try{response=await this.fetcher(url,{method:'PUT',headers:{authorization:ticket.authorization,'content-type':'application/octet-stream'},body:blob,credentials:'omit',redirect:'error',signal});}
    catch(e){signal?.throwIfAborted();if(attempt===2)throw new GatewayError(502,'PART_NETWORK','Connection interrupted. Resume to continue from the saved parts.');onWait('Connection interrupted — retrying this part');await this.wait(1000*(attempt+1),signal);onPhase('uploading');continue;}
    if(response.ok){await response.body?.cancel().catch(()=>{});uploaded=true;break;}
    const s=response.status;await response.body?.cancel().catch(()=>{});
    if([401,408,429,500,502,503,504].includes(s)&&attempt<2){const ms=s===429?retryDelay({retryAfter:response.headers.get('retry-after')},this.now()):1000*(attempt+1);if(ms<=120000){onWait(s===401?'Refreshing upload permission…':'Transfer interrupted — retrying this part');await this.wait(ms,signal);onPhase('uploading');continue;}}
    // Part-scoped 401 is not a gateway login failure; preserve the upload and its receipts.
    throw new GatewayError(502,'PART_FAILED','Recording transfer failed (HTTP '+s+'). Resume to continue from the saved parts.');
   }
   if(!uploaded)throw Error('Recording transfer interrupted. Resume to continue.');sent+=blob.size;onProgress(sent,file.size);
  }
  onPhase('verifying');const v=await this.request('/v1/media/uploads/'+uploadId+'/complete',{method:'POST',body:{},signal});
  const sha=v.sha256??v.integrity?.sha256;if(v.id!==uploadId||v.bytes!==file.size||!v.revision||!v.key||sha!==sha256||!(v.readback_verified===true||v.integrity?.verified_at))throw Error('Backend integrity receipt missing');return {...v,sha256:sha};
 }
 abortUpload(u,signal){return this.request('/v1/media/uploads/'+id(u,'uuid')+'/abort',{method:'POST',body:{},signal});}
}
export const terminal=s=>['succeeded','partial','failed','cancelled','paused'].includes(s);
export async function poll(read,{signal,onUpdate=()=>{},interval=4000,limit=120,wait=waitFor,maxWaitMs=1800000,now=()=>Date.now()}={}){
 const deadline=now()+maxWaitMs;let failures=0,steady=0,last='';
 for(let n=0;n<limit&&now()<deadline;n++){signal?.throwIfAborted();let v,delay;try{v=await read(signal);failures=0;}catch(e){if(e.name==='AbortError'||signal?.aborted)throw e;if(!([429,502,503,504].includes(e.status)||e.name==='TypeError')||++failures>4||n===limit-1)throw e;delay=e.status===429||e.status===503?retryDelay(e,now()):Math.max(interval,1000*failures);if(delay>120000||now()+delay>=deadline)throw e;await wait(delay,signal);continue;}onUpdate(v);if(terminal(v.status))return v;if(n===limit-1)break;const signature=JSON.stringify([v.status,v.progress??null,v.clips??null]);steady=signature===last?steady+1:0;last=signature;delay=Math.min(30000,interval*1.5**steady);if(now()+delay>=deadline)break;await wait(delay,signal);}
 throw Error('Monitoring paused. Reopen the job to check its current status.');
}
