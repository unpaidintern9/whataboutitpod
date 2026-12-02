import type {ProductionDecision} from '../../contracts/project.js';
import type {MediaArtifact,MediaSnapshot,UploadSession} from '../../contracts/media.js';
import type {StudioState} from '../studio/store.js';
import {approvedDecision} from '../../engine/project/records.js';
import {validateUpload} from './uploads.js';
export const mediaKey='whataboutit.synthetic.media.v1';
const id=(v:unknown)=>typeof v==='string'&&/^[\w-]{1,128}$/.test(v);
const text=(v:unknown,max:number)=>typeof v==='string'&&!!v.trim()&&v.length<=max;
const int=(v:unknown)=>Number.isInteger(v)&&Number(v)>0&&Number(v)<=10000;
const exact=(v:object,keys:string[])=>Object.keys(v).every(k=>keys.includes(k));
export function validateArtifacts(values:MediaArtifact[],uploads:UploadSession[],studio:StudioState):MediaArtifact[]{
 if(!Array.isArray(values)||values.length>200||new Set(values.map(a=>a.id)).size!==values.length)throw Error('Invalid media library');
 return values.map(a=>{const ep=studio.episodes.find(e=>e.id===a.project),source=uploads.find(u=>u.id===a.sourceId&&u.project===a.project&&u.state==='complete'),clip=studio.clips.find(c=>c.id===a.clipId&&c.episodeId===a.project);if(!a||!exact(a,['id','project','kind','title','sourceId','clipId','interval','revisions'])||!id(a.id)||!ep||!source||!text(a.title,200)||!['source-preview','clip-preview'].includes(a.kind)||!Array.isArray(a.revisions)||!a.revisions.length||a.revisions.length>100)throw Error('Invalid artifact or source relationship');
 if(a.kind==='clip-preview'){if(!clip||!a.interval||a.interval.start!==clip.start||a.interval.end!==clip.end||!exact(a.interval,['start','end']))throw Error('Invalid clip relationship');}else if(a.clipId!==undefined||a.interval!==undefined)throw Error('Unexpected interval');
 for(const [i,r] of a.revisions.entries()){if(!r||!exact(r,['revision','state','note','createdAt','profileRevision','previousState'])||r.revision!==i+1||!['review','approved','superseded'].includes(r.state)||i<a.revisions.length-1&&(r.state!=='superseded'||!['review','approved'].includes(r.previousState??''))||i===a.revisions.length-1&&(r.state==='superseded'||r.previousState!==undefined)||!text(r.note,1000)||typeof r.createdAt!=='string'||!Number.isFinite(Date.parse(r.createdAt)))throw Error('Invalid artifact revision');if(r.profileRevision!==undefined&&(!int(r.profileRevision)||!studio.projects?.find(p=>p.episodeId===a.project)?.decisions.some(d=>d.revision===r.profileRevision&&['approved','revoked'].includes(d.state))))throw Error('Unknown historical production profile');}
 return structuredClone(a);});
}
export function restoreMedia(raw:string,owner:string,studio:StudioState):MediaSnapshot{if(raw.length>2_000_000)throw Error('Media snapshot too large');const v=JSON.parse(raw) as MediaSnapshot;if(v.version!==1||v.owner!==owner||!exact(v,['version','owner','uploads','artifacts'])||!Array.isArray(v.uploads)||v.uploads.length>100||new Set(v.uploads.map(u=>u.id)).size!==v.uploads.length)throw Error('Invalid media snapshot');const uploads=v.uploads.map(u=>validateUpload(u,new Set(studio.episodes.map(e=>e.id))));return {version:1,owner,uploads,artifacts:validateArtifacts(v.artifacts,uploads,studio)};}
export class MediaLibrary {
 private items:MediaArtifact[]=[];
 constructor(private studio:()=>StudioState,private uploads:()=>UploadSession[],private makeId:()=>string,private clock=()=>new Date().toISOString(),private decision:(project:string)=>ProductionDecision|undefined=(project)=>approvedDecision(this.studio().projects?.find(p=>p.episodeId===project))){}
 snapshot(){return structuredClone(this.items);}
 restore(items:MediaArtifact[]){this.items=validateArtifacts(items,this.uploads(),this.studio());}
 list(project?:string){return this.snapshot().filter(a=>!project||a.project===project);}
 private edit(project:string,id:string,revision:number,fn:(a:MediaArtifact)=>void){const next=this.snapshot(),a=next.find(x=>x.project===project&&x.id===id);if(!a||a.revisions.at(-1)?.revision!==revision)throw Error('Artifact unavailable or superseded');fn(a);this.restore(next);}
 create(project:string,sourceId:string,title:string,clipId?:string){const state=this.studio(),clip=state.clips.find(c=>c.id===clipId&&c.episodeId===project),decision=this.decision(project);const id=this.makeId();const a:MediaArtifact={id,project,sourceId,title:title.trim(),kind:clipId?'clip-preview':'source-preview',...(clipId?{clipId,interval:clip?{start:clip.start,end:clip.end}:undefined}:{}),revisions:[{revision:1,state:'review',profileRevision:decision?.revision,note:'Synthetic review metadata; no generated media',createdAt:this.clock()}]};this.restore([...this.items,a]);return id;}
 approve(project:string,id:string,revision:number){this.edit(project,id,revision,a=>{const r=a.revisions.at(-1)!;if(r.state!=='review')throw Error('Artifact not awaiting review');const current=this.decision(project)?.revision;if(current!==r.profileRevision)throw Error('Production profile changed; revise before approval');r.state='approved';});}
 revise(project:string,id:string,revision:number,note:string){this.edit(project,id,revision,a=>{const previous=a.revisions.at(-1)!;previous.previousState=previous.state as 'review'|'approved';previous.state='superseded';const current=this.decision(project)?.revision;a.revisions.push({revision:revision+1,state:'review',profileRevision:current,note:note.trim(),createdAt:this.clock()});});}
 removeClip(clipId:string){this.items=this.items.filter(a=>a.clipId!==clipId);}
 clear(){this.items=[];}
}
