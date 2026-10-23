import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {AssessmentPassageView} from '../apps/web/src/assessment-passage.js';
import {AssessmentResultReview} from '../apps/web/src/assessment-result.js';
import {installExamSession,leaveActiveExam,installExamFlush,flushExamEvents} from '../apps/web/src/exam-session.js';
import type {Grade} from '../packages/contracts/index.js';

test('reading dialogue keeps each speaker on a separate paragraph without altering words',()=>{
 const html=renderToStaticMarkup(React.createElement(AssessmentPassageView,{passage:{id:'dialogue',audioLocale:'en-US',text:'Alice: Good morning. Ben: Hello, Alice. Alice: Are you ready?'},readingLabel:'Reading',listeningLabel:'Listening'}));
 assert.equal((html.match(/class="target-text"/g)??[]).length,3);
 assert.match(html,/Alice: Good morning\.<\/p>/);
 assert.match(html,/>Ben: Hello, Alice\.<\/p>/);
 assert.match(html,/>Alice: Are you ready\?<\/p>/);
});
test('reading preserves authored line breaks and escapes untrusted markup',()=>{
 const html=renderToStaticMarkup(React.createElement(AssessmentPassageView,{passage:{id:'reading',audioLocale:'zh-CN',text:'甲：你好。\n乙：<script>你好</script>'},readingLabel:'阅读',listeningLabel:'听力'}));
 assert.equal((html.match(/class="target-text"/g)??[]).length,2);
 assert.ok(html.includes('&lt;script&gt;'));
 assert.doesNotMatch(html,/<script>/);
});
test('completed review shows every correct option including unanswered and wrong questions with separate verdicts',()=>{
 const review=['right','wrong','empty'].map((id,i)=>({id,prompt:id,type:'choice' as const,skill:'reading' as const,options:['yes','no'],correctOption:'yes',selectedOption:i===0?'yes':i===1?'no':null,correct:i===0,explanation:'Because…'}));
 const html=renderToStaticMarkup(React.createElement(AssessmentResultReview,{result:{attemptId:'done',score:33,correct:1,total:3,feedback:[],assisted:false,review} satisfies Grade,locale:'en'}));
 assert.equal((html.match(/correct-answer correct/g)??[]).length,1);
 assert.equal((html.match(/correct-answer missed/g)??[]).length,2);
 assert.equal((html.match(/Correct answer/g)??[]).length,3);
 assert.ok(html.includes('Unanswered'));
});
test('leaving an exam is serialized and a rejected abandon keeps the active session',async()=>{
 let calls=0,allow=false;
 const cleanup=installExamSession({id:'owned',leave:async()=>{calls++;return allow}});
 assert.deepEqual(await Promise.all([leaveActiveExam(),leaveActiveExam()]),[false,false]);assert.equal(calls,1);
 allow=true;assert.equal(await leaveActiveExam(),true);assert.equal(calls,2);
 assert.equal(await leaveActiveExam(),true);assert.equal(calls,2);cleanup();
});
test('abandon flush is scoped to its attempt and retains transport failures',async()=>{
 let count=0;
 const release=installExamFlush('owned',async()=>{count++;throw new Error('offline')});
 await flushExamEvents('another');assert.equal(count,0);
 await assert.rejects(flushExamEvents('owned'),/offline/);assert.equal(count,1);
 release();await flushExamEvents('owned');assert.equal(count,1);
});
