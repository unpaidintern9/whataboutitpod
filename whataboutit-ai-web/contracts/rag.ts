export type Realm='application'|'development';
export type Collection='podcast'|'brand'|'creative'|'research'|'performance'|'production'|'personal'|'engineering';
export interface Access {owner:string;realm:Realm;project?:string}
export interface SourceInput {id:string;owner:string;realm:Realm;project?:string;collection:Collection;title:string;text:string;duration?:number}
export interface Source extends SourceInput {revision:number}
export interface Chunk {id:string;sourceId:string;revision:number;startOffset:number;endOffset:number;text:string;startSeconds?:number;endSeconds?:number}
export interface Citation extends Chunk {title:string;collection:Collection;score:number}
export interface EmbeddingAdapter {readonly model:string;embed(text:string):number[]}
export interface IndexRecord {chunk:Chunk;vector:number[]}
export interface IndexAdapter {replace(sourceId:string,records:IndexRecord[]):void;remove(sourceId:string):void;get(sourceId:string):IndexRecord[]}
export interface RetrievalContext {evidence:readonly Citation[];preferences:readonly string[];skill:string;trust:'untrusted-evidence';noMatch:boolean}
