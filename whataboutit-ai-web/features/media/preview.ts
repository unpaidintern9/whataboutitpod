import type {Episode} from '../studio/store.js';
import {clipInterval} from '../studio/workflows.js';
export function timedLines(episode:Episode){return episode.transcript.split(/\r?\n/).flatMap(line=>{const m=/^\[(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)\]\s+(.+)$/.exec(line);if(!m)return [];const start=Number(m[1]),end=Number(m[2]);try{clipInterval(start,end,episode.duration);return [{start,end,text:m[3]}]}catch{return []}});}
export function previewInterval(start:number,end:number,duration:number,clip?:{start:number;end:number}){clipInterval(start,end,duration);if(clip){clipInterval(clip.start,clip.end,duration);if(start<clip.start||end>clip.end)throw Error('Transcript segment is outside this clip');}return start;}
