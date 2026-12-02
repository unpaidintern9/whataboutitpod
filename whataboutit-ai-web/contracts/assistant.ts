import type {Capability} from './types.js';
export interface AttachmentDescriptor {name:string;size:number;type:string}
export interface PlanStep {skill:string;version:string;dependsOn:string[];status:'ready'|'unavailable';missing:Capability[];reason:string;preferences:{category:string;value:string}[]}
export interface AssistantPlan {projectContext?:import("./project.js").ProjectContext;mode:'demonstration';request:string;project?:string;attachments:AttachmentDescriptor[];steps:PlanStep[];requiresMedia:boolean;warnings:string[]}
export type JobState='queued'|'planning'|'review'|'approved'|'cancelled'|'failed';
export interface PlanArtifact {kind:'production-plan';mode:'plan-only';revision:number;plan:AssistantPlan}
export interface PlanningJob {id:string;conversation:string;state:JobState;revision:number;plan:AssistantPlan;artifact?:PlanArtifact;revisionNote?:string;attempt?:number;history?:{artifact:PlanArtifact;disposition:'review'|'approved';note:string}[]}
