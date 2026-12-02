import type {PlanningJob,PlanArtifact} from '../../contracts/assistant.js';
/** Review/export only the exact artifact attached to the current revision. */
export function currentArtifact(job:PlanningJob,revision:number):PlanArtifact{const a=job.artifact;if(!['review','approved'].includes(job.state)||!a||a.kind!=='production-plan'||a.mode!=='plan-only'||a.revision!==revision||job.revision!==revision||JSON.stringify(a.plan)!==JSON.stringify(job.plan))throw Error('Artifact unavailable or superseded');return structuredClone(a);}
