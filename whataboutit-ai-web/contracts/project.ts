/** Synthetic production metadata only. No original media, credentials, or executable instructions. */
export interface ProductionProfile {
 camera:{movement:'stationary'|'natural';zoom:'avoid'|'allow';headroom:'consistent'|'adaptive'};
 audio:{noiseReduction:'off'|'gentle'|'strong';loudness:'natural'|'even'};
 captions:{style:'minimal'|'highlighted';foreground:string;background:string;size:number};
 social:{clipSeconds:number;aspect:'9:16'|'1:1'|'16:9'};
 workflow?:{id:string;revision:number;steps:string[]};
}
export interface ProjectSource {id:string;revision:number;project?:string}
export interface ProductionDecision {revision:number;note:string;profile:ProductionProfile;sourceRefs:ProjectSource[];artifact?:{jobId:string;revision:number;kind:'production-plan'};previous?:{project:string;revision:number};state:'draft'|'approved'|'revoked';createdAt:string;approvedAt?:string}
export interface ProjectRecord {episodeId:string;decisions:ProductionDecision[];previousEpisode?:string}
export interface ProjectEpisode {id:string;title:string;duration:number}
export interface ProjectContext {mode:'synthetic';project:ProjectEpisode;decision?:ProductionDecision;previous?:{project:ProjectEpisode;decision:ProductionDecision};evidence:readonly (import('./rag.js').Citation & {scope?:string})[];warnings:string[];trust:'untrusted-evidence'}
