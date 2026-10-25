import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
import { assistantCopy } from "../../apps/web/src/assistant-copy.js";
const out=resolve(process.argv[2]??".data/public-assistant-live");
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:"C:/Program Files/Google/Chrome/Application/chrome.exe",headless:true,args:["--disable-gpu"]});
const results: { locale:string;mode:string;passed:boolean;error?:string;guides?:number }[]=[];
try {
  for(const locale of ["vi","en","zh"] as const) for(const mode of ["basic","cinematic"]) {
    const context=await browser.newContext({reducedMotion:"reduce"});
    await context.addInitScript(({locale,mode})=>{
      localStorage.setItem("polyglot.locale",locale);localStorage.setItem("polyglot.presentation.active",mode);localStorage.setItem("polyglot.presentation.guest",mode);
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type:string,...args:any[]){return type.startsWith("webgl")?null:(original as any).call(this,type,...args);} as typeof original;
    },{locale,mode});
    const page=await context.newPage(), calls: string[]=[];
    page.on("request",request=>{if(new URL(request.url()).pathname.startsWith("/api/v1/tutor/")) calls.push(request.url());});
    try {
      await page.goto("http://localhost:5173/#home",{waitUntil:"networkidle"});
      await page.locator(".assistant-bubble").waitFor();
      assert.equal(calls.length,0,"guest startup must make no Tutor request");
      const copy=assistantCopy(locale);
      await page.getByRole("button",{name:copy.globalTitle,exact:true}).click();
      const panel=page.getByRole("dialog",{name:copy.globalTitle,exact:true});
      for(const label of Object.values(copy.topics)) {
        const response=page.waitForResponse(response=>response.url().includes("/api/v1/tutor/product-help?"));
        await panel.getByRole("button",{name:label,exact:true}).click();
        const actual=await response;assert.equal(actual.status(),200);
        const guide=(await actual.json()).data;
        assert.equal(guide.source,"product_guide");assert.equal(guide.liveAI,false);assert.ok(guide.answer.length>20);
        await panel.locator(".assistant-answer").filter({hasText:guide.answer}).waitFor();
      }
      assert.equal(await panel.getByRole("textbox").count(),0);
      assert.equal(calls.length,4);assert.ok(calls.every(url=>url.includes("/product-help?")));
      results.push({locale,mode,passed:true,guides:4});
    } catch(error){results.push({locale,mode,passed:false,error:String(error)});}
    finally {await context.close();writeFileSync(resolve(out,"results.json"),JSON.stringify(results,null,2));}
  }
} finally {await browser.close();}
console.log(JSON.stringify(results,null,2));assert.ok(results.length===6&&results.every(item=>item.passed));
