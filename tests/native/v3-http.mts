import type {Page} from '@playwright/test';
export function captureHttpErrors(page:Page,errors:unknown[]){
 page.on('requestfailed',request=>{const code=request.failure()?.errorText;if(code&&code!=='net::ERR_ABORTED')errors.push({url:new URL(request.url()).pathname,status:0,code});});
 page.on('response',response=>{
  if(response.status()<400)return;
  const record:{url:string;status:number;code?:string;message?:string}={url:new URL(response.url()).pathname,status:response.status()};errors.push(record);
  void response.json().then(body=>{if(typeof body.error?.code==='string')record.code=body.error.code;if(typeof body.error?.message==='string')record.message=body.error.message.slice(0,240);}).catch(()=>{});
 });
}
