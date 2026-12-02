import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {createPrivateChat} from '../server/private-chat.mjs';
const issuer='https://example.cloudflareaccess.com',origin='https://ai.example.com',aud='fixture-aud';
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const jwk={...publicKey.export({format:'jwk'}),kid:'fixture',alg:'RS256'};
const now=1700000000000;
const env={WAI_PRIVATE_CHAT_ENABLED:'1',WAI_ACCESS_ISSUER:issuer,WAI_ACCESS_AUDIENCE:aud,WAI_APP_ORIGIN:origin,WAI_ALLOWED_EMAILS:'fixture@example.com',CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),CLOUDFLARE_API_TOKEN:'fixture-not-a-secret'};
const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
function token(change={},header={}){
 const h=enc({alg:'RS256',kid:'fixture',...header}),p=enc({iss:issuer,aud:[aud],sub:'fixture-user',email:'fixture@example.com',exp:now/1000+100,...change});
 return h+'.'+p+'.'+sign('RSA-SHA256',Buffer.from(h+'.'+p),privateKey).toString('base64url');
}
function fixture(options={}){
 const calls=[];const handler=createPrivateChat({env:{...env,...options.env},now:()=>now,fetcher:async(url,opts)=>{
  calls.push({url,opts});if(url===issuer+'/cdn-cgi/access/certs')return Response.json({keys:[jwk]});
  return options.response?.()??new Response('data: {"response":"hello"}\n\ndata: [DONE]\n\n',{headers:{'content-type':'text/event-stream'}});
 }});return {handler,calls};
}
const request=(path='/api/private/status',jwt=token(),options={})=>new Request(origin+path,{...options,headers:{...(jwt?{'cf-access-jwt-assertion':jwt}:{}),...options.headers}});
const chat=(jwt=token(),body={text:'hello'},site=origin)=>request('/api/private/chat',jwt,{method:'POST',headers:{origin:site,'content-type':'application/json'},body:JSON.stringify(body)});
test('disabled and incomplete configuration fail closed',async()=>{
 for(const e of [{WAI_PRIVATE_CHAT_ENABLED:'0'},{WAI_ACCESS_AUDIENCE:''},{WAI_ALLOWED_EMAILS:''}]){const {handler,calls}=fixture({env:e});assert.equal((await handler(request())).status,503);assert.equal(calls.length,0);}
});
test('reject missing, expired, wrong audience, issuer, email, future nbf, algorithm and forged signature',async()=>{
 const {handler}=fixture();const good=token();const bad=good.split('.');bad[2]=(bad[2][0]==='a'?'b':'a')+bad[2].slice(1);
 for(const jwt of ['',token({exp:now/1000}),token({aud:['wrong']}),token({iss:'https://wrong.cloudflareaccess.com'}),token({email:'other@example.com'}),token({nbf:now/1000+1}),token({},{alg:'none'}),bad.join('.')])assert.equal((await handler(request('/api/private/status',jwt))).status,403);
});
test('signed and authorized status reports no media or persistence',async()=>{
 const {handler,calls}=fixture();const res=await handler(request());assert.equal(res.status,200);assert.deepEqual(await res.json(),{enabled:true,mode:'private-chat',media:false,persistence:false});assert.equal(calls.length,1);
});
test('wrong origin, unknown input and oversized text never reach inference',async()=>{
 const {handler,calls}=fixture();assert.equal((await handler(chat(token(),{text:'hello'},'https://evil.example'))).status,403);assert.equal((await handler(chat(token(),{text:'hello',project:'x'}))).status,400);assert.equal((await handler(chat(token(),{text:'x'.repeat(2001)}))).status,400);assert.equal(calls.length,1);
});
test('authorized provider SSE forwards incrementally and exposes no credentials',async()=>{
 const {handler,calls}=fixture();const res=await handler(chat());assert.equal(res.status,200);assert.match(res.headers.get('content-type'),/event-stream/);assert.match(await res.text(),/hello/);assert.equal(calls.length,2);assert.equal(calls[1].opts.headers.authorization,'Bearer fixture-not-a-secret');assert.equal(JSON.parse(calls[1].opts.body).stream,true);assert.equal(res.headers.get('authorization'),null);
});
test('non-SSE provider errors are not replaced with synthetic answers',async()=>{
 const {handler}=fixture({response:()=>Response.json({internal:'fixture-secret'}, {status:403})});const res=await handler(chat());assert.equal(res.status,502);assert.deepEqual(await res.json(),{error:'Live model unavailable'});
});
test('one active stream per authorized subject, released after consumption',async()=>{
 let release;const {handler}=fixture({response:()=>new Response(new ReadableStream({start(c){release=()=>{c.enqueue(new TextEncoder().encode('data: [DONE]\n\n'));c.close();};}}),{headers:{'content-type':'text/event-stream'}})});
 const first=await handler(chat());assert.equal(first.status,200);assert.equal((await handler(chat())).status,429);release();await first.text();const next=await handler(chat());assert.equal(next.status,200);release();await next.text();
});
