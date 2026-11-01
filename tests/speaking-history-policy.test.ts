import test from 'node:test';import assert from 'node:assert/strict';
const module=await import('../apps/web/src/speaking-history-policy.js');
test('a learner with an active exam never requests speaking feedback history; a clear policy loads the exact owned query',async()=>{
 const calls:string[]=[];let active=true;
 const read=async<T>(path:string):Promise<T>=>{calls.push(path);return (path.endsWith('policy')?{examActive:active}:[]) as T;};
 assert.deepEqual(await module.readSpeakingHistory(read,'/tutor/speaking/history?lessonId=owned'),{blocked:true,items:[]});
 assert.deepEqual(calls.sort(),['/learning-policy','/matchmaking/policy']);
 active=false;calls.length=0;
 assert.deepEqual(await module.readSpeakingHistory(read,'/tutor/speaking/history?lessonId=owned'),{blocked:false,items:[]});
 assert.equal(calls.at(-1),'/tutor/speaking/history?lessonId=owned');
});
test('unavailable or malformed exam policy fails closed before requesting history',async()=>{
 let history=0;const read=async<T>(path:string):Promise<T>=>{if(path.includes('history'))history++;return {} as T;};
 await assert.rejects(()=>module.readSpeakingHistory(read,'/tutor/speaking/history'));assert.equal(history,0);
});
