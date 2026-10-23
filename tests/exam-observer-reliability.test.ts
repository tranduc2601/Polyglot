import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {createExamObserver} from '../apps/web/src/exam-observer.js';
import type {ObservationBatch} from '../packages/contracts/exam-observation.js';

function fixture(){
 const data=new Map<string,string>(),packets:ObservationBatch[]=[];
 let serial=0;
 const document=Object.assign(new EventTarget(),{visibilityState:'visible',fullscreenElement:null,documentElement:{}});
 const options={ownerId:'learner',resourceId:'attempt',prefix:'attempts' as const,questionIds:['q1'],document,storage:{get length(){return data.size},key:(i:number)=>[...data.keys()][i]??null,getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v)},removeItem:(k:string)=>{data.delete(k)}},uuid:()=>`00000000-0000-4000-8000-${String(++serial).padStart(12,'0')}`,transport:{claim:async(sessionEpoch:string)=>({sessionEpoch,resourceId:'attempt',storedEvents:0}),append:async(batch:ObservationBatch)=>{packets.push(structuredClone(batch));return {sessionEpoch:batch.sessionEpoch,acknowledged:batch.events.map(e=>e.sequence)}}}};
 return {options,document,packets};
}
test('native visibility transition flushes promptly without waiting ten seconds',async()=>{
 const f=fixture(),observer=createExamObserver(f.options);await observer.start();
 f.document.visibilityState='hidden';f.document.dispatchEvent(new Event('visibilitychange'));
 await setImmediate();
 assert.ok(f.packets.some(p=>p.events.some(e=>e.kind==='hidden')));
 observer.dispose(true);
});
test('an aborted telemetry request can recover without losing subsequent visibility events',async()=>{
 const f=fixture(),observer=createExamObserver(f.options);await observer.start();
 const append=f.options.transport.append;
 f.options.transport.append=async()=>{throw Object.assign(new Error('request timeout'),{name:'AbortError'})};
 observer.setQuestion('q1');await assert.rejects(observer.tick());
 f.document.visibilityState='hidden';f.document.dispatchEvent(new Event('visibilitychange'));
 f.options.transport.append=append;await observer.tick();
 assert.ok(f.packets.some(p=>p.events.some(e=>e.kind==='hidden')));
 observer.dispose(true);
});
