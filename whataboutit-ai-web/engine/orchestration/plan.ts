import {conversationContext} from './history.js';
import {registry} from '../skills/registry.js';import {authorize} from '../guardrails/policy.js';import type {Capability} from '../../contracts/types.js';
export function planSkills(ids:string[],capabilities:Capability[],permissions:string[]){if(!ids.length||ids.length>10||new Set(ids).size!==ids.length)throw Error('Invalid plan');return ids.map(id=>{const skill=registry.find(s=>s.id===id);if(!skill)throw Error('Unknown skill');return {skill:id,version:skill.version,status:authorize(skill,capabilities,permissions)?'ready' as const:'unavailable' as const};});}
/** Carry only the current conversation's preceding user query for explicit follow-ups. */
export function contextualQuery(text:string,history:readonly {role:string;text:string}[]){return conversationContext(text,history);}
