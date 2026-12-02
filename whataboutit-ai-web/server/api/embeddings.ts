import {VerifiedHttp} from './verified-http.js';
import {SemanticEmbeddingPort} from '../../engine/rag/semantic-adapter.js';
// Explicitly configured candidate; production use requires live schema/entitlement evidence.
export const EMBEDDING_MODEL='@cf/baai/bge-base-en-v1.5';
export const EMBEDDING_DIMENSION=768;
export const EMBEDDING_CONTRACT='bge-base-v1.5-contract-1';
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function managedEmbeddings(config:{accountId:string;token:string;fetcher?:typeof fetch}){
 if(typeof window!=='undefined'||!/^[a-fA-F0-9]{32}$/.test(config.accountId))throw Error('Invalid server account configuration');
 const http=new VerifiedHttp({origin:'https://api.cloudflare.com',header:'authorization',credential:config.token,timeoutMs:30000,fetcher:config.fetcher});
 const route='/client/v4/accounts/'+config.accountId+'/ai/run/'+EMBEDDING_MODEL;
 return new SemanticEmbeddingPort(EMBEDDING_MODEL,EMBEDDING_DIMENSION,{async embed(texts,signal){
  if(texts.length>32||texts.some(t=>t.length>2000)||JSON.stringify(texts).length>24000)throw Error('Embedding request exceeds budget');
  const response=await http.json(route,'POST',signal,{text:[...texts]});
  if(!record(response)||response.success!==true||!record(response.result))throw Error('Invalid embedding envelope');
  const {data,shape}=response.result;
  if(!Array.isArray(shape)||shape.length!==2||shape[0]!==texts.length||shape[1]!==EMBEDDING_DIMENSION)throw Error('Embedding shape mismatch');
  return data;
 }});
}
