/** Asynchronous embedding port for a future verified provider, not a semantic model implementation. */
export interface SemanticProvider {embed(texts:readonly string[],signal:AbortSignal):Promise<unknown>}
export class SemanticEmbeddingPort {
 constructor(readonly model:string,readonly dimension:number,private provider:SemanticProvider){if(!model.trim()||!Number.isInteger(dimension)||dimension<1||dimension>8192)throw Error('Invalid embedding model');}
 async embed(texts:readonly string[],signal:AbortSignal):Promise<number[][]>{
  if(!texts.length||texts.length>32||texts.some(t=>typeof t!=='string'||!t.trim()||t.length>100000))throw Error('Invalid embedding batch');signal.throwIfAborted();
  const result=await this.provider.embed([...texts],signal);signal.throwIfAborted();
  if(!Array.isArray(result)||result.length!==texts.length||result.some(v=>!Array.isArray(v)||v.length!==this.dimension||v.some(x=>typeof x!=='number'||!Number.isFinite(x))||!v.some(x=>x!==0)))throw Error('Invalid embedding response');
  return result.map(v=>[...v]);
 }
}
