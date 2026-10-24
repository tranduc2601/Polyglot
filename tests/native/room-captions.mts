import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { chromium, expect } from '@playwright/test';

// An injected protocol fixture, not evidence of ASR/translation model quality.
const output = resolve('.data/room-captions');
mkdirSync(output, { recursive: true });
const findings: {name: string; passed: boolean; error?: string}[] = [];
async function check(name: string, run: () => unknown) {
  try { await run(); findings.push({name, passed:true}); }
  catch(error) { findings.push({name,passed:false,error:String(error)}); }
}
let Processor: any;
const frames: Float32Array[] = [];
vm.runInNewContext(readFileSync('apps/web/src/caption-processor.js','utf8'), {
 sampleRate:16000, Float32Array, Math,
 AudioWorkletProcessor:class {port={postMessage:(data:Float32Array)=>frames.push(structuredClone(data))};},
 registerProcessor:(_name:string, ctor:any)=>{Processor=ctor;},
});
await check('processor emits exactly four seconds and suppresses silence',()=>{
 const processor=new Processor();
 const block=new Float32Array(128).fill(.1);
 for(let i=0;i<499;i++) processor.process([[block]]);
 assert.equal(frames.length,0);
 processor.process([[block]]);
 assert.equal(frames.length,1);assert.equal(frames[0]!.length,64000);
 for(let i=0;i<500;i++) processor.process([[new Float32Array(128)]]);
 assert.equal(frames.length,1);
});
if(!process.argv.includes('--processor-only')) {
const memory=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-Command','Get-CimInstance Win32_OperatingSystem | Select-Object FreePhysicalMemory,FreeVirtualMemory | ConvertTo-Json -Compress'],{encoding:'utf8',windowsHide:true}));
assert.ok(memory.FreePhysicalMemory>=4194304&&memory.FreeVirtualMemory>=6291456,'RESOURCE_ADMISSION_REJECTED: browser not launched');
const fixture=resolve(output,'fixture.tsx');
writeFileSync(fixture, `import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {useRoomCaptions} from '../../apps/web/src/use-room-captions.js';
const native=window.AudioContext, oscillatorContext=new native(), destination=oscillatorContext.createMediaStreamDestination(), tone=oscillatorContext.createOscillator();
tone.connect(destination);tone.start();void oscillatorContext.resume();
window.getUserMediaCalls=0; navigator.mediaDevices.getUserMedia=async()=>{window.getUserMediaCalls++;throw Error('Unexpected device acquisition');};
window.captureContexts=[];window.AudioContext=class extends native{constructor(...args){super(...args);window.captureContexts.push(this);}};
window.captureTrack=destination.stream.getAudioTracks()[0];
function Fixture(){const [roomId,setRoom]=useState('room-a'),[active,setActive]=useState(true),[microphone,setMicrophone]=useState(true),[locale,setLocale]=useState('en');
window.captionFixture={setRoom,setActive,setMicrophone,setLocale};
const result=useRoomCaptions({roomId,active,stream:destination.stream,microphone,ownerId:'owner',locale});
return <section className="practice-media"><div id="controls">{result.button}{result.settings}</div><div id="local">{result.localCaption}</div><div id="remote">{result.remoteCaption}</div></section>;
}createRoot(document.getElementById('root')).render(<Fixture/>);`);
const origin=process.env.CAPTION_FIXTURE_ORIGIN??'http://127.0.0.1:5199';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
try {
 const page=await browser.newPage();
 const errors:string[]=[];page.on('pageerror',error=>errors.push(String(error)));
 await page.route('**/__room_caption_fixture',route=>route.fulfill({contentType:'text/html',body:`<html><head><script type="module">import RefreshRuntime from '/@react-refresh';RefreshRuntime.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};window.$RefreshSig$=()=>type=>type;window.__vite_plugin_react_preamble_installed__=true;</script></head><body><div id="root"></div><script type="module" src="/@fs/${fixture.replaceAll('\\','/')}"></script></body></html>`}));
 type Request={room:string;method:string;body:any;at:number};
 let requests:Request[]=[], captions:any[]=[], translationDelay=0, translating=0, maxTranslations=0, updateCaptions=false, polls=0, serverOffset=0;
 const makeCaption=(id:string,speakerId:string)=>({id,speakerId,epoch:speakerId+'-epoch',text:'source-'+id,sourceLanguage:'en',createdAt:new Date(Date.now()+serverOffset).toISOString()});
 await page.route('**/api/v1/tutor/rooms/*/captions**',async route=>{
  const r=route.request(),url=new URL(r.url()),room=url.pathname.split('/')[5]!;
  const body=r.method()==='GET'?null:r.postDataJSON();requests.push({room,method:r.method(),body,at:Date.now()});
  let data:any;
  if(url.pathname.endsWith('/translate')){
   translating++;maxTranslations=Math.max(maxTranslations,translating);
   await new Promise(resolve=>setTimeout(resolve,translationDelay));translating--;
   data={text:'translated-'+body.captionId};
  }else if(url.pathname.endsWith('/audio'))data=makeCaption('uploaded','owner');
  else{
   if(r.method()==='GET'&&updateCaptions) {polls++;captions=[makeCaption('local-fixed','owner'),makeCaption('remote-'+polls,'peer')];}
   data={serverTime:new Date(Date.now()+serverOffset).toISOString(),state:{enabled:true,epoch:body?.epoch??'test-epoch',sourceLanguage:'en'},captions,available:{recognition:true,translation:true}};
  }
  await route.fulfill({json:{data}}).catch(()=>{});
 });
 async function reset(){requests=[];captions=[];translationDelay=0;updateCaptions=false;polls=0;maxTranslations=0;translating=0;serverOffset=0;await page.goto(origin+'/__room_caption_fixture');await expect(page.getByRole('button',{name:'Live captions'})).toBeVisible();}
 async function enable(){await page.getByRole('button',{name:'Live captions'}).click();}
 for(const locale of ['vi','en','zh'])await check(`${locale}: caption controls retain explicit consent without implementation commentary`,async()=>{
  await reset();await enable();await page.evaluate(value=>(window as any).captionFixture.setLocale(value),locale);
  const settings=page.locator('.practice-caption-settings');
  await expect(settings).toBeVisible();await expect(settings.getByRole('checkbox')).not.toBeChecked();
  await expect(settings.getByRole('combobox')).toHaveCount(2);
  await expect(settings).not.toContainText(/4-second|4 giây|每4秒|PCM|Whisper|Ollama/);
 });
 await check('default off, explicit voice consent, actual worklet WAV, revoke preserves capture track',async()=>{
  await reset();await page.waitForTimeout(200);assert.equal(requests.length,0);
  await enable();await expect(page.getByRole('checkbox')).not.toBeChecked();
  await page.waitForTimeout(150);assert.equal(requests.some(r=>r.method==='PATCH'&&r.body.enabled),false);
  await page.getByRole('checkbox').check();
  await expect.poll(()=>requests.filter(r=>r.body?.wav).length,{timeout:8000}).toBeGreaterThan(0);
  const audio=requests.find(r=>r.body?.wav)!,wav=Buffer.from(audio.body.wav,'base64');
  assert.equal(wav.toString('ascii',0,4),'RIFF');assert.equal(wav.readUInt32LE(24),16000);assert.equal(wav.readUInt32LE(40),128000);assert.equal(audio.body.sequence,1);
  await page.getByRole('checkbox').uncheck();
  await expect.poll(()=>requests.filter(r=>r.method==='PATCH'&&r.body.enabled===false).length).toBeGreaterThan(0);
  await expect.poll(()=>page.evaluate(()=>(window as any).captureContexts.every((c:AudioContext)=>c.state==='closed'))).toBe(true);
  assert.deepEqual(await page.evaluate(()=>({ready:(window as any).captureTrack.readyState,calls:(window as any).getUserMediaCalls})),{ready:'live',calls:0});
  const count=requests.filter(r=>r.body?.wav).length;await page.waitForTimeout(450);assert.equal(requests.filter(r=>r.body?.wav).length,count);
  await page.getByRole('checkbox').check();await expect.poll(()=>page.evaluate(()=>(window as any).captureContexts.length)).toBeGreaterThan(1);
  await page.evaluate(()=>(window as any).captionFixture.setMicrophone(false));await expect.poll(()=>page.evaluate(()=>(window as any).captureContexts.every((c:AudioContext)=>c.state==='closed'))).toBe(true);
  assert.equal(await page.evaluate(()=>(window as any).captureTrack.readyState),'live');
 });
 await check('room change requires fresh consent without transient enable',async()=>{
  await reset();await enable();await page.getByRole('checkbox').check();await expect.poll(()=>requests.filter(r=>r.body?.enabled).length).toBe(1);
  await page.evaluate(()=>(window as any).captionFixture.setRoom('room-b'));await page.waitForTimeout(350);
  assert.equal(requests.some(r=>r.room==='room-b'&&r.method==='PATCH'&&r.body.enabled),false);
  await expect(page.getByRole('button',{name:'Live captions'})).toHaveAttribute('aria-pressed','false');
  await enable();await expect(page.getByRole('checkbox')).not.toBeChecked();await expect(page.locator('#local')).not.toContainText('source-');
 });
 await check('CC off resets consent and transcript; ended room clears both slots',async()=>{
  await reset();captions=[makeCaption('local-one','owner'),makeCaption('remote-one','peer')];await enable();
  await expect(page.locator('#local')).toContainText('source-local-one');await expect(page.locator('#remote')).toContainText('source-remote-one');
  await page.getByRole('checkbox').check();await expect.poll(()=>page.evaluate(()=>(window as any).captureContexts.length)).toBeGreaterThan(0);
  await enable();await expect(page.locator('#local')).toBeEmpty();await expect(page.locator('#remote')).toBeEmpty();
  await expect.poll(()=>page.evaluate(()=>(window as any).captureContexts.every((c:AudioContext)=>c.state==='closed'))).toBe(true);assert.equal(await page.evaluate(()=>(window as any).captureTrack.readyState),'live');
  captions=[];await enable();await expect(page.getByRole('checkbox')).not.toBeChecked();await expect(page.locator('#local')).not.toContainText('source-');
  await page.evaluate(()=>(window as any).captionFixture.setActive(false));await expect(page.locator('#local')).toBeEmpty();await expect(page.locator('#remote')).toBeEmpty();
 });
 await check('translation stays sequential and completes speaker pairs during new ASR chunks',async()=>{
  await reset();updateCaptions=true;translationDelay=1600;await enable();
  await page.getByLabel('Translate into').selectOption('vi');
  await expect(page.locator('#local')).toContainText('translated-local-fixed',{timeout:7000});
  await expect(page.locator('#remote')).toContainText('translated-remote-',{timeout:9000});
  assert.equal(maxTranslations,1);
  const pair=await page.locator('#remote p').allTextContents();assert.equal(pair.length,2);assert.equal(pair[1],pair[0]!.replace('source-','translated-'));
  const localRequests=requests.filter(r=>r.body?.captionId==='local-fixed');assert.equal(localRequests.length,1);
 });
 await check('expired or revoked captions cannot return from the local translation cache',async()=>{
  await reset();captions=[makeCaption('old','owner')];await enable();await page.getByLabel('Translate into').selectOption('vi');
  await expect(page.locator('#local')).toContainText('translated-old');
  captions=[];await expect(page.locator('#local')).toContainText('Waiting for consented speech');
  translationDelay=2500;captions=[makeCaption('fresh','owner')];
  await expect(page.locator('#local')).toContainText('source-fresh');
  await expect(page.locator('#local')).not.toContainText('translated-old');
 });
 await check('translation cache expires by server time while newer speech keeps the same epoch',async()=>{
  await reset();captions=[makeCaption('aged','owner')];await enable();await page.getByLabel('Translate into').selectOption('vi');
  await expect(page.locator('#local')).toContainText('translated-aged');
  serverOffset=121000;translationDelay=2500;captions=[makeCaption('current','owner')];
  await expect(page.locator('#local')).toContainText('source-current');
  await expect(page.locator('#local')).not.toContainText('translated-aged');
 });
 await check('no uncaught native browser errors',()=>assert.deepEqual(errors,[]));
 await page.screenshot({path:resolve(output,'caption-fixture.png'),fullPage:true});
}finally{await browser.close();}
}
writeFileSync(resolve(output,process.argv.includes('--processor-only')?'processor.json':'hook.json'),JSON.stringify({verifiedAt:new Date().toISOString(),injectedProtocol:true,noModelCalls:true,findings},null,2));
console.log(JSON.stringify(findings,null,2));
process.exitCode=findings.some(f=>!f.passed)?1:0;
