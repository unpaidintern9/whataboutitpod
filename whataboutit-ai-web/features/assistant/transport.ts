import type {Backend} from '../../contracts/backend.js';
import {simulatedStream,type StreamPort} from '../../engine/orchestration/stream.js';
import type {AssistantPlan} from '../../contracts/assistant.js';
import {PlanningJobs} from './jobs.js';
import {currentArtifact} from './artifacts.js';
/** Single local transport facade. Future live transport needs authenticated contracts, not these demo job methods. */
export function createStudioTransport(backend:Backend,jobs:PlanningJobs,delay=15){const stream:StreamPort=simulatedStream(req=>backend.execute(req),delay);return {mode:'demonstration' as const,describe:()=>backend.describe(),stream,jobs:{list:(chat:string)=>jobs.list(chat),create:(chat:string,plan:AssistantPlan)=>jobs.create(chat,plan),advance:(chat:string,id:string)=>jobs.advance(chat,id),subscribe:(chat:string,id:string,fn:Parameters<PlanningJobs['subscribe']>[2])=>jobs.subscribe(chat,id,fn),artifact:(chat:string,id:string,revision:number)=>{const j=jobs.list(chat).find(x=>x.id===id);if(!j)throw Error('Unknown planning job');return currentArtifact(j,revision);}}};}
