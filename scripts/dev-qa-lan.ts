import {createServer as httpsServer} from 'node:https';
import {createServer as httpServer,request as httpRequest} from 'node:http';
import {readFileSync} from 'node:fs';
import {networkInterfaces} from 'node:os';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {publicQaPath} from './qa-lan-path.js';

const directory=fileURLToPath(new URL('../.data/local-lan-qa/',import.meta.url));
const metadata=JSON.parse(readFileSync(join(directory,'metadata.json'),'utf8').replace(/^\uFEFF/,''));
const address=process.argv[2]??metadata.address;
if(!Object.values(networkInterfaces()).flat().some(entry=>entry&&entry.address===address&&!entry.internal&&entry.family==='IPv4')||! /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address))throw Error('Use this laptop private LAN IPv4 address');
if(metadata.address!==address||Date.parse(metadata.expires)<=Date.now())throw Error('Prepare a valid local QA certificate for this LAN address first');
const tls={pfx:readFileSync(join(directory,'server.pfx')),passphrase:readFileSync(join(directory,'server.secret'),'utf8')};
const servers:ReturnType<typeof httpsServer>[]=[];
const bindings=[{port:5446,target:5196,label:'P09'},{port:5445,target:5199,label:'P10'}];
for(const {target} of bindings){
 const response=await fetch(`http://127.0.0.1:${target}/api/v1/status`,{signal:AbortSignal.timeout(3000)});
 if(!response.ok||!Object.values((await response.json()).data.services).every(value=>value==='ready'))throw Error(`QA ${target} backend is not ready`);
}
for(const {port,target,label} of bindings){
 const origin=`https://${address}:${port}`;
 const server=httpsServer(tls,(incoming,outgoing)=>{
  if(!publicQaPath(incoming.url??'/',target)){outgoing.writeHead(403,{'content-type':'text/plain'}).end('Private QA runtime files are not served.');return;}
  const headers={...incoming.headers,host:`127.0.0.1:${target}`};
  if(headers.origin===origin)headers.origin=`http://127.0.0.1:${target}`;
  const upstream=httpRequest({hostname:'127.0.0.1',port:target,path:incoming.url,method:incoming.method,headers},response=>{
   outgoing.writeHead(response.statusCode??502,response.headers);response.pipe(outgoing);
  });
  upstream.on('error',()=>{if(!outgoing.headersSent)outgoing.writeHead(502,{'content-type':'text/plain; charset=utf-8'});outgoing.end('QA temporarily unavailable. Retry after restarting its local server.');});
  incoming.on('aborted',()=>upstream.destroy());incoming.pipe(upstream);
 });
 servers.push(server);
 await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(port,address,resolve)});
 console.log(`${label} private phone QA: ${origin}`);
}
const certificate=readFileSync(join(directory,'polyglot-local-qa.cer'));
const download=httpServer((request,response)=>{
 if(request.method!=='GET'||request.url!=='/polyglot-local-qa.cer'){response.writeHead(404).end();return;}
 response.writeHead(200,{'content-type':'application/x-x509-ca-cert','content-disposition':'attachment; filename="polyglot-local-qa.cer"','cache-control':'no-store'});response.end(certificate);
});
await new Promise<void>((resolve,reject)=>{download.once('error',reject);download.listen(5444,address,resolve)});
console.log(`Local CA download: http://${address}:5444/polyglot-local-qa.cer`);
for(const signal of ['SIGINT','SIGTERM'] as const)process.once(signal,()=>{for(const server of servers)server.close();download.close();});
