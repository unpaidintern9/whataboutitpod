import {createHash} from 'node:crypto';
const digest=s=>createHash('sha256').update(s).digest('hex');
export function propose({skill,baseline,change,evidence,author}){
 if(!/^[a-z]+(?:-[a-z]+)*$/.test(skill)||!baseline.trim()||!change.trim()||!evidence.length||!author.trim())throw Error('Complete revision evidence required');
 if(evidence.some(e=>!e.task||!e.test||!e.result||! /^[a-f0-9]{64}$/.test(e.sha256)))throw Error('Evidence must identify task, test, result and SHA-256');
 return {id:digest(JSON.stringify({skill,baseline,change,evidence,author})),skill,baseline,change,evidence,author,status:'proposed',history:['proposed']};
}
export function evaluate(p,results){if(p.status!=='proposed'||!results.length||results.some(r=>!r.name||typeof r.pass!=='boolean'))throw Error('Invalid evaluation');return {...p,evaluation:results,status:results.every(r=>r.pass)?'evaluated':'rejected',history:[...p.history,'evaluated']};}
export function approve(p,reviewer){if(p.status!=='evaluated'||!reviewer.trim()||reviewer===p.author)throw Error('Independent reviewer and passing evaluation required');return {...p,status:'approved',reviewer,history:[...p.history,'approved']};}
export function rollback(p){if(p.status!=='approved')throw Error('Only approved revisions may be rolled back');return {...p,status:'rolled-back',history:[...p.history,'rolled-back']};}
// These functions never write instructions or alter permissions. A reviewed Git change is a separate operation.
