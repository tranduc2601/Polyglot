import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
await fs.mkdir('.data/layout-repairs', { recursive: true });
let css = await fs.readFile('apps/web/src/style.css', 'utf8');
css = css.replace(/^@import[^\r\n]*[\r\n]+/gm, '');
css = (await fs.readFile('apps/web/src/learning-tools.css', 'utf8')) + css + (await fs.readFile('apps/web/src/cinematic.css', 'utf8')) + (await fs.readFile('apps/web/src/exam-focus.css', 'utf8'));
if (!process.argv.includes('--baseline')) css += await fs.readFile('apps/web/src/layout-repairs.css', 'utf8');
const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true});
const page = await browser.newPage();
const results=[];
const texts = {
 en:'Because the afternoon meeting had been moved to another room before the visitors arrived.',
 vi:'Vì cuộc họp buổi chiều đã được chuyển sang phòng khác trước khi khách đến tham dự.',
 zh:'因为在访客到来之前，下午的会议已经被安排到另外一个会议室。',
};
try {
for (const mode of ['basic','cinematic']) for (const theme of ['light','dark']) for (const width of [320,390,1366]) for (const [locale,text] of Object.entries(texts)) {
 await page.setViewportSize({width,height:900});
 await page.setContent(`<html data-theme="${theme}" data-presentation-mode="${mode}" lang="${locale}"><head><style>${css}</style></head><body><div class="workspace" style="margin:0"><main><section class="assessment-workspace"><div class="assessment-columns"><article class="card assessment-reading"><h2>Reading</h2><p>${text}</p></article><form class="card attempt-card"><span class="question-position">1/4</span><fieldset><legend>${text}</legend><div class="answer-options">${[0,1,2,3].map((_,i)=>`<button class="answer"><span class="choice-letter">${String.fromCharCode(65+i)}</span><span>${text}</span></button>`).join('')}</div></fieldset><div class="assessment-step-controls"><button>${text}</button><button>Next</button></div></form></div></section><div class="course-detail-grid" style="margin-top:24px"><div><section class="card course-overview"><h2>${text}</h2><button>${text}</button></section><section class="card placement-card"><h2>Placement</h2><button>${text}</button></section><button class="lesson-row"><span class="lesson-number">01</span><div><h3>${text}</h3><small>20 min</small></div><span class="badge">Reading</span></button><button class="lesson-row"><span class="lesson-number">02</span><div><h3>${text}</h3><small>20 min</small></div><span class="badge">Reading</span></button></div><aside class="card course-settings"><div class="tabs"><button>${locale==='vi'?'Luyện tập với bạn':'Practice together'}</button><button>${locale==='vi'?'Đấu xếp hạng':'Ranked challenge'}</button></div></aside></div><div class="course-grid" style="margin-top:24px"><button class="card course-card"><h2>${text}</h2><p>${text}</p></button></div></main></div></body></html>`);
 const problems=await page.evaluate(()=>{
 const issues=[];
 if(document.documentElement.scrollWidth>innerWidth+1) issues.push(`page ${document.documentElement.scrollWidth}>${innerWidth}`);
 for(const el of document.querySelectorAll('main button,fieldset,.card')) { const r=el.getBoundingClientRect(); if(el.scrollWidth>el.clientWidth+1) issues.push(`${el.className||el.tagName} width ${el.scrollWidth}>${el.clientWidth}`); if(el.scrollHeight>el.clientHeight+1) issues.push(`${el.className||el.tagName} height ${el.scrollHeight}>${el.clientHeight}`); }
 for(const option of document.querySelectorAll('.answer')) {const b=option.getBoundingClientRect(),label=option.lastElementChild.getBoundingClientRect(),badge=option.firstElementChild.getBoundingClientRect();if(label.right>b.right-8||label.bottom>b.bottom-8||label.left<badge.right)issues.push('answer text outside or touching badge');}
 for (const label of document.querySelectorAll('.lesson-number,.lesson-row > .badge')) {const range=document.createRange();range.selectNodeContents(label);if(range.getClientRects().length>1)issues.push('lesson marker wraps');}
 const a=document.querySelector('.course-overview').getBoundingClientRect(),b=document.querySelector('.placement-card').getBoundingClientRect();if(b.top-a.bottom<12)issues.push('course cards touch');
 return issues;
 });
 results.push({mode,theme,width,locale,problems});
 if (locale==='vi'&&theme==='light'&&[320,1366].includes(width)&&!process.argv.includes('--baseline')) await page.screenshot({path:`.data/layout-repairs/${mode}-${width}.png`,fullPage:true});
}
await fs.writeFile(`.data/layout-repairs/${process.argv.includes('--baseline')?'red':'green'}.json`,JSON.stringify(results,null,2));
console.log(JSON.stringify({cases:results.length,failed:results.filter(r=>r.problems.length).length,examples:results.filter(r=>r.problems.length).slice(0,4)},null,2));
process.exitCode=results.some(r=>r.problems.length)?1:0;
} finally { await browser.close(); }
