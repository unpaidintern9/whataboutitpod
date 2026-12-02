import {discovery,type Discovery} from '../../contracts/discovery.js';
import type {Capability,Request,Result} from '../../contracts/types.js';
export interface Backend {discover():Promise<Capability[]>;describe():Promise<Discovery>;execute(request:Request):Promise<Result>}
import {demoCapabilities} from '../../contracts/types.js';
export {demoCapabilities};
export function createDemoBackend(execute:(request:Request)=>Result):Backend{return {async discover(){return [...demoCapabilities]},async describe(){return discovery(demoCapabilities)},async execute(request){return execute(request)}};}
// Future live transport is implemented behind a server-side boundary after API verification. No endpoint or credential assumed.
