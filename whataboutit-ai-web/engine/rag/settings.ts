import {expandQuery} from './grounding.js';
import {SessionRanking} from './learning.js';
import {evaluateRetrieval} from './quality.js';
import type {RankingProposal} from './learning.js';
import type {KnowledgeStore} from './store.js';
export const terminologyKey='whataboutit.synthetic.terminology.v1';
interface Port{getItem(k:string):string|null;setItem(k:string,v:string):void;removeItem(k:string):void}
/** Explicitly entered aliases only; never infer from documents or expand project authorization. */
export class RetrievalSettings{
 private aliases:Record<string,string>=Object.create(null);private ranking=new SessionRanking();
 constructor(private owner:string){}
 list(){return Object.entries(this.aliases).sort(([a],[b])=>a.localeCompare(b));}
 set(term:string,alias:string){term=term.trim().toLowerCase();alias=alias.trim();if(!/^[\p{L}\p{N}]{1,40}$/u.test(term)||!/^[\p{L}\p{N} -]{1,80}$/u.test(alias)||(!Object.hasOwn(this.aliases,term)&&this.list().length>=20))throw Error('Invalid terminology');this.aliases[term]=alias;}
 remove(term:string){delete this.aliases[term.toLowerCase()];}
 expand(query:string){return expandQuery(query.slice(0,2000),this.aliases);}
 boost(){return this.ranking.boost();}
 history(){return this.ranking.history();}
 evaluate(p:RankingProposal,store:KnowledgeStore,cases:{query:string;expected:string;project?:string}[],denied:{query:string;source:string;project?:string}[]){if(!cases.length||!denied.length||p.author!==this.owner)throw Error('Owner and isolation fixtures required');const safe=denied.every(c=>!store.search(c.query,c.project,10,{[p.collection]:p.boost}).some(x=>x.sourceId===c.source));return evaluateRetrieval(p,store,cases,safe);}
 activate(p:RankingProposal,reviewer:string){if(p.author!==this.owner)throw Error('Owner mismatch');this.ranking.activate(p,reviewer);}
 rollback(){this.ranking.rollback();}
 save(port:Port){port.setItem(terminologyKey,JSON.stringify({version:1,owner:this.owner,aliases:this.list()}));}
 restore(port:Port){const raw=port.getItem(terminologyKey);if(raw===null)return;if(raw.length>10000)throw Error('Terminology snapshot too large');const d=JSON.parse(raw);if(d.version!==1||d.owner!==this.owner||!Array.isArray(d.aliases)||d.aliases.length>20)throw Error('Invalid terminology snapshot');const next=new RetrievalSettings(this.owner);for(const item of d.aliases){if(!Array.isArray(item)||item.length!==2||typeof item[0]!=='string'||typeof item[1]!=='string'||next.list().some(([k])=>k===item[0].toLowerCase()))throw Error('Invalid alias');next.set(...item as [string,string]);}this.aliases=next.aliases;}
 clearRanking(){this.ranking=new SessionRanking();}
 clear(){this.aliases=Object.create(null);this.ranking=new SessionRanking();}
}
