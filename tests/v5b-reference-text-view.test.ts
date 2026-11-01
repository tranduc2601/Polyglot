import assert from 'node:assert/strict';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AppContext } from '../apps/web/src/context.js';
import { MockSubjectiveFeedback } from '../apps/web/src/mock-subjective-feedback.js';
import type { MockRubricFeedback } from '../packages/contracts/mock-rubric.js';

Object.assign(globalThis, { React });
test('source reference is localized, escaped, and optional for older results', () => {
  const feedback: MockRubricFeedback = { taskId:'t', prompt:'A question', learnerAnswer:'My response', basis:'rubric-keypoint-match', version:'transparent-rubric-v1', rankingEligible:false, score:null, acousticAssessment:false, referenceScope:'task-solution', referenceText:'A <script>alert(1)</script> reference', length:{count:2,unit:'words',minimum:null,meetsMinimum:null},keypoints:[],criteria:[] };
  for (const [locale, label] of [['en','Source reference'],['vi','Nội dung tham chiếu từ nguồn'],['zh','来源参考内容']] as const) {
    const context = { locale } as React.ContextType<typeof AppContext>;
    const render = (item: MockRubricFeedback) => renderToStaticMarkup(React.createElement(AppContext.Provider, {value:context}, React.createElement(MockSubjectiveFeedback, {feedback:[item]})));
    const html = render(feedback);
    assert.match(html, new RegExp(`<summary>${label}</summary>`));
    assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.doesNotMatch(html, /<script>/);
    const legacy = { ...feedback }; delete legacy.referenceText;
    assert.doesNotMatch(render(legacy), new RegExp(`<summary>${label}</summary>`));
  }
});
