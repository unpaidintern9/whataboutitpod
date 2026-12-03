// Exact Studio media references and explicit bounded production plans.
const hex=/^[a-f0-9]{32}$/,digest=/^[a-f0-9]{64}$/;
export function pinSource(row,track,receipt,{verified=false}={}){
 if(!row?.studio_episode_id||track?.present!==true||!receipt||!hex.test(receipt.studio_source_id??'')||receipt.studio_episode_id!==row.studio_episode_id||receipt.asset_id!==track.asset_id||receipt.revision!==track.revision||!digest.test(track.sha256??'')||receipt.sha256!==track.sha256||receipt.bytes!==track.bytes||!Number.isSafeInteger(receipt.bytes)||receipt.bytes<1)throw Error('Recording receipt does not match the published Studio track.');
 if(verified&&receipt.integrity!=='sha256_readback_verified')throw Error('Full SHA-256 verification is required for this recording.');
 return {binding:'studio',key:receipt.studio_source_id,revision:receipt.revision};
}
export function previewWindow(start,duration,limit=10){
 if(!Number.isFinite(start)||start<0||!Number.isFinite(duration)||duration<=0||!Number.isFinite(limit)||limit<=0||duration>Math.min(limit,10))throw Error('Choose a valid excerpt of up to '+Math.min(limit||10,10)+' seconds.');
 const start_ticks=Math.round(start*90000),duration_ticks=Math.round(duration*90000);
 if(!Number.isSafeInteger(start_ticks+duration_ticks)||duration_ticks<1||duration_ticks>900000)throw Error('Invalid source time window.');
 return {start_ticks,duration_ticks};
}
export function operationAllowed(caps,policy,operation){
 if(caps?.processing_window_open!==true||!policy)return false;
 if(policy.engineering_available===true)return true;
 const g=policy.owner_trial;return g?.state==='approved'&&Date.parse(g.expires_at)>Date.now()&&g.limits?.operations?.includes(operation)===true;
}
export function operationBudget(policy){const g=policy?.owner_trial;return policy?.engineering_available===true?5:Number.isFinite(g?.limits?.per_job_usd)?Math.min(5,g.limits.per_job_usd):0;}
export function buildStudioEpisode(row,selected,{seconds,budget,segmentLimit,verified=false}){
 if(!Number.isFinite(seconds)||seconds<=0||!Number.isSafeInteger(Math.round(seconds*90000))||!Number.isFinite(budget)||budget<=0||budget>5)throw Error('Enter a confirmed common duration and a budget of up to $5.');
 const segments=Math.ceil(seconds/60);if(!Number.isSafeInteger(segmentLimit)||segmentLimit<1||segments>segmentLimit)throw Error('Duration exceeds the current segment execution profile.');
 const seen=new Set(),tracks=selected.map(({track,receipt,offset},index)=>{if(!['audio','video'].includes(track.kind)||seen.has(track.asset_id)||!Number.isFinite(offset)||!Number.isSafeInteger(Math.round(offset*90000)))throw Error('Choose unique original microphone/camera tracks and confirmed offsets.');seen.add(track.asset_id);return {id:track.kind+'-'+(index+1),kind:track.kind,source:pinSource(row,track,receipt,{verified}),offset_ticks:Math.round(offset*90000)};});
 const audio=tracks.filter(t=>t.kind==='audio').length,video=tracks.length-audio;
 if(audio<1||audio>8||video<1||video>4)throw Error('Select 1–8 original microphones and 1–4 original cameras.');
 return {duration_ticks:Math.round(seconds*90000),tracks,original_media:true,editing:{mode:'preserve'},processing_budget:{max_segment_executions:segments,max_usd:budget}};
}
export function chooseThumbnail(tracks){return (tracks??[]).filter(t=>t.present===true&&String(t.mime??'').startsWith('video/')&&t.kind==='review').sort((a,b)=>Number(/program/i.test(b.relative_path??''))-Number(/program/i.test(a.relative_path??'')))[0]??null;}
// Draw one decoded frame from the signed, exact-path review proxy. No file download, persistence,
// public URL, or synthetic fallback. Disconnect and release the media on navigation or timeout.
export function drawThumbnail(url,container,{timeout=20000}={}){
 return new Promise((resolve,reject)=>{
  const v=document.createElement('video'),canvas=document.createElement('canvas');let done=false;
  const finish=(e)=>{if(done)return;done=true;clearTimeout(timer);observer.disconnect();v.onloadeddata=null;v.onerror=null;v.pause();v.removeAttribute('src');v.load();if(e)reject(e);else resolve(canvas);};
  const timer=setTimeout(()=>finish(Error('Preview frame unavailable; try again or open review playback.')),timeout);
  const observer=new MutationObserver(()=>{if(!container.isConnected)finish(new DOMException('View closed','AbortError'));});
  observer.observe(document.documentElement,{childList:true,subtree:true});
  v.crossOrigin='anonymous';v.muted=true;v.playsInline=true;v.preload='auto';
  v.onloadeddata=()=>{try{if(!container.isConnected)throw new DOMException('View closed','AbortError');if(!v.videoWidth||!v.videoHeight)throw Error('No decoded video frame');canvas.width=320;canvas.height=Math.max(1,Math.round(320*v.videoHeight/v.videoWidth));canvas.className='studio-thumbnail';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Frame from the authorized Studio review recording');const ctx=canvas.getContext('2d');ctx.drawImage(v,0,0,canvas.width,canvas.height);ctx.getImageData(0,0,1,1);finish();}catch(e){finish(e);}};
  v.onerror=()=>finish(Error('The authorized review recording could not be decoded by this browser.'));
  v.src=url;
 });
}
