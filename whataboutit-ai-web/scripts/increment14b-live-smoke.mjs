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
let embeddingsReady=false;
try{
 const client=new VerifiedHttp({origin:'https://api.cloudflare.com',header:'authorization',credential:cfg.token,timeoutMs:30000});
 const schema=await client.json('/client/v4/accounts/'+cfg.accountId+'/ai/models/schema?model='+encodeURIComponent(EMBEDDING_MODEL),'GET',sig());
 if(schema?.success!==true)throw Error('schema unavailable');record('Embedding model schema','PASS');
 const port=managedEmbeddings(cfg);const [camera,audio,query]=await port.embed(['Keep cameras stationary with consistent framing.','Reduce microphone hum and background noise.','Avoid panning and zooming.'],sig());
 embeddingsReady=camera.length===EMBEDDING_DIMENSION&&cosine(query,camera)>cosine(query,audio);record('Live semantic embedding dimensions and relevance',embeddingsReady?'PASS':'FAIL');
}catch{record('Live semantic embedding preflight','FAIL');}
if(embeddingsReady){let s;try{
 const handler=livePreview({enabled:true,sessionFactory:()=>new LiveChatSession(new ManagedQwen(cfg),managedEmbeddings(cfg))});
 s=http.createServer(async(req,res)=>{if(!await handler(req,res))res.writeHead(404).end();});s.listen(0,'127.0.0.1');await once(s,'listening');const origin='http://127.0.0.1:'+s.address().port;
 const status=await fetch(origin+'/api/live/status');const cookie=status.headers.get('set-cookie')?.split(';')[0];if(!cookie)throw Error('preview unavailable');
 const response=await fetch(origin+'/api/live/chat',{method:'POST',headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify({chatId:'ci-fixture',text:'According to the synthetic camera policy, should the camera move? Cite the supplied exact source ID.'}),signal:AbortSignal.timeout(120000)});
 const events=(await response.text()).trim().split('\n').map(JSON.parse);const final=events.at(-1);const ok=response.ok&&events.slice(0,3).map(e=>e.phase).join(',')==='planning,retrieving,reasoning'&&final.kind==='complete'&&final.execution==='none'&&final.mode==='managed-model'&&final.retrieval==='hybrid'&&final.citations.some(c=>c.sourceId==='fixture-camera')&&/stationary|minimal movement|not move|keep.*still/i.test(final.text);record('Live loopback Qwen planning, semantic retrieval and grounded answer',ok?'PASS':'FAIL');
 }catch{record('Live loopback Qwen planning, semantic retrieval and grounded answer','FAIL');}finally{if(s){s.closeAllConnections();await new Promise(resolve=>s.close(resolve));}}}else record('Live loopback Qwen planning, semantic retrieval and grounded answer','BLOCKED');
try{
 // Administrative metadata preflight only: no actual media or transcript objects read. Never send real metadata to Qwen.
 const client=new VerifiedHttp({origin:'https://api.cloudflare.com',header:'authorization',credential:cfg.token});
 const root='/client/v4/accounts/'+cfg.accountId+'/r2/buckets/whataboutit-collab-media/objects';
 const data=await client.json(root+'?prefix=episode-index%2F&per_page=100','GET',sig());if(data?.success!==true||!Array.isArray(data.result))throw Error('invalid catalog');
 const available=data.result.flatMap(o=>{const m=typeof o?.key==='string'?/^episode-index\/([A-Za-z0-9_-]{1,128})\.json$/.exec(o.key):null;return m?[m[1]]:[];});
 record('Studio R2 episode index metadata listing','PASS');console.log('Published episode index entries on returned page: '+available.length);console.log('Index page truncated: '+String(data.result_info?.is_truncated===true));
 if(available.length){const reader=new StudioR2Metadata(cfg,[{projectId:'metadata-preflight',episodeId:available[0]}]);const list=await reader.list(sig());if(list.projects.length!==1)throw Error('catalog changed');const manifest=await reader.discover('metadata-preflight',sig());record('Studio published manifest reference validation','PASS');console.log('Selected manifest has original recording references: '+String(manifest.coverage.originals>0));console.log('Selected manifest has review proxies: '+String(manifest.coverage.proxies>0));}
 else record('Studio published manifest reference validation','BLOCKED');
}catch{record('Studio R2 metadata access or validation','FAIL');}
console.log('No original media, private titles, object keys, account IDs, model outputs or credentials published. No deployment or job execution.');
if(checks.some(([,v])=>v!=='PASS'))process.exitCode=1;
