import {createPublicKey, verify} from 'node:crypto';

const MODEL='@cf/qwen/qwen3.8-27b';
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const json=(status,value)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
const decode=s=>JSON.parse(Buffer.from(s,'base64url').toString('utf8'));
async function boundedJson(stream,max){
 if(!stream)throw Error('Missing body');const reader=stream.getReader();let size=0;const parts=[];
 try{while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>max)throw Error('Body too large');parts.push(Buffer.from(value));}return JSON.parse(Buffer.concat(parts).toString('utf8'));}
 finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
function config(env){
 if(env.WAI_PRIVATE_CHAT_ENABLED!=='1')return null;
 const issuer=env.WAI_ACCESS_ISSUER, audience=env.WAI_ACCESS_AUDIENCE, origin=env.WAI_APP_ORIGIN;
 const allowed=new Set((env.WAI_ALLOWED_EMAILS??'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean));
 if(!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer??'')||!audience||!allowed.size||
 !/^https:\/\/[a-z0-9.-]+$/.test(origin??'')||!/^[a-fA-F0-9]{32}$/.test(env.CLOUDFLARE_ACCOUNT_ID??'')||
 !env.CLOUDFLARE_API_TOKEN||/[\r\n]/.test(env.CLOUDFLARE_API_TOKEN))return null;
 return {issuer,audience,origin,allowed,account:env.CLOUDFLARE_ACCOUNT_ID,token:env.CLOUDFLARE_API_TOKEN};
}
/** Branch-only gateway. No browser credentials, local storage, Studio access, or media execution. */
export function createPrivateChat({env=process.env,fetcher=fetch,now=()=>Date.now()}={}){
 const cfg=config(env);let keys=[],expires=0;let refresh;
 const active=new Set();
 async function loadKeys(){
  if(!refresh)refresh=(async()=>{
   const res=await fetcher(cfg.issuer+'/cdn-cgi/access/certs',{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(5000)});
   if(!res.ok)throw Error('Key service unavailable');
   const data=await boundedJson(res.body,128000);
   if(!record(data)||!Array.isArray(data.keys)||data.keys.length>32)throw Error('Invalid key set');
   keys=data.keys;expires=now()+300000;
  })().finally(()=>{refresh=undefined;});
  return refresh;
 }
 async function authorize(req){
  const token=req.headers.get('cf-access-jwt-assertion');
  if(!token||token.length>16000||!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))throw Error('Unauthorized');
  const [h,p,s]=token.split('.'),head=decode(h),claim=decode(p);
  if(!record(head)||head.alg!=='RS256'||typeof head.kid!=='string'||!record(claim))throw Error('Unauthorized');
  const sec=Math.floor(now()/1000);
  if(claim.iss!==cfg.issuer||!Array.isArray(claim.aud)||!claim.aud.includes(cfg.audience)||
   !Number.isSafeInteger(claim.exp)||claim.exp<=sec||(claim.nbf!==undefined&&(!Number.isSafeInteger(claim.nbf)||claim.nbf>sec))||
   typeof claim.sub!=='string'||!claim.sub||typeof claim.email!=='string'||!cfg.allowed.has(claim.email.toLowerCase()))throw Error('Unauthorized');
  if(now()>=expires)await loadKeys();
  let key=keys.find(k=>record(k)&&k.kid===head.kid&&k.kty==='RSA');
  if(!key){await loadKeys();key=keys.find(k=>record(k)&&k.kid===head.kid&&k.kty==='RSA');}
  if(!key||!verify('RSA-SHA256',Buffer.from(h+'.'+p),createPublicKey({key,format:'jwk'}),Buffer.from(s,'base64url')))throw Error('Unauthorized');
  return claim.sub;
 }
 return async function handle(req){
  if(!cfg)return json(503,{error:'Private chat is not configured'});
  let subject;try{subject=await authorize(req);}catch{return json(403,{error:'Access denied'});}
  const path=new URL(req.url).pathname;
  if(path==='/api/private/status'&&req.method==='GET')return json(200,{enabled:true,mode:'private-chat',media:false,persistence:false});
  if(path!=='/api/private/chat'||req.method!=='POST')return json(404,{error:'Not found'});
  if(req.headers.get('origin')!==cfg.origin||req.headers.get('content-type')?.split(';')[0]!=='application/json')return json(403,{error:'Invalid origin or content type'});
  if(active.has(subject)||active.size>=4)return json(429,{error:'Chat already running'});
  let input;try{input=await boundedJson(req.body,12000);}catch{return json(400,{error:'Invalid request'});}
  if(!record(input)||Object.keys(input).join(',')!=='text'||typeof input.text!=='string'||!input.text.trim()||input.text.length>2000)return json(400,{error:'Invalid request'});
  if(active.has(subject)||active.size>=4)return json(429,{error:'Chat already running'});
  active.add(subject);let reader;let closed=false;const controller=new AbortController();
  const finish=()=>{if(closed)return;closed=true;active.delete(subject);controller.abort();reader?.cancel().catch(()=>{});};
  const signal=AbortSignal.any([req.signal,controller.signal,AbortSignal.timeout(60000)]);
  signal.addEventListener('abort',finish,{once:true});
  try{
   const upstream=await fetcher('https://api.cloudflare.com/client/v4/accounts/'+cfg.account+'/ai/run/'+MODEL,{
    method:'POST',headers:{authorization:'Bearer '+cfg.token,'content-type':'application/json',accept:'text/event-stream'},
    body:JSON.stringify({messages:[{role:'system',content:'You are the private WhatAboutIt assistant. You have no connected tools, recordings, memory, or project knowledge. Never claim to have processed media or accessed private data.'},{role:'user',content:input.text}],stream:true,max_tokens:512,temperature:0.2}),redirect:'error',cache:'no-store',signal});
   if(!upstream.ok||!upstream.headers.get('content-type')?.toLowerCase().includes('text/event-stream')||!upstream.body){await upstream.body?.cancel().catch(()=>{});finish();return json(502,{error:'Live model unavailable'});}
   reader=upstream.body.getReader();let size=0;
   // Forward the provider SSE as received; browser must parse data and render text, never HTML.
   const stream=new ReadableStream({async pull(out){try{const {value,done}=await reader.read();if(done){out.close();finish();return;}size+=value.byteLength;if(size>512000)throw Error('Output too large');out.enqueue(value);}catch{out.error(Error('Live stream interrupted'));finish();}},cancel(){finish();}});
   return new Response(stream,{headers:{'content-type':'text/event-stream; charset=utf-8','cache-control':'no-store, no-transform','x-content-type-options':'nosniff'}});
  }catch{finish();return json(502,{error:'Live model unavailable'});}
 };
}
