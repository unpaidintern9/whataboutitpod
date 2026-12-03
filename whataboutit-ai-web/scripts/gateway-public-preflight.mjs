// Public, credential-free gateway preflight. No valid session, model call or processing job.
import assert from 'node:assert/strict';
import {GATEWAY} from '../features/live/gateway.mjs';
const origin='https://ai.whataboutitpod.com';
async function request(path,opts={}){return fetch(GATEWAY+path,{redirect:'error',signal:AbortSignal.timeout(15000),...opts});}
const preflight=await request('/auth/session',{method:'OPTIONS',headers:{origin,'access-control-request-method':'POST','access-control-request-headers':'content-type'}});
assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),origin);assert.equal(preflight.headers.get('access-control-allow-credentials'),'true');
console.log('VERIFIED_LIVE: production-origin login CORS preflight 204');
const denied=await request('/auth/me',{headers:{origin}});assert.equal(denied.status,401);assert.equal((await denied.json()).error.code,'SESSION_REQUIRED');console.log('VERIFIED_LIVE: anonymous session access denied 401');
const caps=await request('/v1/capabilities',{headers:{origin}});assert.equal(caps.status,401);console.log('VERIFIED_LIVE: anonymous capability access denied 401');
const badOrigin=await request('/auth/me',{headers:{origin:'https://invalid.example'}});assert.equal(badOrigin.status,403);assert.equal((await badOrigin.json()).error.code,'ORIGIN_DENIED');assert.equal(badOrigin.headers.get('access-control-allow-origin'),null);console.log('VERIFIED_LIVE: foreign origin rejected 403');
const invalid=await request('/auth/session',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({access_code:'invalid-fixture-'+crypto.randomUUID()})});assert.equal(invalid.status,401);assert.equal((await invalid.json()).error.code,'INVALID_ACCESS');console.log('VERIFIED_LIVE: one invalid access-code attempt rejected 401; no session issued');
