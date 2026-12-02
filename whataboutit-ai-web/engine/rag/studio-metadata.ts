import type {StudioAssetReference} from '../../contracts/studio-source.js';
import type {KnowledgeStore} from './store.js';
/** Server-authorized revision metadata only, never infer a transcript from media filenames. */
export function indexStudioMetadata(store:KnowledgeStore,config:{owner:string;project:string;episodeId:string;revision:string;assets:readonly StudioAssetReference[]}){
 if(!/^[\w-]{1,128}$/.test(config.episodeId)||!/^[\w-]{1,128}$/.test(config.revision)||!config.project||config.assets.some(a=>a.episodeId!==config.episodeId||a.manifestRevision!==config.revision))throw Error('Studio revision or scope mismatch');
 const id='studio-meta-'+config.episodeId;if(id.length>128)throw Error('Metadata identity too long');
 const counts:Record<string,number>={};for(const a of config.assets)counts[a.kind]=(counts[a.kind]??0)+1;
 const text='Published Studio manifest revision: '+config.revision+'\n'+Object.keys(counts).sort().map(k=>`${k}: ${counts[k]}`).join('\n')+'\nMetadata only; no transcript or verified processing access.';
 return store.upsert({id,owner:config.owner,realm:'application',project:config.project,collection:'production',title:'Studio source inventory',text});
}
