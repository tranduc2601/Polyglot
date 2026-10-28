import assert from 'node:assert/strict';import {readFile,writeFile,mkdir} from 'node:fs/promises';import {resolve} from 'node:path';import {chromium} from '@playwright/test';
import {mockExamCopy} from '../../apps/web/src/mock-exam-copy.js';import {bounds} from './v3-layout.mts';
import {captureHttpErrors} from './v3-http.mts';
const base='http://localhost:5174',out=resolve(process.env.V4_CERTIFICATION==='1'?'docs/v4-evidence/adaptive-live':'docs/v3-evidence/adaptive-live');await mkdir(out,{recursive:true});
const qa=JSON.parse(await readFile('../../polyglot-workspace/v3-20261027/qa-account.json','utf8')),catalog=JSON.parse(await readFile('data/testbank/index.json','utf8')),entry=catalog.forms.find((form:any)=>form.sourcePath==='testbank-adaptive-placement-suite-100q.md'),source=JSON.parse(await readFile(`data/testbank/forms/${entry.id}.${entry.revision}.json`,'utf8'));
assert.equal(source.questions.length,100);const keys=new Map(source.questions.map((question:any)=>[question.id,question.correctOption])),c=mockExamCopy('vi');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors:string[]=[],httpErrors:any[]=[],states:any[]=[];
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000}});await context.addCookies(qa.cookie.split('; ').map((pair:string)=>{const at=pair.indexOf('=');return {name:pair.slice(0,at),value:pair.slice(at+1),url:base};}));
 assert.equal((await context.request.patch(base+'/api/v1/me/preferences',{headers:{origin:base},data:{uiLocale:'vi',presentationMode:'basic'}})).status(),200);
  const page=await context.newPage();page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});page.on('pageerror',error=>errors.push(error.message));captureHttpErrors(page,httpErrors);
 await page.goto(base+'/#mock-exams/'+encodeURIComponent(source.sourcePath));await page.locator('.mock-exam-card').getByRole('button',{name:c.begin,exact:true}).click();await page.getByTestId('mock-adaptive-stage').waitFor();
 const id=new URL(page.url()).hash.split('/').at(-1)!,get=async()=>{const response=await context.request.get(base+'/api/v1/mock-attempts/'+id);assert.equal(response.status(),200);return (await response.json()).data;};
 const issued=await get();assert.equal(issued.adaptive.currentStage,1);assert.equal(issued.questions.length,30);assert.doesNotMatch(JSON.stringify(issued),/"correctOption"|"rationale"|"solutionMarkdown"/);
 for(let stage=1;stage<=3;stage++){
  const attempt=await get();assert.equal(attempt.adaptive.currentStage,stage);assert.equal(attempt.expiresAt,issued.expiresAt);assert.equal(attempt.questions.length,stage===2?40:30);
  if(stage===2){await page.reload();await page.getByTestId('mock-adaptive-stage').waitFor();assert.equal((await get()).adaptive.currentStage,2);}
  const layout=await bounds(page);states.push({stage,...layout});await page.screenshot({path:resolve(out,'stage-'+stage+'.png')});
  for(let index=0;index<attempt.questions.length;index++){
   const question=attempt.questions[index],key=keys.get(question.id);assert.ok(key);
   await page.locator(`input[type=radio][name="${question.id}"][value="${key}"]`).check();
   if(index<attempt.questions.length-1)await page.locator('.mock-exam-workspace nav').getByRole('button',{name:c.next,exact:true}).click();
  }
  await page.getByRole('button',{name:c.completeStage,exact:true}).click();
  if(stage<3)await page.getByTestId('mock-adaptive-stage').filter({hasText:`${stage+1}/3`}).waitFor();else await page.locator('.mock-exam-result').waitFor();
 }
 const completed=await get();assert.equal(completed.result.total,100);assert.equal(completed.result.correct,100);assert.equal(completed.result.independentlyCalibrated,false);assert.equal(await page.locator('.mock-exam-result article').count(),100);
 await page.screenshot({path:resolve(out,'result.png')});assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);assert.ok(states.every(state=>!state.issues.length&&state.scrollWidth<=state.width+1));
 const result={at:new Date().toISOString(),passed:true,scope:'Actual main HTTP/browser, dedicated QA learner, deliberately selected known source answers; no human proficiency/calibration claim',formId:entry.id,formRevision:entry.revision,attemptId:id,authoredSourceItems:100,stages:[30,40,30],savedStage2SurvivesReload:true,deadlineUnchanged:true,score:completed.result.score,total:completed.result.total,consoleErrors:errors,httpErrors,states};await writeFile(resolve(out,'result.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}catch(error){await writeFile(resolve(out,'failure.json'),JSON.stringify({error:String(error),errors,httpErrors,states},null,2)+'\n');throw error;}
finally{await browser.close();}
