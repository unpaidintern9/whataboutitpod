import type {Citation} from './rag.js';
export type Capability = 'synthetic-content'|'chat'|'vision'|'transcription'|'audio-enhancement'|'episode-processing'|'clip-generation'|'job-monitoring'|'cancellation'|'artifact-retrieval';
export type Scope = 'personal'|'project'|'brand'|'workflow'|'learning';
export interface Memory {id:string;owner:string;scope:Scope;project?:string;category:string;value:string;source:string;confidence:number;createdAt:string;updatedAt:string;approved:boolean;retention:'until-deleted';revision:number;history:string[]}
export interface Feedback {id:string;owner:string;kind:'accepted'|'rejected'|'edited'|'regenerated'|'preferred'|'instruction'|'preset'|'quality-failure';original:string;correction:string;createdAt:string;preference?:{category:string;scope:Scope;project?:string};retrieval?:{sourceId:string;revision:number;collection:import("./rag.js").Collection}}
export interface Skill {id:string;version:string;purpose:string;requiredInputs:string[];outputContract:string;tools:Capability[];capabilities:Capability[];permissions:string[];memoryScopes:Scope[];cost:'none'|'metered';constraints:string[];evaluations:string[];approvalRequired:boolean;enabled:boolean;behavior?:'standard'|'concise-writing'}
export interface Request {text:string;project?:string;attachmentNames?:string[]}
export interface Result {text:string;skill:string;mode:'demonstration';status:'complete'|'unavailable';appliedPreferences:string[];citations?:Citation[]}

export const demoCapabilities: Capability[]=['synthetic-content'];
