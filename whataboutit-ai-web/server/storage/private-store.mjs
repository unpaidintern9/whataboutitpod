import {createCipheriv,createDecipheriv,randomBytes,timingSafeEqual,createHash,randomUUID} from 'node:crypto';
import {mkdir,readFile,writeFile,rename,unlink} from 'node:fs/promises';
import {join} from 'node:path';
import {restoreDemo} from '../../dist/server/storage/demo-state.js';
const digest=s=>createHash('sha256').update(s).digest();
export function authenticate(header,accounts){if(typeof header!=='string'||!header.startsWith('Bearer '))return;const supplied=digest(header.slice(7));for(const [owner,token] of Object.entries(accounts)){if(typeof token==='string'&&token.length>=32&&timingSafeEqual(supplied,digest(token)))return owner;}}
export class PrivateStore{
 #queue=Promise.resolve();#key;#root;#ttl;
 constructor(root,key,ttl=86400000){if(!Buffer.isBuffer(key)||key.length!==32||!Number.isSafeInteger(ttl)||ttl<=0)throw Error('Invalid storage configuration');this.#key=Buffer.from(key);this.#root=root;this.#ttl=ttl;}
 #file(owner){if(typeof owner!=='string'||!owner.trim()||owner.length>200)throw Error('Invalid identity');return join(this.#root,digest(owner).toString('hex')+'.enc');}
 #serial(fn){const result=this.#queue.then(fn);this.#queue=result.catch(()=>{});return result;}
 async #read(owner,now){try{const raw=await readFile(this.#file(owner));const iv=raw.subarray(0,12),tag=raw.subarray(12,28),cipher=createDecipheriv('aes-256-gcm',this.#key,iv);cipher.setAAD(Buffer.from(owner));cipher.setAuthTag(tag);const obj=JSON.parse(Buffer.concat([cipher.update(raw.subarray(28)),cipher.final()]).toString());if(obj.expires<=now){await unlink(this.#file(owner));return null;}if(!Number.isInteger(obj.revision)||obj.revision<1)throw Error('Invalid revision');restoreDemo(JSON.stringify(obj.state),owner,randomUUID);return obj;}catch(e){if(e.code==='ENOENT')return null;throw Error('Storage recovery failed');}}
 read(owner,now=Date.now()){return this.#serial(()=>this.#read(owner,now));}
 write(owner,state,expected,now=Date.now()){return this.#serial(async()=>{if(!Number.isInteger(expected)||expected<0)throw Error('Invalid expected revision');restoreDemo(JSON.stringify(state),owner,randomUUID);const old=await this.#read(owner,now);if((old?.revision??0)!==expected)throw Error('Revision conflict');const obj={revision:expected+1,expires:now+this.#ttl,state};const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',this.#key,iv);cipher.setAAD(Buffer.from(owner));const encrypted=Buffer.concat([cipher.update(JSON.stringify(obj)),cipher.final()]);await mkdir(this.#root,{recursive:true,mode:0o700});const file=this.#file(owner),tmp=file+'.'+randomUUID();try{await writeFile(tmp,Buffer.concat([iv,cipher.getAuthTag(),encrypted]),{mode:0o600,flag:'wx'});await rename(tmp,file);}finally{await unlink(tmp).catch(()=>{});}return obj;});}
 delete(owner){return this.#serial(async()=>{await unlink(this.#file(owner)).catch(e=>{if(e.code!=='ENOENT')throw e;});});}
}
