import type {Result} from '../../contracts/types.js';
export interface Check {name:string;pass:boolean}
export function evaluateResult(result:Result,expected:{skill:string;status:Result['status'];preferences?:string[]}):Check[]{return [{name:'skill selection',pass:result.skill===expected.skill},{name:'capability status',pass:result.status===expected.status},{name:'synthetic disclosure',pass:result.mode==='demonstration'},{name:'approved preferences',pass:JSON.stringify(result.appliedPreferences)===JSON.stringify(expected.preferences??[])}];}
