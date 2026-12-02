// Fixed synthetic inference and narrowly bounded Studio metadata preflight. Never print model responses, IDs, or raw data.
import {ManagedQwen} from '../dist/server/api/qwen.js';
import {managedEmbeddings,EMBEDDING_MODEL,EMBEDDING_DIMENSION} from '../dist/server/api/embeddings.js';
import {LiveChatSession} from '../dist/server/api/live-chat.js';
import {StudioR2Metadata} from '../dist/server/api/studio-r2.js';
import {VerifiedHttp} from '../dist/server/api/verified-http.js';
import {cosine} from '../dist/engine/rag/adapters.js';
import {livePreview} from '../server/live-preview.mjs';
import http from 'node:http';import {once} from 'node:events';
const cfg={accountId:process.env.CLOUDFLARE_ACCOUNT_ID??'',token:process.env.CLOUDFLARE_API_TOKEN??''};
const checks=[];const record=(name,value)=>{checks.push([name,value]);console.log(name+': '+value);};const sig=()=>AbortSignal.timeout(65000);
// Fixed diagnostic vocabulary only; never log exception bodies or model output.
function category(error){const m=error instanceof Error?error.message:'';if(/^Service HTTP [1-5][0-9]{2}$/.test(m))return m;for(const x of ['Invalid or out-of-scope Studio manifest','Invalid Studio asset metadata','Invalid Studio relative path','Duplicate Studio asset path','Studio asset outside episode','Manifest exceeds metadata budget','Invalid R2 catalog envelope','catalog changed','Invalid model plan envelope','Unknown, duplicate or unordered model step','Model plan is not strict JSON','Model response is not strict JSON','Invalid grounded answer','Invalid provider citation list','Unknown or stale provider citation','Invalid managed model envelope','Invalid managed model answer','Invalid embedding envelope','Embedding shape mismatch','Invalid semantic query or model revision','Provider context exceeds budget','Invalid provider context'])if(m===x)return x;if(error?.name==='TimeoutError'||error?.name==='AbortError')return 'timeout or cancellation';if(error instanceof SyntaxError)return 'invalid JSON';return 'unclassified error';}
let embeddingsReady=false;
try{
 const client=new VerifiedHttp({origin:'https://api.cloudflare.com',header:'authorization',credential:cfg.token,timeoutMs:30000});
 const schema=await client.json('/client/v4/accounts/'+cfg.accountId+'/ai/models/schema?model='+encodeURIComponent(EMBEDDING_MODEL),'GET',sig());
 if(schema?.success!==true)throw Error('schema unavailable');record('Embedding model schema','PASS');
 const port=managedEmbeddings(cfg);const [camera,audio,query]=await port.embed(['Keep cameras stationary with consistent framing.','Reduce microphone hum and background noise.','Avoid panning and zooming.'],sig());
 embeddingsReady=camera.length===EMBEDDING_DIMENSION&&cosine(query,camera)>cosine(query,audio);record('Live semantic embedding dimensions and relevance',embeddingsReady?'PASS':'FAIL');
}catch{record('Live semantic embedding preflight','FAIL');}
if(embeddingsReady){let s;try{
 const qwen=new ManagedQwen(cfg);const tracked={async propose(input,signal){try{const out=await qwen.propose(input,signal);console.log('Model planning response validated: true');return out;}catch(e){console.log('Planning diagnostic: '+category(e));throw e;}},async grounded(context,knowledge,signal){try{const out=await qwen.grounded(context,knowledge,signal);console.log('Grounded response validated: true');return out;}catch(e){console.log('Grounded diagnostic: '+category(e));throw e;}}};
 const handler=livePreview({enabled:true,sessionFactory:()=>new LiveChatSession(tracked,managedEmbeddings(cfg))});
 s=http.createServer(async(req,res)=>{if(!await handler(req,res))res.writeHead(404).end();});s.listen(0,'127.0.0.1');await once(s,'listening');const origin='http://127.0.0.1:'+s.address().port;
 const status=await fetch(origin+'/api/live/status');const cookie=status.headers.get('set-cookie')?.split(';')[0];if(!cookie)throw Error('preview unavailable');
 const response=await fetch(origin+'/api/live/chat',{method:'POST',headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify({chatId:'ci-fixture',text:'Select only the camera-director skill. According to the synthetic camera policy, should the camera move? In the answer cite the exact evidence citation ID, not sourceId.'}),signal:AbortSignal.timeout(120000)});
 const events=(await response.text()).trim().split('\n').map(JSON.parse);const final=events.at(-1);const criteria={http:response.ok,progress:events.slice(0,3).map(e=>e.phase).join(',')==='planning,retrieving,reasoning',completed:final?.kind==='complete'&&final.execution==='none'&&final.mode==='managed-model',hybrid:final?.retrieval==='hybrid',skill:final?.skills?.length===1&&final.skills[0]==='camera-director',citation:final?.citations?.some(c=>c.sourceId==='fixture-camera')===true,answer:typeof final?.text==='string'&&/stationary|minimal movement|not move|keep.*still/i.test(final.text)};console.log('Live acceptance criteria: '+JSON.stringify(criteria));console.log('Progress phase count: '+events.filter(e=>e.kind==='progress').length);record('Live loopback Qwen planning, semantic retrieval and grounded answer',Object.values(criteria).every(x=>x===true)?'PASS':'FAIL');
 }catch(e){console.log('Loopback diagnostic: '+category(e));record('Live loopback Qwen planning, semantic retrieval and grounded answer','FAIL');}finally{if(s){s.closeAllConnections();await new Promise(resolve=>s.close(resolve));}}}else record('Live loopback Qwen planning, semantic retrieval and grounded answer','BLOCKED');
