import type {Capability} from './types.js';
const known:Capability[]=['synthetic-content','chat','vision','transcription','audio-enhancement','episode-processing','clip-generation','job-monitoring','cancellation','artifact-retrieval'];
export interface Discovery{version:1;mode:'demonstration';available:Capability[];unavailable:Capability[]}
export function discovery(available:readonly Capability[]):Discovery{if(!Array.isArray(available)||new Set(available).size!==available.length||available.some(x=>!known.includes(x))||available.some(x=>x!=='synthetic-content'))throw Error('Invalid demonstration discovery');return {version:1,mode:'demonstration',available:[...available],unavailable:known.filter(x=>!available.includes(x))};}
