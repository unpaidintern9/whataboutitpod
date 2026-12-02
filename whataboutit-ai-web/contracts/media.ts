/** Metadata-only demo contracts. No bytes, credentials, URLs or live media claims. */
export interface SyntheticSource {name:string;size:number;type:string;identity:string}
export interface PartReceipt {number:number;length:number;etag:string}
export type UploadState='paused'|'running'|'failed'|'cancelled'|'complete';
export interface UploadSession {id:string;project:string;source:SyntheticSource;partSize:number;receipts:PartReceipt[];state:UploadState;attempt:number;error?:string}
export interface MediaArtifact {id:string;project:string;kind:'source-preview'|'clip-preview';title:string;sourceId:string;clipId?:string;interval?:{start:number;end:number};revisions:ArtifactRevision[]}
export interface ArtifactRevision {revision:number;state:'review'|'approved'|'superseded';note:string;createdAt:string;profileRevision?:number;previousState?:'review'|'approved'}
export interface MediaSnapshot {version:1;owner:string;uploads:UploadSession[];artifacts:MediaArtifact[]}
