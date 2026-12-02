/** Server-only HTTP transport. Only trusted configuration supplies the origin and routes. */
export interface HttpOptions {origin:string;header:'authorization'|'x-whataboutit-key';credential:string;timeoutMs?:number;loopbackTest?:boolean;fetcher?:typeof fetch}
export class VerifiedHttp {
 private readonly origin:string; private readonly fetcher:typeof fetch; private readonly credential:string; private readonly header:HttpOptions['header']; private readonly timeout:number;
 constructor(options:HttpOptions){
  if(typeof window!=='undefined')throw Error('Server-only transport');
  const u=new URL(options.origin);const local=options.loopbackTest===true&&u.protocol==='http:'&&['127.0.0.1','[::1]'].includes(u.hostname);
  if((u.protocol!=='https:'&&!local)||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('Invalid service origin');
  if(!['authorization','x-whataboutit-key'].includes(options.header)||!options.credential.trim()||/[\r\n]/.test(options.credential))throw Error('Missing service authorization');
  this.origin=u.origin;this.header=options.header;this.credential=options.credential;this.fetcher=options.fetcher??fetch;this.timeout=options.timeoutMs??15000;
  if(!Number.isInteger(this.timeout)||this.timeout<1||this.timeout>60000)throw Error('Invalid timeout');
 }
 async request(route:string,method:'GET'|'HEAD'|'POST',signal:AbortSignal,body?:unknown):Promise<Response>{
  if(!route.startsWith('/')||route.startsWith('//')||route.includes('\\')||route.includes('#')||/[\x00-\x20]/.test(route)||route.split('?')[0].split('/').some(x=>x==='.'||x==='..'||/%2e/i.test(x)))throw Error('Invalid service route');
  const url=new URL(route,this.origin);if(url.origin!==this.origin)throw Error('Service origin mismatch');signal.throwIfAborted();
  const headers=new Headers({accept:'application/json',[this.header]:this.header==='authorization'?`Bearer ${this.credential}`:this.credential});if(body!==undefined){if(method!=='POST')throw Error('Unexpected request body');headers.set('content-type','application/json');}
  const payload=body===undefined?undefined:JSON.stringify(body);if(payload&&payload.length>2_000_000)throw Error('Request exceeds budget');
  const response=await this.fetcher(url,{method,headers,body:payload,redirect:'error',cache:'no-store',signal:AbortSignal.any([signal,AbortSignal.timeout(this.timeout)])});
  if(!response.ok){await response.body?.cancel().catch(()=>undefined);throw Error(`Service HTTP ${response.status}`);}return response;
 }
 async json(route:string,method:'GET'|'POST',signal:AbortSignal,body?:unknown):Promise<unknown>{
  const response=await this.request(route,method,signal,body);const reader=response.body?.getReader();if(!reader)throw Error('Missing JSON response');const chunks:Uint8Array[]=[];let size=0;
  try{if(!response.headers.get('content-type')?.toLowerCase().includes('application/json'))throw Error('Unexpected response type');while(true){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>8_000_000)throw Error('Response exceeds budget');chunks.push(part.value);}signal.throwIfAborted();const bytes=new Uint8Array(size);let at=0;for(const part of chunks){bytes.set(part,at);at+=part.length;}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}finally{await reader.cancel().catch(()=>undefined);reader.releaseLock();}
 }
}
