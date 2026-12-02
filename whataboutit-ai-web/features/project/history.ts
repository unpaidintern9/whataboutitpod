import type {ProjectRecord,ProjectEpisode,ProductionProfile,ProductionDecision,ProjectSource} from '../../contracts/project.js';
import {approvedDecision,validateProjects,validateProfile,defaultProfile} from '../../engine/project/records.js';
export class ProjectHistory {
 private records:ProjectRecord[];
 constructor(private episodes:readonly ProjectEpisode[],initial:ProjectRecord[]=[],private clock=()=>new Date().toISOString()){this.records=validateProjects(initial,episodes);}
 snapshot(){return structuredClone(this.records);}
 private edit(id:string,fn:(record:ProjectRecord,all:ProjectRecord[])=>void){if(!this.episodes.some(e=>e.id===id))throw Error('Unknown episode');const next=this.snapshot();let r=next.find(x=>x.episodeId===id);if(!r){r={episodeId:id,decisions:[]};next.push(r);}fn(r,next);this.records=validateProjects(next,this.episodes);}
 link(id:string,previous?:string){this.edit(id,r=>{r.previousEpisode=previous;});}
 draft(id:string,note:string,profile:ProductionProfile,sources:ProjectSource[]=[],artifact?:ProductionDecision['artifact']){this.edit(id,r=>{r.decisions.push({revision:r.decisions.length+1,note:note.trim(),profile:validateProfile(profile),sourceRefs:structuredClone(sources),artifact,state:'draft',createdAt:this.clock()});});}
 inherit(id:string){this.edit(id,(r,all)=>{const previous=r.previousEpisode;const d=approvedDecision(all.find(x=>x.episodeId===previous));if(!previous||!d)throw Error('Select a previous episode with an approved decision');r.decisions.push({revision:r.decisions.length+1,note:'Inherit approved production profile',profile:validateProfile(d.profile),sourceRefs:[],previous:{project:previous,revision:d.revision},state:'draft',createdAt:this.clock()});});}
 approve(id:string,revision:number){this.edit(id,r=>{const d=r.decisions.at(-1);if(!d||d.revision!==revision||d.state!=='draft')throw Error('Review latest draft first');d.state='approved';d.approvedAt=this.clock();});}
 profile(id:string){return approvedDecision(this.records.find(r=>r.episodeId===id))?.profile??defaultProfile();}
}
