const status=document.getElementById('status'),prompt=document.getElementById('prompt'),send=document.getElementById('send'),stop=document.getElementById('stop'),answer=document.getElementById('answer');
let active,available=false;
function controls(busy){prompt.disabled=!available||busy;send.disabled=!available||busy;stop.disabled=!busy;}
try{const res=await fetch('/api/private/status',{credentials:'same-origin',cache:'no-store',redirect:'error'});if(!res.ok)throw Error();const data=await res.json();available=data.enabled===true&&data.mode==='private-chat';status.textContent=available?'Authorized private chat preview':'Private chat unavailable';}catch{status.textContent='Private chat unavailable or access denied.';}controls(false);
stop.addEventListener('click',()=>active?.abort());
document.getElementById('chat').addEventListener('submit',async e=>{
 e.preventDefault();if(!available||active)return;const text=prompt.value.trim();if(!text||text.length>2000)return;
 const controller=new AbortController();active=controller;controls(true);answer.textContent='';status.textContent='Connecting to live model…';
 let reader;
 try{
  const res=await fetch('/api/private/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text}),credentials:'same-origin',cache:'no-store',redirect:'error',signal:controller.signal});
  if(!res.ok||!res.headers.get('content-type')?.includes('text/event-stream')||!res.body)throw Error('Live response unavailable');
  reader=res.body.getReader();const decoder=new TextDecoder('utf-8',{fatal:true});let buffer='',output='',done=false;
  const consume=frame=>{
   const data=frame.split(/\r?\n/).filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trimStart()).join('\n');
   if(!data)return;if(data==='[DONE]'){done=true;return;}const value=JSON.parse(data);
   if(value.error)throw Error('Live model failed');
   const chunk=typeof value.response==='string'?value.response:value.choices?.[0]?.delta?.content;
   if(typeof chunk==='string'){output+=chunk;if(output.length>32000)throw Error('Response too large');answer.textContent=output;status.textContent='Receiving live response…';}
  };
  while(!done){const part=await reader.read();buffer+=decoder.decode(part.value??new Uint8Array(),{stream:!part.done});if(buffer.length>128000)throw Error('Invalid stream');let boundary;
   while((boundary=/\r?\n\r?\n/.exec(buffer))&&!done){consume(buffer.slice(0,boundary.index));buffer=buffer.slice(boundary.index+boundary[0].length);}
   if(part.done){if(buffer.trim())consume(buffer);break;}
  }
  if(!done||!output)throw Error('Stream incomplete');prompt.value='';status.textContent='Live response complete. Not saved.';
 }catch{answer.textContent='';status.textContent=controller.signal.aborted?'Response stopped.':'Live response failed. No synthetic answer substituted.';}
 finally{await reader?.cancel().catch(()=>{});active=undefined;controls(false);}
});
