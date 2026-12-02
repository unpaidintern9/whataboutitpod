import type {Skill} from '../../contracts/types.js';import {validate} from './registry.js';
export interface SkillRevision {base:Skill;candidate:Skill;author:string;evidence:string[];status:'proposed'|'evaluated'|'rejected'|'approved'|'rolled-back';reviewer?:string;results?:Record<string,boolean>}
const fixed=['id','enabled','tools','capabilities','permissions','memoryScopes','cost','approvalRequired','requiredInputs','outputContract','constraints','evaluations'] as const;
export function proposeSkill(base:Skill,candidate:Skill,author:string,evidence:string[]):SkillRevision{
 if(!validate(base)||!validate(candidate)||!author.trim()||!evidence.length||evidence.some(x=>!x.trim())||fixed.some(k=>JSON.stringify(base[k])!==JSON.stringify(candidate[k])))throw Error('Invalid revision or privilege change');
 const a=base.version.split('.').map(Number),b=candidate.version.split('.').map(Number);if(a[0]!==b[0]||a[1]!==b[1]||b[2]!==a[2]+1)throw Error('Use next patch version');return {base:structuredClone(base),candidate:structuredClone(candidate),author,evidence:[...evidence],status:'proposed'};
}
export function evaluateSkill(p:SkillRevision,results:Record<string,boolean>):SkillRevision{if(p.status!=='proposed'||p.base.evaluations.some(k=>typeof results[k]!=='boolean'))throw Error('Missing baseline evaluations');return {...p,results:{...results},status:Object.values(results).every(Boolean)?'evaluated':'rejected'};}
export function approveSkill(p:SkillRevision,reviewer:string):SkillRevision{if(p.status!=='evaluated'||!reviewer.trim()||reviewer===p.author)throw Error('Independent review required');return {...p,status:'approved',reviewer};}
export function rollbackSkill(p:SkillRevision):SkillRevision{if(p.status!=='approved')throw Error('Not approved');return {...p,status:'rolled-back'};}
export function selectedRevision(p:SkillRevision):Skill{return structuredClone(p.status==='approved'?p.candidate:p.base);}
