import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {randomUUID,randomBytes} from 'node:crypto';
import {resolve} from 'node:path';
import {chromium,type Browser} from '@playwright/test';
import {freemem} from 'node:os';
import {translator} from '../../apps/web/src/i18n.js';
import {mockExamCopy} from '../../apps/web/src/mock-exam-copy.js';
import {assessmentCopy} from '../../apps/web/src/assessment-copy.js';
import {bounds} from './v3-layout.mts';
import {captureHttpErrors} from './v3-http.mts';

const v4=process.env.V4_CERTIFICATION==='1';
const base='http://localhost:5174',out=resolve(v4?'docs/v4-evidence/flows':'docs/v3-evidence/flows'),privateRoot=resolve('../../polyglot-workspace/v3-20261027');await mkdir(out,{recursive:true});
let browser:Browser|undefined;
const reports:any[]=[];
try{
 for(const mode of ['basic','cinematic'] as const)for(const locale of ['vi','en','zh'] as const)for(const width of [320,1440]){
  const key=`${mode}-${locale}-${width}`;if(process.env.V3_CASE_FILTER&&!key.includes(process.env.V3_CASE_FILTER))continue;
  browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const resources={isolation:'fresh Chrome per configuration',freeBytesBefore:freemem(),nodeRssBefore:process.memoryUsage().rss};
  const context=await browser.newContext({viewport:{width,height:1000}}),t=translator(locale),c=mockExamCopy(locale);
  const accountPath=resolve(privateRoot,'flow-account-'+key+'.json');let account:any;
  try{account=JSON.parse(await readFile(accountPath,'utf8'));}catch(error:any){if(error.code!=='ENOENT')throw error;}
  const request=async(path:string,method='GET',data?:unknown,expected=200)=>{
   const response=await context.request.fetch(base+'/api/v1'+path,{method,headers:{origin:base},...(data===undefined?{}:{data})});
   const body=await response.json();assert.equal(response.status(),expected,path+' '+body.error?.code);return body.data;
  };
  if(!account){account={email:'polyglot-v3-flow-'+randomUUID()+'@example.invalid',password:randomBytes(30).toString('base64url')+'aA7!',purpose:'Dedicated local V3 E2E fixture learner; no administrator role'};await request('/auth/register','POST',{name:'Polyglot V3 E2E',email:account.email,password:account.password,dateOfBirth:'2000-01-01',uiLocale:locale},201);await writeFile(accountPath,JSON.stringify(account,null,2)+'\n',{flag:'wx'});}
  else await request('/auth/login','POST',{email:account.email,password:account.password});
  await request('/me/preferences','PATCH',{presentationMode:'basic',uiLocale:locale,themeMode:'dark'});
    const page=await context.newPage(),errors:string[]=[],httpErrors:any[]=[],states:any[]=[];await page.bringToFront();let stage='boot';
    const hanziRequests:string[]=[];if(v4)page.on('request',request=>{if(request.url().includes('full-curriculum-hanzi-data-'))hanziRequests.push(request.url());});
  await page.addInitScript(()=>{document.addEventListener('click',event=>{const target=event.target instanceof Element?event.target:null;(window as any).__v3LastClick={tag:target?.tagName,className:target?.getAttribute('class'),text:target?.textContent?.slice(0,160),x:event.clientX,y:event.clientY};},true);});
  page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
   captureHttpErrors(page,httpErrors);
  page.on('dialog',dialog=>void dialog.accept());
   const snapshot=async(name:string)=>{
    await writeFile(resolve(out,'progress.json'),JSON.stringify({key,stage,snapshot:name,phase:'settling',at:new Date().toISOString()}));
    await page.waitForFunction(()=>document.fonts.status==='loaded',undefined,{timeout:5000});
    if(name==='vault-drawer')await page.waitForFunction(()=>{const panel=document.querySelector('.vault-drawer-panel');if(!panel)return false;const rect=panel.getBoundingClientRect();return rect.width>0&&rect.height>0&&rect.left>=-1&&rect.right<=innerWidth+1;},undefined,{timeout:5000});
    let previous='',stable=0,samples=0,layout:Awaited<ReturnType<typeof bounds>>|undefined;
    for(;samples<24;samples++){
     const check=await bounds(page,true),signature=check.scrollWidth+':'+check.geometry;
     stable=signature===previous?stable+1:0;previous=signature;
     const {geometry,...measured}=check;layout=measured;
     if(stable>=2)break;await page.waitForTimeout(75);
    }
    assert.ok(stable>=2,'Rendered text geometry did not stabilize: '+name);
    states.push({name,...layout,settlement:{strategy:'all-rendered-text-geometry',samples:samples+1,coordinateQuantum:0.25}});await page.screenshot({path:resolve(out,key+'-'+name+'.png'),fullPage:false});
    if(name==='zh-foundations-writing-1'){assert.equal(await page.locator('.app-shell').count(),1);const pad=page.getByTestId('hanzi-pad').first();await pad.locator('path').first().waitFor({state:'attached'});await pad.screenshot({path:resolve(out,key+'-hanzi-pad.png')});}
   };
  try{
   stage='login';await page.goto(base+'/#home');await page.locator('.app-shell').waitFor();await page.getByRole('button',{name:t('logout'),exact:true}).click();await page.locator('.auth-form').waitFor();
   if(v4)assert.equal(hanziRequests.length,0,'Auth must not fetch full Hanzi analysis');
   await page.locator('.auth-form input[type=email]').fill(account.email);await page.locator('.auth-form input[type=password]').fill(account.password);await page.locator('.auth-form button[type=submit]').click();await page.locator('.app-shell').waitFor();
   for(const courseId of ['en-everyday','zh-foundations']){
    await page.goto(base+'/#courses/'+courseId);await page.locator('.goal-options,.placement-card').first().waitFor();
    if(await page.locator('.goal-options').count()){await page.getByRole('button',{name:t('enroll'),exact:true}).click();await page.locator('.placement-card').waitFor();}
   }
   await request('/me/preferences','PATCH',{presentationMode:mode});await page.goto(base+'/#home');await page.reload();await page.locator(mode==='basic'?'.direct-action-deck':'.spatial-direct-deck').waitFor({timeout:25000});assert.equal(await page.locator('html').getAttribute('data-presentation-mode'),mode);await snapshot('home');
   stage='vault';await page.goto(base+'/#library');await page.locator('.vault-resource-card').first().waitFor();
   await Promise.all([page.waitForResponse(response=>response.url().includes('/vault?')&&response.url().includes('page=2')&&response.status()===200),page.locator('.vault-page-btn').last().click()]);
   await page.locator('.pillar-tab-btn').last().click();
   await Promise.all([page.waitForResponse(response=>response.url().includes('/vault?')&&response.url().includes('testbank-english-proficiency')&&response.status()===200),page.locator('.instant-search-box input').fill('testbank-english-proficiency')]);
   await page.locator('.vault-resource-card .study-topic-btn').first().click();await page.locator('.vault-drawer-panel .safe-markdown-viewport').waitFor();await snapshot('vault-drawer');
   await page.locator('.vault-drawer-panel').getByRole('button',{name:c.practice,exact:true}).click();await page.locator('.mock-exam-catalog').waitFor();
   assert.ok(decodeURIComponent(new URL(page.url()).hash).includes('testbank-english-proficiency-20-tests.md'));
   stage='mock';await page.locator('.mock-exam-card').filter({hasText:'Weekend Travel'}).getByRole('button',{name:c.begin,exact:true}).click();await page.locator('.mock-exam-workspace').waitFor();
   if(await page.locator('.mock-exam-result').count()===0){
    await page.getByRole('radio',{name:/B.*6:30 AM/}).check();await page.getByRole('button',{name:c.save,exact:true}).click();await page.getByTestId('mock-save-status').getByText(c.saved,{exact:true}).waitFor();await snapshot('mock-attempt');
    const attemptId=new URL(page.url()).hash.split('/').at(-1)!;const before=await request('/mock-attempts/'+attemptId);assert.equal(before.result,null);assert.doesNotMatch(JSON.stringify(before),/"correctOption"|"rationale"|"solutionMarkdown"/);
    await page.reload();await page.getByRole('radio',{name:/B.*6:30 AM/}).waitFor();assert.equal(await page.getByRole('radio',{name:/B.*6:30 AM/}).isChecked(),true);assert.equal((await request('/mock-attempts/'+attemptId)).expiresAt,before.expiresAt);
    await page.getByRole('button',{name:c.submit,exact:true}).click();await page.locator('.mock-exam-result').waitFor();const finished=await request('/mock-attempts/'+attemptId);assert.equal(finished.result.correct,1);assert.equal(finished.result.total,8);
   }
   await snapshot('mock-result');
    if(v4){await page.getByTestId('mock-subjective-feedback').waitFor();assert.ok(await page.locator('.mock-rubric-feedback input[type=checkbox]').count()>=4);await snapshot('mock-rubric');}
   for(const courseId of ['en-everyday','zh-foundations']){
    if(v4&&courseId==='zh-foundations')assert.equal(hanziRequests.length,0,'English track must not fetch full Hanzi analysis');
    stage=courseId+'-enroll';await page.goto(base+'/#courses/'+courseId);await page.locator('.goal-options,.placement-card').first().waitFor();
    if(await page.locator('.goal-options').count()){await page.getByRole('button',{name:t('enroll'),exact:true}).click();await page.locator('.placement-card').waitFor();}
    const course=await request('/courses/'+courseId);assert.equal(course.lessons.length,20);await page.locator('.supplemental-summary-bar').first().click();await page.locator('.supplemental-card-item').first().waitFor();await snapshot(courseId+'-supplements');
    await page.locator('.supplemental-card-item').first().click();await page.locator('.lesson-layout').waitFor();await snapshot(courseId+'-supplement-lesson');
    const supplementId=new URL(page.url()).hash.split('/').at(-1)!;
    stage=courseId+'-writing';let selected:any;
    for(const summary of [{id:supplementId},...course.lessons]){const lesson=await request('/lessons/'+summary.id);if(lesson.unit?.tasks.some((task:any)=>task.kind==='writing'&&(!task.practiceTier||task.practiceTier==='paragraph'))){selected=lesson;break;}}
    assert.ok(selected,'An authored paragraph lesson is required for the three-step writing flow');assert.ok(selected.targetCharacters.length||selected.keyWordsForWriting.length);
    await page.goto(base+'/#lesson/'+selected.id);await page.locator('.lesson-layout').waitFor();
    const optional=page.locator('details.optional-writing').first();if(await optional.count())await optional.locator('summary').click();
    const writing=page.locator('.guided-writing-progression-wrapper').first();await writing.waitFor();assert.equal(await writing.locator('.stepper-step-pill').count(),3);await snapshot(courseId+'-writing-1');
    if(courseId==='zh-foundations'){
     const variants=writing.getByTestId('chinese-script-variant-switch');await variants.locator('button').nth(2).click();assert.equal(await page.evaluate(()=>localStorage.getItem('polyglot.chinese-script-variant')),'both');await snapshot('zh-script-dual');
     await writing.locator('.sino-vietnamese-tag.clickable').first().click();await page.getByTestId('morpheme-inspector-modal').waitFor();await snapshot('zh-morpheme-inspector');await page.locator('.inspector-close-btn').click();await variants.locator('button').first().click();
    }
    await writing.locator('.stepper-step-pill').nth(1).click();await snapshot(courseId+'-writing-2');await writing.locator('.stepper-step-pill').nth(2).click();await snapshot(courseId+'-writing-3');
    stage=courseId+'-placement';await page.goto(base+'/#placement/'+courseId);await page.locator('.placement-preparation,.assessment-workspace,.placement-breakdown-card').first().waitFor();
    if(await page.locator('.placement-breakdown-card').count()){await page.getByRole('button',{name:assessmentCopy(locale).retake,exact:true}).click();await page.locator('.placement-preparation').waitFor();}
    if(await page.locator('.placement-preparation').count()){
     await page.locator('.placement-preparation').getByRole('button',{name:c.practice,exact:true}).click();await page.locator('.mock-exam-catalog').waitFor();await page.goto(base+'/#placement/'+courseId);
     await page.locator('.placement-preparation,.placement-breakdown-card').first().waitFor();
     if(await page.locator('.placement-breakdown-card').count()){await page.getByRole('button',{name:assessmentCopy(locale).retake,exact:true}).click();await page.locator('.placement-preparation').waitFor();}
     await page.locator('.placement-preparation button.primary').click();
    }
    await page.locator('.assessment-workspace,.placement-breakdown-card').first().waitFor();
    if(await page.locator('.assessment-workspace').count()){
     const fullscreen=page.locator('.exam-fullscreen-notice button');if(await fullscreen.count())await fullscreen.click();
     const tabs=page.locator('.skill-step-pill');assert.equal(await tabs.count(),4);
     await tabs.nth(0).click();await page.locator('audio').first().evaluate(async(audio:HTMLAudioElement)=>{await audio.play();audio.pause();});await snapshot(courseId+'-listening');
     await tabs.nth(1).click();assert.equal(await page.locator('.answer-options button').count(),4);await page.locator('.answer-options button').first().click();await snapshot(courseId+'-reading');
     await tabs.nth(2).click();await page.locator('.attempt-card fieldset input:not([type=checkbox]),.attempt-card fieldset textarea').first().fill(courseId.startsWith('zh')?'我喜欢学习中文。':'I enjoy learning English.');await snapshot(courseId+'-typing');
     await page.locator('.mode-tab-btn').nth(1).click();await page.locator('.handwriting-placement-deck').waitFor();await snapshot(courseId+'-handwriting');
     await tabs.nth(3).click();assert.equal(await page.locator('.consent-checkbox-row input').isChecked(),false);await page.locator('.skip-speaking-btn').click();await page.locator('.speaking-skipped-notice').waitFor();await snapshot(courseId+'-speaking-skip');
     await page.locator('.attempt-card .action-row button.primary').click();await page.locator('.placement-breakdown-card').waitFor({timeout:15000});
    }
    assert.ok(!/%/.test(await page.getByTestId('skill-meter-speaking').locator('.skill-score-pill').innerText()),'Skipped Speaking must not show a fake percentage');await snapshot(courseId+'-placement-result');
   }
    if(v4){
      stage='srs-persistence';await page.goto(base+'/#srs');await page.getByTestId('quick-srs-warmup').waitFor();await page.locator('.srs-main-term').waitFor();
      const reviewRequest=page.waitForRequest(request=>request.url().endsWith('/srs/review')&&request.method()==='POST');
      const reviewResponse=page.waitForResponse(response=>response.url().endsWith('/srs/review')&&response.status()===200);
      await page.locator('.srs-rate-easy').click();const command=(await reviewRequest).postDataJSON();const persisted=(await(await reviewResponse).json()).data;assert.equal(persisted.itemId,command.itemId);assert.ok(persisted.reviewCount>=1);assert.equal(persisted.algorithm,'fsrs-lite-v1');
      await page.reload();await page.getByTestId('quick-srs-warmup').waitFor();const deck=await request('/srs/deck?courseId='+command.courseId+'&limit=100');assert.ok(!deck.items.some((item:any)=>item.itemId===command.itemId),'A future card must stay out of the due deck after reload');await snapshot('srs-persistent');
      stage='clinic-retry';await page.goto(base+'/#clinic');await page.getByTestId('clinic-server-item').first().waitFor();const clinic=await request('/clinic/mistakes?limit=20');assert.ok(clinic.items.length);await page.getByTestId('clinic-server-item').first().getByRole('button').first().click();await page.getByTestId('clinic-retry-exercise').waitFor();
       const selectedId=new URL(page.url()).hash.split('/').at(-1)!;const selected=await request('/clinic/mistakes/'+selectedId);await page.waitForFunction(()=>document.activeElement?.tagName==='TEXTAREA');await page.getByTestId('clinic-retry-exercise').locator('textarea').fill(selected.expectedAnswer);await page.getByTestId('clinic-compare').click();await snapshot('clinic-retry');
      const resolveResponse=page.waitForResponse(response=>response.url().endsWith('/clinic/mistakes/'+selectedId+'/resolve')&&response.status()===200);await page.getByTestId('clinic-server-item').getByRole('button').last().click();await resolveResponse;await page.getByTestId('clinic-empty').waitFor();assert.equal((await request('/clinic/mistakes?limit=100')).totalCount,clinic.totalCount-1);
      assert.ok(hanziRequests.length>=1,'Chinese study must actually fetch the lazy data');
    }
    const record={key,passed:errors.length===0&&httpErrors.length===0&&states.every(value=>value.scrollWidth<=value.width+1&&!value.issues.length),states,errors,httpErrors,...(v4?{hanziRequests}:{}),resources:{...resources,freeBytesAfter:freemem(),nodeRssAfter:process.memoryUsage().rss}};reports.push(record);await writeFile(resolve(out,'flows.json'),JSON.stringify({at:new Date().toISOString(),reports},null,2)+'\n');
   console.log(JSON.stringify({key,passed:record.passed,states:states.length,layoutIssues:states.flatMap(state=>state.issues).length,errors,httpErrors}));
  }catch(error){const diagnostic=await page.evaluate(()=>({url:location.href,scrollX,scrollY,lastClick:(window as any).__v3LastClick,modals:Array.from(document.querySelectorAll('[data-testid="morpheme-inspector-modal"]')).map(element=>({display:getComputedStyle(element).display,visibility:getComputedStyle(element).visibility,opacity:getComputedStyle(element).opacity,rect:element.getBoundingClientRect().toJSON(),parent:element.parentElement?.tagName,html:element.outerHTML.slice(0,300)}))})).catch(()=>null);await page.screenshot({path:resolve(out,key+'-FAILED.png'),fullPage:false}).catch(()=>{});await writeFile(resolve(out,key+'-failure.json'),JSON.stringify({stage,error:String(error),states,errors,httpErrors,diagnostic},null,2)+'\n');throw error;}
  finally{await context.close();await browser.close();browser=undefined;}
 }
 assert.ok(reports.length&&reports.every(report=>report.passed),'Live flow failures retained in flows.json');
}finally{await browser?.close();}
