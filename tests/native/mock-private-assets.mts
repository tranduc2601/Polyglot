import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {createServer} from 'vite';
import {resolve} from 'node:path';
const server=await createServer({configFile:resolve('apps/web/vite.config.ts'),logLevel:'silent',server:{host:'127.0.0.1',port:5188,strictPort:true}});await server.listen();
const base='http://127.0.0.1:5188',index=JSON.parse(await readFile('data/testbank/index.json','utf8')),form=index.forms[0];
const path=`/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/data/testbank/forms/${form.id}.${form.revision}.json`;
try{
for(const suffix of ['','?raw','?import','?raw&import']){
  const response=await fetch(base+path+suffix);await response.body?.cancel();
  console.log(JSON.stringify({variant:suffix,privateFormStatus:response.status}));
  assert.equal(response.status,403,'Private grading artifacts must not be served by Vite filesystem URLs');
}
const icon=await fetch(base+'/favicon.svg');assert.equal(icon.status,200);assert.match(icon.headers.get('content-type')??'',/image\/svg/);await icon.body?.cancel();
}finally{await server.close();}
