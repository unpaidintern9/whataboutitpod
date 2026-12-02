import {syntheticIndexCache} from './storage/synthetic-index-cache.mjs';
import {randomBytes} from 'node:crypto';
import {ManagedQwen} from '../dist/server/api/qwen.js';
import {managedEmbeddings} from '../dist/server/api/embeddings.js';
import {LiveChatSession} from '../dist/server/api/live-chat.js';
/** Local-only, explicit synthetic test gateway. No production account credentials in the browser. */
export function livePreview({sessionFactory,enabled=false}={}){
 const sessions=new Map();const make=sessionFactory??(()=>{const config={accountId:process.env.CLOUDFLARE_ACCOUNT_ID??'',token:process.env.CLOUDFLARE_API_TOKEN??''};return new LiveChatSession(new ManagedQwen(config),process.env.WAI_LIVE_EMBEDDINGS==='1'?managedEmbeddings(config):undefined,process.env.WAI_SYNTHETIC_INDEX_CACHE?syntheticIndexCache(process.env.WAI_SYNTHETIC_INDEX_CACHE):undefined);});
 return async(req,res)=>{
  if(!['/api/live/status','/api/live/chat'].includes(req.url))return false;
  const json=(code,value)=>{res.writeHead(code,{'content-type':'application/json','cache-control':'no-store'}).end(JSON.stringify(value));return true;};
  const host=req.headers.host;const expected='127.0.0.1:'+req.socket.localPort;
  if(host!==expected||req.socket.remoteAddress!=='127.0.0.1'||req.headers['sec-fetch-site']==='cross-site')return json(403,{error:'Local origin required'});
  if(req.url==='/api/live/status'&&req.method==='GET'){
   if(!enabled)return json(200,{enabled:false});
   let id=(req.headers.cookie??'').match(/(?:^|; )wai_preview=([a-f0-9]{48})(?:;|$)/)?.[1];
   if(!id||!sessions.has(id)){if(sessions.size>=4)return json(429,{enabled:false});try{id=randomBytes(24).toString('hex');sessions.set(id,make());}catch{return json(503,{enabled:false});}}
   res.setHeader('Set-Cookie',`wai_preview=${id}; HttpOnly; SameSite=Strict; Path=/api/live`);return json(200,{enabled:true,mode:'synthetic-input-live-model',media:false});
  }
  if(req.url!=='/api/live/chat'||req.method!=='POST')return json(405,{error:'Method not allowed'});
  if(!enabled||req.headers.origin!=='http://'+expected||req.headers['content-type']!=='application/json')return json(403,{error:'Local preview authorization required'});
  const id=(req.headers.cookie??'').match(/(?:^|; )wai_preview=([a-f0-9]{48})(?:;|$)/)?.[1];const session=sessions.get(id);if(!session)return json(403,{error:'Preview session required'});
  const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),120000);res.on('close',()=>controller.abort());
  try{let size=0;const parts=[];for await(const chunk of req){size+=chunk.length;if(size>10000){return json(413,{error:'Request too large'});}parts.push(chunk);}
   const value=JSON.parse(Buffer.concat(parts).toString('utf8'));const events=session.chat(value,controller.signal);let started=false;
   for await(const event of events){if(controller.signal.aborted)break;if(!started){res.writeHead(200,{'content-type':'application/x-ndjson','cache-control':'no-store'});started=true;}res.write(JSON.stringify(event)+'\n');}
   if(!started&&!res.destroyed)return json(400,{error:'Invalid request'});if(!res.destroyed)res.end();
  }catch{if(!res.headersSent&&!res.destroyed)return json(400,{error:'Live preview failed or request invalid'});if(!res.destroyed)res.end(JSON.stringify({kind:'error',error:'Live preview failed or stopped'})+'\n');}finally{clearTimeout(timeout);}
  return true;
 };
}
