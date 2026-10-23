import React, {useEffect,useState} from 'react';
import type {Grade, Locale} from '../../../packages/contracts/index.js';
import {examFeedbackCopy} from './exam-feedback-copy.js';
import {api,type DisplayError} from './api.js';
import {Alert} from './ui.js';

export function OwnedAssessmentResultReview({result,locale}:{result:Grade;locale:Locale}) {
 const [review,setReview]=useState(result.review),[error,setError]=useState<DisplayError>(''),[retry,setRetry]=useState(0);
 useEffect(()=>{
  if (result.review?.length) {setReview(result.review);return;}
  const controller=new AbortController();
  api<NonNullable<Grade['review']>>(`/attempts/${result.attemptId}/answer-review`,'GET',undefined,controller.signal)
    .then(value=>{if(!controller.signal.aborted){setReview(value);setError('')}})
    .catch(error=>{if(!controller.signal.aborted)setError(error)});
  return ()=>controller.abort();
 },[result.attemptId,result.review,retry]);
 return <><Alert>{error}</Alert>{error&&<button onClick={()=>setRetry(n=>n+1)}>{locale==='vi'?'Tải lại đáp án':locale==='zh'?'重试':'Retry answer review'}</button>}<AssessmentResultReview result={{...result,review}} locale={locale}/></>;
}

export function AssessmentResultReview({result,locale}:{result: Grade;locale:Locale}) {
 const c=examFeedbackCopy(locale);
 if (!result.review?.length) return null;
 return <section className="assessment-result-review" aria-label={c.review}>
   <h3>{c.review}</h3>
   <ol>{result.review.map((question,index)=><li key={question.id}>
     <h4>{index+1}. {question.prompt}</h4>
     <p className={question.correct?'review-verdict correct':'review-verdict missed'}>{question.correct?c.right:c.missed}</p>
     {question.options?.length?<ul className="review-options">{question.options.map((option,i)=><li key={option} className={option===question.correctOption?`review-option correct-answer ${question.correct?'correct':'missed'}`:'review-option'}>
       <span aria-hidden="true">{String.fromCharCode(65+i)}.</span> {option}
       {option===question.correctOption&&<strong>{c.correct}</strong>}
       {option===question.selectedOption&&<small>{c.selected}</small>}
     </li>)}</ul>:<p className={`correct-answer ${question.correct?'correct':'missed'}`}>{c.correct}: {question.correctOption}</p>}
     {question.selectionKnown===false?<p>{locale==='vi'?'Bài cũ không lưu được đáp án đã chọn.':locale==='zh'?'旧记录未保存所选答案。':'The selected answer was not stored for this older attempt.'}</p>:!question.selectedOption&&<p>{c.unanswered}</p>}
     {question.explanation&&<p>{question.explanation}</p>}
   </li>)}</ol>
 </section>;
}
