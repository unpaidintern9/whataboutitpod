import type {Memory} from '../../contracts/types.js';
import {conflicts} from '../learning/preferences.js';
export class MemoryStore {
 private records=new Map<string,Memory>(); private enabled=true;
 constructor(private owner:string){}
 list(){return [...this.records.values()].filter(m=>m.owner===this.owner).map(m=>structuredClone(m));}
 put(m:Memory){if(m.owner!==this.owner)throw Error('Owner mismatch');const old=this.records.get(m.id);if(old&&m.revision<=old.revision)throw Error('Stale revision');this.records.set(m.id,structuredClone(m));}
 approve(id:string,replaceConflicts=false){const m=this.records.get(id);if(!m)throw Error('Missing memory');const competing=conflicts(m,this.list());if(competing.length&&!replaceConflicts)throw Error('Conflicting approved preference; explicit replacement required');for(const old of competing)this.put({...old,approved:false,revision:old.revision+1,updatedAt:new Date().toISOString(),history:[...old.history,'superseded']});this.put({...m,approved:true,revision:m.revision+1,updatedAt:new Date().toISOString(),history:[...m.history,'approved']});}
 delete(id:string){this.records.delete(id);}
 clear(){this.records.clear();}
 setEnabled(value:boolean){this.enabled=value;}
 isEnabled(){return this.enabled;}
 active(project?:string){if(!this.enabled)return [];const all=this.list().filter(m=>m.approved&&(m.scope!=='project'||m.project===project));const scoped=new Set(all.filter(m=>m.scope==='project').map(m=>m.category));return all.filter(m=>m.scope==='project'||!scoped.has(m.category));}
}
