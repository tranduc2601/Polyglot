import test,{type TestContext} from 'node:test';import assert from 'node:assert/strict';
import {randomUUID,randomBytes,createHash} from 'node:crypto';import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises';import {join,resolve} from 'node:path';
import {openDatabase} from '../packages/runtime/database.js';import {createService,authorizeRequests} from '../packages/runtime/http.js';import {signAssertion} from '../packages/runtime/security.js';import {registerTestbankRoutes} from '../apps/learning/testbank.js';

async function fixture(t:TestContext){
 const sourcePath='testbank-protocol-fixture-100q.md',id='testbank-'+'e'.repeat(24),revision='f'.repeat(64);
 const form={id,revision,sourcePath,sourceHash:'a'.repeat(64),sourceStartLine:1,sourceEndLine:1,title:'Protocol fixture100; not learner content',language:'trilingual',level:'fixture',status:'ready',durationSeconds:9000,timingBasis:'practice-policy-v1',declaredQuestionCount:100,adaptive:{version:'three-stage-practice-v1',stages:[{questionCount:30,advanceCorrect:18},{questionCount:40,advanceCorrect:32},{questionCount:30,advanceCorrect:null}]},questions:Array.from({length:100},(_,index)=>({id:`${id}-q${index+1}`,sourceNumber:String(index+1),prompt:`Protocol fixture item ${index+1}`,options:['A','B','C','D'].map(id=>({id,text:id+' fixture option'})),correctOption:'B',rationale:'PRIVATE source rationale',skill:'reading'})),subjectiveTasks:[],passages:[],solutionMarkdown:'PRIVATE source solution',issues:[],provenance:{kind:'AI-SYNTHESIZED',independentlyCalibrated:false,compilerVersion:'test-fixture'}};
 const root=await mkdtemp(join(resolve('.data'),'adaptive-test-'));await mkdir(join(root,'forms'));
 const bytes=JSON.stringify(form)+'\n';await writeFile(join(root,'forms',`${form.id}.${form.revision}.json`),bytes);
 const {questions,subjectiveTasks,passages,solutionMarkdown,...summary}=form;
 await writeFile(join(root,'index.json'),JSON.stringify({schemaVersion:1,revision:form.revision,sources:[{sourcePath}],forms:[{...summary,questionCount:100,subjectiveTaskCount:0,passageKinds:['reading'],contentSha256:createHash('sha256').update(bytes).digest('hex')}]}));
 const db=await openDatabase({name:'adaptive-'+randomUUID()}),app=createService('adaptive-learning',db),secret=randomBytes(32).toString('hex'),principal={userId:randomUUID(),sessionId:randomUUID(),role:'learner' as const};authorizeRequests(app,secret,async p=>p);await registerTestbankRoutes(app,db,secret,{root});
 t.after(async()=>{await app.close();await db.close();await rm(root,{recursive:true,force:true});});
 const call=async(path:string,method='GET',body?:unknown,status=200,owner=principal)=>{const response=await app.inject({url:'/v1'+path,method:method as 'GET'|'POST'|'PUT',headers:{authorization:'Bearer '+signAssertion(owner,secret),...(body?{'content-type':'application/json'}:{})},...(body?{payload:JSON.stringify(body)}:{})});assert.equal(response.statusCode,status,path+' '+response.body);return response.json().data;};
 const issue=()=>call('/mock-exams/'+form.id+'/attempts','POST',{requestId:randomUUID(),revision:form.revision},201);
 const answers=(start:number,end:number)=>Object.fromEntries(form.questions.slice(start,end).map(question=>[question.id,question.correctOption]));
 return {db,form,principal,call,issue,answers};
}

test('adaptive100 is server-gated30/40/30, owner-bound, replay-safe and never exposes future items or keys',async t=>{
 const f=await fixture(t),first=await f.issue();assert.equal(first.questions.length,30);assert.equal(first.adaptive.currentStage,1);assert.equal(first.form.questionCount,100);
 assert.doesNotMatch(JSON.stringify(first),/"correctOption"|"rationale"|"solutionMarkdown"/);
 await f.call('/mock-attempts/'+first.id+'/answers','PUT',{answers:f.answers(30,31),expectedRevision:0},400);
 await f.call('/mock-attempts/'+first.id+'/advance','POST',{requestId:randomUUID(),expectedStage:1,expectedRevision:0},404,{...f.principal,userId:randomUUID()});
 const saved=await f.call('/mock-attempts/'+first.id+'/answers','PUT',{answers:f.answers(0,30),expectedRevision:0});
 const command={requestId:randomUUID(),expectedStage:1,expectedRevision:saved.revision};
 const duplicates=await Promise.all(Array.from({length:4},()=>f.call('/mock-attempts/'+first.id+'/advance','POST',command)));
 for(const value of duplicates){assert.equal(value.adaptive.currentStage,2);assert.equal(value.questions.length,40);assert.equal(value.expiresAt,first.expiresAt);assert.equal(value.result,null);assert.deepEqual(value.answers,{});}
 await f.call('/mock-attempts/'+first.id+'/advance','POST',{...command,requestId:randomUUID()},409);
 const second=await f.call('/mock-attempts/'+first.id);assert.equal(second.adaptive.currentStage,2);
 const saved2=await f.call('/mock-attempts/'+first.id+'/answers','PUT',{answers:f.answers(30,70),expectedRevision:second.revision});
 const third=await f.call('/mock-attempts/'+first.id+'/advance','POST',{requestId:randomUUID(),expectedStage:2,expectedRevision:saved2.revision});assert.equal(third.questions.length,30);assert.equal(third.adaptive.currentStage,3);
 const saved3=await f.call('/mock-attempts/'+first.id+'/answers','PUT',{answers:f.answers(70,100),expectedRevision:third.revision});
 const result=await f.call('/mock-attempts/'+first.id+'/advance','POST',{requestId:randomUUID(),expectedStage:3,expectedRevision:saved3.revision});assert.equal(result.result.total,100);assert.equal(result.result.correct,100);assert.equal(result.result.score,100);assert.equal(result.result.independentlyCalibrated,false);
 assert.equal(Number((await f.db.query('SELECT count(*)::text AS n FROM learning_mock_stage_commands')).rows[0]!.n),3);
});

test('adaptive practice stops below the source threshold and expiry grades only visited server-saved stages',async t=>{
 const f=await fixture(t),first=await f.issue();
 const early=await f.call('/mock-attempts/'+first.id+'/advance','POST',{requestId:randomUUID(),expectedStage:1,expectedRevision:0});assert.equal(early.result.total,30);assert.equal(early.result.correct,0);assert.equal(early.result.questions.length,30);
 const next=await f.issue(),saved=await f.call('/mock-attempts/'+next.id+'/answers','PUT',{answers:f.answers(0,30),expectedRevision:0});
 const second=await f.call('/mock-attempts/'+next.id+'/advance','POST',{requestId:randomUUID(),expectedStage:1,expectedRevision:saved.revision});assert.equal(second.adaptive.currentStage,2);
 await f.db.query("UPDATE learning_mock_attempts SET expires_at=clock_timestamp()-interval '1 second' WHERE id=$1",[next.id]);
 const expired=await f.call('/mock-attempts/'+next.id);assert.equal(expired.result.reason,'deadline');assert.equal(expired.result.total,70);assert.equal(expired.result.correct,30);
});
