import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {propose} from './revisions.mjs';
import {verifyProposal} from './verify.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
/** Parse named TAP results and refuse duplicate names or non-passing full runs. */
export function collectEvidence(tap){const matches=[...tap.matchAll(/^(ok|not ok) \d+ - (.+)$/gm)];const names=matches.map(m=>m[2]);if(!matches.length||new Set(names).size!==names.length||!/^# fail 0$/m.test(tap)||matches.some(m=>m[1]!=='ok')||Number(/^# tests (\d+)$/m.exec(tap)?.[1])!==matches.length)throw Error('Complete passing TAP required');return {sha256:sha(tap),tests:names.map(name=>({name,pass:true}))};}
function safePath(path){if(typeof path!=='string'||!/^handoffs\/increment\d+\/[A-Z0-9_-]+\.txt$/.test(path))throw Error('Evidence path must be an increment text receipt');return path;}
function gitFile(commit,path){if(!/^[a-f0-9]{40}$/.test(commit))throw Error('Full commit required');const prefix=execFileSync('git',['rev-parse','--show-prefix'],{encoding:'utf8'}).trim();return execFileSync('git',['show',`${commit}:${prefix}${path}`],{encoding:'utf8',maxBuffer:2_000_000});}
/** Immutable committed evidence and skill baseline. No review authority is created. */
export function boundProposal({skill,change,author,commit,path,task,tests}){if(!/^[a-z]+(?:-[a-z]+)*$/.test(skill))throw Error('Invalid skill');const baseline=sha(gitFile(commit,`.agents/skills/${skill}/SKILL.md`));const report=collectEvidence(gitFile(commit,safePath(path)));if(!Array.isArray(tests)||!tests.length||new Set(tests).size!==tests.length||tests.some(test=>!report.tests.some(x=>x.name===test)))throw Error('Named passing tests required');return propose({skill,baseline,change,author,evidence:tests.map(test=>({task,test,result:'pass',sha256:report.sha256,commit,path}))});}
export function verifyBoundProposal(p,baseline){const verified=verifyProposal(p,baseline,e=>{const bytes=gitFile(e.commit,safePath(e.path));const report=collectEvidence(bytes);if(e.result!=='pass'||!report.tests.some(x=>x.name===e.test))throw Error('Missing passing test');return bytes;});return verified;}
