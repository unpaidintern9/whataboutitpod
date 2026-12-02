import type {Chunk,Source} from '../../contracts/rag.js';
export function chunks(source:Source):Chunk[]{
 const out:Chunk[]=[];let offset=0,previous=-1;
 for(const line of source.text.split('\n')){
  const lineOffset=offset;offset+=line.length+1;if(!line.trim())continue;
  let startSeconds:number|undefined,endSeconds:number|undefined,body=line,base=lineOffset;
  if(line.startsWith('[')){
   const m=/^\[(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)\]\s*/.exec(line);
   if(m){startSeconds=Number(m[1]);endSeconds=Number(m[2]);if(startSeconds<0||endSeconds<=startSeconds||startSeconds<previous||source.duration===undefined||endSeconds>source.duration)throw Error('Invalid transcript time interval');previous=endSeconds;body=line.slice(m[0].length);base+=m[0].length;if(!body.trim())throw Error('Empty timestamped segment');}
   else if(source.collection==='podcast'&&/^\[\d/.test(line))throw Error('Malformed transcript time interval');
  }
  let cursor=0;while(cursor<body.length){let end=Math.min(cursor+700,body.length);if(end<body.length){const space=body.lastIndexOf(' ',end);if(space>cursor+300)end=space;}
   const text=body.slice(cursor,end);if(text.trim())out.push({id:`${source.id}:${source.revision}:${base+cursor}`,sourceId:source.id,revision:source.revision,startOffset:base+cursor,endOffset:base+end,text,startSeconds,endSeconds});cursor=end;
  }
 }
 if(!out.length)throw Error('No indexable text');return out;
}
/** WebVTT subset: preserve explicit cue times; reject overlap and unsupported markup. */
export function extractVtt(text:string):string{if(text.length>100000||!/^WEBVTT(?:\s|$)/.test(text))throw Error('Invalid WebVTT');const time=(s:string)=>{const m=/^(?:(\d{2,}):)?([0-5]\d):([0-5]\d)\.(\d{3})$/.exec(s);if(!m)throw Error('Invalid cue time');return Number(m[1]??0)*3600+Number(m[2])*60+Number(m[3])+Number(m[4])/1000;};let previous=0;const out:string[]=[];for(const block of text.replace(/\r\n/g,'\n').trim().split(/\n\s*\n/).slice(1)){const lines=block.split('\n');const i=lines.findIndex(l=>l.includes(' --> '));if(i<0)throw Error('Unsupported cue block');const match=/^(\S+) --> (\S+)$/.exec(lines[i]);if(!match)throw Error('Unsupported cue settings');const a=time(match[1]),b=time(match[2]),body=lines.slice(i+1).join(' ').trim();if(a<previous||b<=a||!body||/[<>]/.test(body))throw Error('Invalid cue');previous=b;out.push(`[${a}-${b}] ${body}`);}if(!out.length)throw Error('No cues');return out.join('\n');}
