import type {ProjectRecord} from '../../contracts/project.js';
import {validateProjects} from '../../engine/project/records.js';
import {branchMessages} from '../assistant/conversation.js';
import {reviseWorkflow,type WorkflowRevision} from './workflows.js';
import type {Citation} from '../../contracts/rag.js';
export interface Message {role:'user'|'assistant';text:string;skill?:string;citations?:Citation[]}
export interface Conversation {id:string;title:string;messages:Message[];project?:string}
export interface Episode {id:string;title:string;transcript:string;duration:number}
export interface Clip {id:string;episodeId:string;title:string;start:number;end:number}
export type Workflow=WorkflowRevision;
export interface StudioState {projects?:ProjectRecord[];conversations:Conversation[];episodes:Episode[];clips:Clip[];workflows:Workflow[];caption:{foreground:string;background:string;size:number}}
export const emptyState=():StudioState=>({conversations:[],episodes:[],clips:[],workflows:[],caption:{foreground:'#fff5f7',background:'#190b18',size:32}});
const bounded=(value:string,max=200)=>{const t=value.trim();if(!t||t.length>max)throw Error(`Enter 1–${max} characters`);return t;};
export class StudioStore {
 private state=emptyState();constructor(private id:()=>string){}
 /** Internal synthetic snapshot loader; caller validates all references first. */
 restoreValidated(state:StudioState){this.state=structuredClone(state);}
 setProjects(records:ProjectRecord[]){this.state.projects=validateProjects(records,this.state.episodes);}
 snapshot(){return structuredClone(this.state)}
 createChat(project?:string){if(project&&!this.state.episodes.some(e=>e.id===project))throw Error('Unknown episode');const chat={id:this.id(),title:'New chat',messages:[],project};this.state.conversations.push(chat);return chat.id;}
 branchChat(id:string,index:number,replacement?:string){const source=this.state.conversations.find(c=>c.id===id);if(!source)throw Error('Unknown chat');const messages=branchMessages(source,index,replacement);const next=this.createChat(source.project);const branch=this.state.conversations.find(c=>c.id===next)!;branch.title=('Branch: '+source.title).slice(0,60);branch.messages=messages;return next;}
 addMessage(id:string,message:Message){const c=this.state.conversations.find(x=>x.id===id);if(!c)throw Error('Unknown chat');const text=bounded(message.text,10000);c.messages.push({...message,text});if(c.title==='New chat'&&message.role==='user')c.title=text.slice(0,60);}
 deleteChat(id:string){this.state.conversations=this.state.conversations.filter(c=>c.id!==id);}
 addEpisode(title:string,duration:number){if(!Number.isFinite(duration)||duration<=0||duration>86400)throw Error('Duration must be 1–86400 seconds');const e={id:this.id(),title:bounded(title),transcript:'',duration};this.state.episodes.push(e);return e.id;}
 saveTranscript(id:string,transcript:string){const e=this.state.episodes.find(x=>x.id===id);if(!e)throw Error('Unknown episode');if(transcript.length>100000)throw Error('Transcript too long');e.transcript=transcript;}
 addClip(episodeId:string,title:string,start:number,end:number){const e=this.state.episodes.find(x=>x.id===episodeId);if(!e||!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start||end>e.duration)throw Error('Invalid clip interval');const c={id:this.id(),episodeId,title:bounded(title),start,end};this.state.clips.push(c);return c.id;}
 deleteClip(id:string){this.state.clips=this.state.clips.filter(c=>c.id!==id);}
 saveWorkflow(name:string,steps:string[]){if(!steps.length||steps.length>20)throw Error('Add 1–20 steps');const w={id:this.id(),name:bounded(name),steps:steps.map(s=>bounded(s)),revision:1,history:[]};this.state.workflows.push(w);return w.id;}
 reviseWorkflow(id:string,steps:string[]){const i=this.state.workflows.findIndex(w=>w.id===id);if(i<0)throw Error('Unknown workflow');this.state.workflows[i]=reviseWorkflow(this.state.workflows[i],steps);}
 deleteWorkflow(id:string){this.state.workflows=this.state.workflows.filter(w=>w.id!==id);}
 setCaption(foreground:string,background:string,size:number){if(!/^#[0-9a-f]{6}$/i.test(foreground)||!/^#[0-9a-f]{6}$/i.test(background)||!Number.isInteger(size)||size<16||size>64)throw Error('Invalid caption preset');this.state.caption={foreground,background,size};}
 clear(){this.state=emptyState();}
}
