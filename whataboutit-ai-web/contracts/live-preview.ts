import type {Citation} from './rag.js';
export type LiveEvent={kind:'progress';phase:'planning'|'retrieving'|'reasoning'}|{kind:'complete';mode:'managed-model';text:string;skills:string[];citations:Citation[];execution:'none';retrieval:'hybrid'|'lexical'};
