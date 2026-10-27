import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {openDatabase} from '../packages/runtime/database.js';import {signAssertion} from '../packages/runtime/security.js';import {createLegacyLearningApp} from './fixtures/legacy-curriculum.js';import type {ContentLesson} from '../apps/learning/content.js';
test('placement preparation settles an expired owned attempt before presenting a workspace, using only saved answers and no new clock',async()=>{
 const db=await openDatabase({name:'placement-preparation-expiry'}),secret='placement-preparation-fixture-secret',app=await createLegacyLearningApp({db,secret,authorize:async principal=>principal}),userId=randomUUID(),headers={authorization:'Bearer '+signAssertion({userId,sessionId:randomUUID(),role:'learner'},secret)};
 const call=async(url:string,method:'GET'|'POST'|'PUT'='GET',payload?:unknown,status=200)=>{const response=await app.inject({url:'/v1'+url,method,headers,...(payload?{payload}: {})});assert.equal(response.statusCode,status,response.body);return response.json().data;};
 try{
  await call('/enrollments','POST',{courseId:'en-a1',goals:[]},201);const attempt=await call('/placement','POST',{courseId:'en-a1'},201),prepare=()=>call('/courses/en-a1/placement/preparation');
  const active=await prepare();assert.equal(active.attempt.id,attempt.id);assert.ok(!active.attempt.result);assert.equal((await db.query('SELECT * FROM learning_results')).rows.length,0);
  const content=(await db.query<{content:ContentLesson}>('SELECT content FROM learning_attempts WHERE id=$1',[attempt.id])).rows[0]!.content,q=content.questions[0]!;
  await call('/attempts/'+attempt.id+'/answers','PUT',{answers:{[q.id]:q.answer},expectedRevision:0});await db.query("UPDATE learning_attempts SET expires_at=clock_timestamp()-interval '1 second' WHERE id=$1",[attempt.id]);
  const expiredAt=(await db.query<{expires_at:Date}>('SELECT expires_at FROM learning_attempts WHERE id=$1',[attempt.id])).rows[0]!.expires_at;
  const expired=await prepare();assert.equal(expired.attempt.id,attempt.id);assert.equal(expired.attempt.result?.outcome,'deadline','Preparation must return the settled result, not mount an expired observation session');assert.equal(expired.attempt.result.correct,1);assert.equal(expired.attempt.result.total,content.questions.length);assert.equal(expired.attempt.expiresAt,new Date(expiredAt).toISOString());
  assert.deepEqual((await prepare()).attempt.result,expired.attempt.result);assert.equal((await db.query('SELECT * FROM learning_results WHERE attempt_id=$1',[attempt.id])).rows.length,1);const retake=await call('/courses/en-a1/placement/preparation?retakeOf='+attempt.id);assert.equal(retake.attempt,null);assert.equal(retake.preview.retakeOf,attempt.id);assert.equal((await db.query('SELECT * FROM learning_attempts WHERE user_id=$1',[userId])).rows.length,1);
 }finally{await app.close();await db.close();}
});