try{
 // Administrative metadata preflight only: no actual media or transcript objects read. Never send real metadata to Qwen.
 const client=new VerifiedHttp({origin:'https://api.cloudflare.com',header:'authorization',credential:cfg.token});
 const root='/client/v4/accounts/'+cfg.accountId+'/r2/buckets/whataboutit-collab-media/objects';
 const data=await client.json(root+'?prefix=episode-index%2F&per_page=100','GET',sig());if(data?.success!==true||!Array.isArray(data.result))throw Error('invalid catalog');
 const available=[...data.result].sort((a,b)=>String(b?.last_modified??'').localeCompare(String(a?.last_modified??''))).flatMap(o=>{const m=typeof o?.key==='string'?/^episode-index\/([A-Za-z0-9_-]{1,128})\.json$/.exec(o.key):null;return m?[m[1]]:[];});
 record('Studio R2 episode index metadata listing','PASS');console.log('Published episode index entries on returned page: '+available.length);console.log('Index page truncated: '+String(data.result_info?.is_truncated===true));
 if(available.length){let verified=false;const failures={};for(const episodeId of available.slice(0,5)){try{const reader=new StudioR2Metadata(cfg,[{projectId:'metadata-preflight',episodeId}]);const list=await reader.list(sig());if(list.projects.length!==1)throw Error('catalog changed');const manifest=await reader.discover('metadata-preflight',sig());verified=true;console.log('Selected manifest has original recording references: '+String(manifest.coverage.originals>0));console.log('Selected manifest has review proxies: '+String(manifest.coverage.proxies>0));break;}catch(e){const k=category(e);failures[k]=(failures[k]??0)+1;}}console.log('Bounded manifest candidate failures: '+JSON.stringify(failures));record('Studio published manifest reference validation',verified?'PASS':'FAIL');}
 else record('Studio published manifest reference validation','BLOCKED');
}catch(e){console.log('Studio catalog diagnostic: '+category(e));record('Studio R2 metadata access or validation','FAIL');}
console.log('No original media, private titles, object keys, account IDs, model outputs or credentials published. No deployment or job execution.');
if(checks.some(([,v])=>v!=='PASS'))process.exitCode=1;
