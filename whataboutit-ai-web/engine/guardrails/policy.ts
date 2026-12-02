import type {Skill,Capability} from '../../contracts/types.js';
export function authorize(s:Skill,available:Capability[],grants:string[],approved=false){return s.enabled&&s.capabilities.every(c=>available.includes(c))&&s.permissions.every(p=>grants.includes(p))&&(!s.approvalRequired||approved);}
