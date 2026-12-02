import type {Discovery} from './discovery.js';
import type {Capability,Request,Result} from './types.js';
export interface Backend {discover():Promise<Capability[]>;describe():Promise<Discovery>;execute(request:Request):Promise<Result>}
