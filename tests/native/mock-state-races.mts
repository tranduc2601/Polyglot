import assert from 'node:assert/strict';
import {build} from 'vite';
import {createServer} from 'node:http';
import {chromium,type Page,type Route} from '@playwright/test';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
const base='http://127.0.0.1:5192',reports:any[]=[];
const harness=`import React from 'react';import {createRoot} from 'react-dom/client';import {useMockExamState} from ${JSON.stringify(resolve('apps/web/src/mock-exam-state.ts').replaceAll('\\','/'))};function Harness(){const state=useMockExamState('11111111-1111-4111-8111-111111111111','fixture-learner');window.hook=state;return React.createElement('pre',{id:'state'},JSON.stringify({attempt:state.attempt,answers:state.answers,busy:state.busy,status:state.status,error:state.error?.message}));}createRoot(document.getElementById('root')).render(React.createElement(Harness));`;
const built=await build({configFile:false,root:resolve('.'),logLevel:'error',define:{'process.env.NODE_ENV':'"production"'},build:{write:false,minify:false,rolldownOptions:{input:'virtual:hook-harness',output:{inlineDynamicImports:true}}},plugins:[{name:'hook-harness',resolveId(id){if(id==='virtual:hook-harness')return '\0hook-harness';},load(id){if(id==='\0hook-harness')return harness;}}]});
const output=Array.isArray(built)?built[0]:built;if(!('output' in output))throw Error('Expected in-memory hook bundle');const code=output.output.filter(item=>item.type==='chunk').map(item=>item.code).join('\n');
const server=createServer((req,res)=>{if(req.url==='/harness'){res.setHeader('content-type','text/html');res.end('<div id="root"></div><script type="module" src="/harness.js"></script>');}else if(req.url==='/harness.js'){res.setHeader('content-type','text/javascript');res.end(code);}else{res.statusCode=503;res.end('Isolated fixture guard; no proxy or filesystem serving');}});await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(5192,'127.0.0.1',resolve);});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const snapshot=(stage=1,revision=0,answers={})=>({id:'11111111-1111-4111-8111-111111111111',scope:'mock-exam',form:{id:'fixture',title:'Protocol fixture only'},questions:[{id:'q'+stage}],passages:[],subjectiveTasks:[],adaptive:{currentStage:stage,totalStages:3,maximumQuestions:100},answers,revision,serverTime:new Date().toISOString(),expiresAt:new Date(Date.now()+900000).toISOString(),result:null});
const state=(page:Page)=>page.locator('#state').textContent().then(text=>JSON.parse(text!));
async function until(check:()=>Promise<boolean>){for(let i=0;i<100;i++){if(await check())return;await new Promise(resolve=>setTimeout(resolve,25));}throw Error('Fixture state did not settle');}
async function setup(handler:(route:Route)=>Promise<void>,stored?:unknown){const context=await browser.newContext();if(stored)await context.addInitScript(value=>sessionStorage.setItem('polyglot.mock-draft:fixture-learner:11111111-1111-4111-8111-111111111111',JSON.stringify(value)),stored);await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());await context.route('**/api/v1/**',handler);const page=await context.newPage();page.setDefaultTimeout(5000);page.on('pageerror',error=>console.error('Harness page error: '+error.message));await page.goto(base+'/harness');await until(async()=>!!(await state(page)).attempt);return {page,context};}
const call=(page:Page,method:string,...args:unknown[])=>page.evaluate(({method,args})=>(window as any).hook[method](...args),{method,args});
try{
 for(const name of ['late-poll','stage-during-save','retry-after-edit','restored-old-stage']){
  try{
   console.log('BEGIN '+name);
   let held:Route|undefined,hold=false,stage=name==='restored-old-stage'?2:1,revision=name==='restored-old-stage'?5:0,failFirst=true;const commands:any[]=[];
   const {page,context}=await setup(async route=>{
    const request=route.request();console.log(name+' '+request.method());if(request.method()==='GET'){if(hold){held=route;hold=false;return;}await route.fulfill({json:{data:snapshot(stage,revision)}});return;}
    if(request.method()==='PUT'){if(name==='stage-during-save'){held=route;return;}revision++;await route.fulfill({json:{data:{answers:request.postDataJSON().answers,revision,serverTime:new Date().toISOString()}}});return;}
    const command=request.postDataJSON();commands.push(command);
    if(name==='retry-after-edit'&&failFirst){failFirst=false;await route.fulfill({status:503,json:{error:{code:'SERVICE_UNAVAILABLE',message:'Deliberate fixture transport failure'}}});return;}
    if(command.expectedStage!==stage||command.expectedRevision!==revision){await route.fulfill({status:409,json:{error:{code:'MOCK_STAGE_CONFLICT',message:'Stale command'}}});return;}
    stage++;revision++;await route.fulfill({json:{data:snapshot(stage,revision)}});
   },name==='restored-old-stage'?{answers:{q1:'B'},revision:0,stage:1}:undefined);
   try{
    if(name==='late-poll'){
     hold=true;const pending=call(page,'retry');await until(async()=>!!held);await call(page,'advance');await call(page,'edit','q2','B');await held!.fulfill({json:{data:snapshot(1,0)}});await pending;
     const value=await state(page);assert.equal(value.attempt.adaptive.currentStage,2,'A delayed old-stage GET must not rewind the UI');assert.equal(value.answers.q2,'B','New-stage draft must survive stale GET');
    }else if(name==='stage-during-save'){
     await call(page,'edit','q1','B');const pending=call(page,'advance');await until(async()=>!!held);stage=2;revision=5;await call(page,'retry');await held!.fulfill({json:{data:{answers:{q1:'B'},revision:1,serverTime:new Date().toISOString()}}});await pending;
     assert.equal(commands.length,0,'A click for stage1 must not advance stage2 after a cross-tab change during save');assert.equal((await state(page)).attempt.adaptive.currentStage,2);
    }else if(name==='retry-after-edit'){
     await call(page,'edit','q1','B');await call(page,'advance');assert.equal(commands.length,1);await call(page,'edit','q1','C');await call(page,'advance');
     assert.equal(commands.length,2);assert.equal(commands[1].expectedRevision,2,'Edited draft needs a command bound to its newly saved revision');assert.notEqual(commands[1].requestId,commands[0].requestId);assert.equal((await state(page)).attempt.adaptive.currentStage,2);
    }else{const value=await state(page);assert.deepEqual(value.answers,{},'An obsolete stage1 local draft must not replace stage2 server answers or offer keep-draft');assert.equal(value.status,'saved');assert.equal(value.attempt.adaptive.currentStage,2);}
    reports.push({name,passed:true});
   }finally{await context.close();}
   }catch(error){console.log(name+' FAILED '+String(error));reports.push({name,passed:false,error:String(error)});}
 }
 await mkdir('docs/v3-evidence/checks',{recursive:true});await writeFile('docs/v3-evidence/checks/mock-state-races.json',JSON.stringify({at:new Date().toISOString(),scope:'Actual React hook in native Chrome; isolated dummy protocol fixture, no proxy/main traffic',reports},null,2)+'\n');console.log(JSON.stringify(reports));assert.ok(reports.every(report=>report.passed));
}finally{await browser.close();await new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve()));}
