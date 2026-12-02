import {acceptJobEvent,type DemoJobEvent} from '../../engine/orchestration/stream.js';
/** Local event subscription, one monotonic stream per job attempt. No network or actual render. */
export class JobEvents{private rows=new Map<string,DemoJobEvent[]>();private listeners=new Map<string,Set<(event:DemoJobEvent)=>void>>();
 publish(key:string,phase:DemoJobEvent['phase'],progress:number){const list=this.rows.get(key)??[];const next=acceptJobEvent(list.at(-1),{sequence:list.length+1,phase,progress,mode:'demonstration'});this.rows.set(key,[...list,next]);for(const fn of this.listeners.get(key)??[])try{fn({...next});}catch{/* Observer failure cannot mutate the job. */}return {...next};}
 history(key:string){return (this.rows.get(key)??[]).map(e=>({...e}));}
 subscribe(key:string,fn:(event:DemoJobEvent)=>void){const listeners=this.listeners.get(key)??new Set();listeners.add(fn);this.listeners.set(key,listeners);return ()=>{listeners.delete(fn);if(!listeners.size)this.listeners.delete(key);};}
 clear(key:string){this.rows.delete(key);this.listeners.delete(key);}}
