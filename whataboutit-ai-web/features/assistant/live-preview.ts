import type {LiveEvent} from '../../contracts/live-preview.js';
/** Browser adapter calls only the local same-origin preview. It never receives an account token. */
export async function availableLivePreview(){try{const r=await fetch('/api/live/status',{cache:'no-store',credentials:'same-origin'});const v=await r.json();return r.ok&&v.enabled===true&&v.mode==='synthetic-input-live-model'&&v.media===false;}catch{return false;}}
export async function livePreviewChat(chatId:string,text:string,signal:AbortSignal,onProgress:(phase:string)=>void):Promise<Extract<LiveEvent,{kind:'complete'}>>{
 const response=await fetch('/api/live/chat',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({chatId,text}),signal,redirect:'error'});
 if(!response.ok||!response.headers.get('content-type')?.startsWith('application/x-ndjson')||!response.body)throw Error('Live preview unavailable');
 const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let buffer='',size=0,phase=0,final:Extract<LiveEvent,{kind:'complete'}>|undefined;const expected=['planning','retrieving','reasoning'];
 try{for(;;){const part=await reader.read();if(part.done)break;signal.throwIfAborted();size+=part.value.length;if(size>100000)throw Error('Live response too large');buffer+=decoder.decode(part.value,{stream:true});let at:number;while((at=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,at);buffer=buffer.slice(at+1);const e=JSON.parse(line);if(final)throw Error('Event after completion');if(e.kind==='progress'&&e.phase===expected[phase]){phase++;onProgress(e.phase);}else if(e.kind==='complete'&&phase===3&&e.mode==='managed-model'&&e.execution==='none'&&typeof e.text==='string'&&e.text.length>0&&e.text.length<=7000&&Array.isArray(e.skills)&&Array.isArray(e.citations)&&['hybrid','lexical'].includes(e.retrieval)){final=e;}else throw Error('Invalid or failed live response');}}
 buffer+=decoder.decode();signal.throwIfAborted();if(buffer||!final)throw Error('Incomplete live response');return final;
 }finally{await reader.cancel().catch(()=>undefined);reader.releaseLock();}
}
