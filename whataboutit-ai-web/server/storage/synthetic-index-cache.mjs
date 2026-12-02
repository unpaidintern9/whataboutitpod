import fs from 'node:fs/promises';import path from 'node:path';import {randomBytes} from 'node:crypto';
/** Explicit local fixture cache, not production storage. Atomic replacement; no user data. */
export function syntheticIndexCache(file){
 if(!path.isAbsolute(file)||!file.endsWith('.local'))throw Error('Synthetic cache must be an absolute .local file');
 return {async load(){const h=await fs.open(file,'r');try{const stat=await h.stat();if(!stat.isFile()||stat.size>2_000_000)throw Error('Invalid cache size');return JSON.parse(await h.readFile('utf8'));}finally{await h.close();}},async save(value){const data=JSON.stringify(value);if(data.length>2_000_000)throw Error('Cache exceeds budget');const tmp=file+'.'+randomBytes(8).toString('hex')+'.tmp.local';try{await fs.writeFile(tmp,data,{mode:0o600,flag:'wx'});await fs.rename(tmp,file);}finally{await fs.rm(tmp,{force:true});}}};
}
