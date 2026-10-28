import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,type Page} from '@playwright/test';

const v4=process.env.V4_CERTIFICATION==='1';
const base='http://localhost:5174',out=resolve(v4?'docs/v4-evidence/e2e':'docs/v3-evidence/e2e');await mkdir(out,{recursive:true});
const qa=JSON.parse(await readFile('../../polyglot-workspace/v3-20261027/qa-account.json','utf8'));
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const reports:unknown[]=[];
import {bounds} from './v3-layout.mts';
import {captureHttpErrors} from './v3-http.mts';

try{
 for(const mode of ['basic','cinematic'] as const)for(const locale of ['vi','en','zh'] as const)for(const width of [320,1440]){
  const key=`${mode}-${locale}-${width}`,errors:string[]=[],httpErrors:{url:string;status:number}[]=[];
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'no-preference'});
  await context.addCookies(qa.cookie.split('; ').map((pair:string)=>{const at=pair.indexOf('=');return {name:pair.slice(0,at),value:pair.slice(at+1),url:base,httpOnly:true,sameSite:'Lax' as const};}));
  const pref=await context.request.patch(base+'/api/v1/me/preferences',{headers:{origin:base},data:{presentationMode:mode,uiLocale:locale,themeMode:'dark'}});assert.equal(pref.status(),200);
  const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  captureHttpErrors(page,httpErrors);
  const routes=[];
  for(const route of ['home','courses','library','mock-exams','history','settings','practice','rankings','workshop',...(v4?['srs','clinic']:[])]){
   await page.goto(base+'/#'+route);
   await page.locator(mode==='cinematic'&&route==='home'?'.spatial-world-universe':'.app-shell').waitFor({timeout:30000});
   assert.equal(await page.locator('html').getAttribute('data-presentation-mode'),mode);
   if(mode==='cinematic')await page.locator('canvas').first().waitFor();
   await page.waitForLoadState('networkidle',{timeout:15000}).catch(()=>{});
   await page.waitForTimeout(350);
   const check=await bounds(page);const item={route,...check};routes.push(item);
   await page.screenshot({path:resolve(out,key+'-'+route+'.png'),fullPage:true});
   console.log(JSON.stringify({key,route,scrollWidth:check.scrollWidth,textOverflow:check.issues.length,examples:check.issues.slice(0,3)}));
  }
  const record={key,routes,errors,httpErrors};reports.push(record);await writeFile(resolve(out,'matrix.json'),JSON.stringify({at:new Date().toISOString(),reports},null,2)+'\n');
  await context.close();
 }
 assert.ok(reports.every((record:any)=>record.errors.length===0&&record.httpErrors.length===0&&record.routes.every((route:any)=>route.scrollWidth<=route.width+1&&route.issues.length===0)),'Matrix failures: see retained matrix.json');
}finally{await browser.close();}
