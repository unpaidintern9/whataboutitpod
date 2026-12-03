import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pinSource,previewWindow,operationAllowed,operationBudget,buildStudioEpisode,chooseThumbnail} from '../features/live/studio-production.mjs';
import {Gateway,GATEWAY} from '../features/live/gateway.mjs';
const row={studio_episode_id:'2026-12-02-fixture'};
const track=(kind,id)=>({asset_id:id,relative_path:id,kind,present:true,bytes:100,sha256:'f'.repeat(64),revision:'revision-'+id,mime:kind==='audio'?'audio/flac':'video/webm'});
const receipt=(t,key,integrity='sha256_readback_verified')=>({studio_episode_id:row.studio_episode_id,asset_id:t.asset_id,studio_source_id:key.repeat(32),bytes:t.bytes,sha256:t.sha256,revision:t.revision,integrity});
const mic=track('audio','mic'),cam=track('video','cam');
test('pinSource rejects changed identity, revision, size and hash, and requires full readback for processing',()=>{
 const r=receipt(mic,'a');assert.deepEqual(pinSource(row,mic,r,{verified:true}),{binding:'studio',key:'a'.repeat(32),revision:mic.revision});
 for(const mismatch of [{studio_episode_id:'foreign'},{asset_id:'other'},{bytes:99},{revision:'old'},{sha256:'0'.repeat(64)},{studio_source_id:'../source'}])assert.throws(()=>pinSource(row,mic,{...r,...mismatch}));
 assert.throws(()=>pinSource(row,mic,receipt(mic,'a','manifest_bound'),{verified:true}));
 assert.equal(pinSource(row,mic,receipt(mic,'a','manifest_bound')).binding,'studio');
});
test('exact audio window uses safe 90kHz timestamps and never exceeds inline profile',()=>{
 assert.deepEqual(previewWindow(12.5,8),{start_ticks:1125000,duration_ticks:720000});
 for(const pair of [[-1,8],[0,0],[0,10.1],[Infinity,1],[0,NaN],[1e14,1]])assert.throws(()=>previewWindow(...pair));
 assert.throws(()=>previewWindow(0,8,5));
});
test('trial admission never grants unlisted full episode or expired access',()=>{
 const caps={processing_window_open:true},policy={owner_trial:{state:'approved',expires_at:'2099-01-01T00:00:00Z',limits:{operations:['transcription'],per_job_usd:.25}}};
 assert.equal(operationAllowed(caps,policy,'transcription'),true);assert.equal(operationAllowed(caps,policy,'episode'),false);assert.equal(operationAllowed({processing_window_open:false},policy,'transcription'),false);assert.equal(operationAllowed(caps,{owner_trial:{...policy.owner_trial,expires_at:'2000-01-01'}},'transcription'),false);
 assert.equal(operationAllowed(caps,{engineering_available:true},'episode'),true);assert.equal(operationBudget(policy),.25);
});
test('full episode estimate preserves explicit selected original tracks and offsets; submission requires verification',()=>{
 const chosen=[{track:mic,receipt:receipt(mic,'a','manifest_bound'),offset:0},{track:cam,receipt:receipt(cam,'b'),offset:0.25}];
 const opts={seconds:3600,budget:4,segmentLimit:720};
 const s=buildStudioEpisode(row,chosen,opts);
 assert.equal(s.duration_ticks,324000000);assert.equal(s.processing_budget.max_segment_executions,60);assert.equal(s.tracks[1].offset_ticks,22500);assert.equal(s.tracks[1].source.binding,'studio');
 assert.throws(()=>buildStudioEpisode(row,chosen,{...opts,verified:true}));chosen[0].receipt=receipt(mic,'a');assert.deepEqual(buildStudioEpisode(row,chosen,{...opts,verified:true}),s);
 assert.throws(()=>buildStudioEpisode(row,[chosen[0]],opts));assert.throws(()=>buildStudioEpisode(row,[...chosen,chosen[0]],opts));assert.throws(()=>buildStudioEpisode(row,chosen,{...opts,segmentLimit:59}));assert.throws(()=>buildStudioEpisode(row,chosen,{...opts,budget:5.01}));
});
test('thumbnail chooses only an available video review proxy, preferring program review',()=>{
 const review={...cam,kind:'review',relative_path:'Session/Proxies/camera-review.mp4'},program={...review,relative_path:'Session/Proxies/program-review.mp4'};
 assert.equal(chooseThumbnail([mic,cam]),null);assert.equal(chooseThumbnail([review,program]),program);assert.equal(chooseThumbnail([review,{...program,present:false}]),review);
});
test('direct preview binds source, exact time range and idempotency header to supported gateway operation',async()=>{
 const calls=[],fetcher=async(url,opts)=>{calls.push({url,opts});return Response.json(url.endsWith('/auth/session')?{access_token:'fixture',token_expires_at:9999999999}:{id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',status:'queued'});};
 const api=new Gateway(fetcher);await api.login('fixture');await api.studioAudioJob('transcription','a'.repeat(32),22500,720000,'same-preview');
 const c=calls.at(-1);assert.equal(c.url,GATEWAY+'/v1/transcriptions');assert.equal(c.opts.headers['idempotency-key'],'same-preview');assert.deepEqual(JSON.parse(c.opts.body),{studio_source_id:'a'.repeat(32),start_ticks:22500,duration_ticks:720000});
 assert.throws(()=>api.studioAudioJob('video-analysis','a'.repeat(32),0,1));assert.throws(()=>api.studioAudioJob('transcription','a'.repeat(32),0,900001));assert.throws(()=>api.studioAudioJob('transcription','../source',0,1));
});
