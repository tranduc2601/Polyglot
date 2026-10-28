import { useState } from "react";
import type { ClinicMistake, ClinicMistakes } from "../../../packages/contracts/mistake-clinic.js";
import { useData, resolveClinicMistake } from "./api.js";
import { useApp } from "./context.js";
import { Alert, LoadState, PageHeader } from "./ui.js";

const copy = {
  en: { title: "Mistake Clinic", original: "Original task", yours: "Your recorded answer", unknown: "The original answer was not retained in this older record.", expected: "Source answer / standard usage", rationale: "Explanation", retry: "Practise this now", source: "Open original work", resolve: "Mark resolved", empty: "No unresolved mistakes in these submitted records.", input: "Try your answer again", check: "Compare wording", match: "The wording matches the source. Check the meaning before marking this resolved.", different: "Different wording. Compare the source yourself; a paraphrase may be valid.", all: "All languages", back: "All mistakes", note: "Private self-check practice. No proficiency score or Ranked credit is awarded." },
  vi: { title: "Trạm khắc phục lỗi sai", original: "Đề bài gốc", yours: "Câu trả lời đã ghi", unknown: "Bản ghi cũ này không lưu câu trả lời gốc.", expected: "Đáp án nguồn / cách dùng chuẩn", rationale: "Giải thích", retry: "Luyện lại ngay", source: "Mở bài gốc", resolve: "Đánh dấu đã khắc phục", empty: "Chưa có lỗi chưa khắc phục trong các bài đã nộp.", input: "Thử trả lời lại", check: "Đối chiếu cách viết", match: "Cách viết đã khớp nguồn. Kiểm tra ý nghĩa trước khi đánh dấu đã khắc phục.", different: "Cách viết chưa khớp. Hãy tự đối chiếu nguồn; cách diễn đạt tương đương vẫn có thể đúng.", all: "Tất cả ngôn ngữ", back: "Tất cả lỗi", note: "Tự luyện riêng tư, không chấm trình độ hoặc cộng điểm Ranked." },
  zh: { title: "错题诊所", original: "原始题目", yours: "你记录的答案", unknown: "此旧记录未保留原始回答。", expected: "来源答案 / 标准用法", rationale: "说明", retry: "立即重练", source: "打开原作业", resolve: "标记已解决", empty: "已提交记录中暂无未解决的错题。", input: "再次尝试回答", check: "对照措辞", match: "措辞与来源一致，请核对含义后再标记解决。", different: "措辞不一致，请自行对照；同义表达仍可能正确。", all: "所有语言", back: "全部错题", note: "仅供私人自查练习，不评定水平或增加排位积分。" },
};

export function MistakeClinicPage({ id }: { id?: string }) {
  const { locale, go } = useApp(), c = copy[locale];
  const [language, setLanguage] = useState(""), [revision, refresh] = useState(0);
  const [error, setError] = useState<Error | null>(null), [busy, setBusy] = useState<string | null>(null);
  const [resolved, setResolved] = useState(new Set<string>());
  const state = useData<ClinicMistakes | ClinicMistake>(id ? `/clinic/mistakes/${encodeURIComponent(id)}` : `/clinic/mistakes?limit=20${language ? `&language=${language}` : ""}`, revision);
  const items = state.data ? ("items" in state.data ? state.data.items : [state.data]).filter(item => !resolved.has(item.id)) : [];
  return <div style={{ display: "grid", gap: 16, minWidth: 0, overflowWrap: "anywhere" }}>
    <PageHeader title={c.title} description={c.note} />
    {id ? <button onClick={() => go("clinic")}>{c.back}</button> : <select aria-label={c.all} value={language} onChange={event => setLanguage(event.target.value)}><option value="">{c.all}</option><option value="en">English</option><option value="zh">中文</option><option value="vi">Tiếng Việt</option></select>}
    <LoadState loading={state.loading} error={state.error} /><Alert>{error}</Alert>
    {!state.loading && !state.error && !items.length && <p data-testid="clinic-empty">{c.empty}</p>}
    {!state.loading && !state.error && items.map(item => <article className="card clinic-error-card" key={item.id} data-testid="clinic-server-item" style={{ display: "grid", gap: 12, minWidth: 0 }}>
      <h2>{c.original}</h2><p>{item.prompt}</p>
      {!!item.context?.text && <blockquote data-testid="clinic-pinned-context" style={{margin:0,whiteSpace:"pre-wrap"}}>{item.context.text}</blockquote>}
      {item.context?.audio && /^\/audio\/[a-zA-Z0-9/_.-]+$/u.test(item.context.audio.src) && <audio controls preload="none" src={item.context.audio.src} />}
      <p>{item.language} · {item.skill}</p>
      <h3>{c.yours}</h3><blockquote style={{ margin: 0, whiteSpace: "pre-wrap" }}>{item.answerKnown ? item.learnerAnswer : c.unknown}</blockquote>
      <details open={!id}><summary>{c.expected}</summary><p style={{ whiteSpace: "pre-wrap" }}>{item.expectedAnswer}</p><h4>{c.rationale}</h4><p style={{ whiteSpace: "pre-wrap" }}>{item.rationale}</p></details>
      {id ? <ClinicRetry item={item} /> : <button onClick={() => go(item.retryRoute)}>{c.retry}</button>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <button onClick={() => go(item.sourceRoute)}>{item.sourceType === "mock" ? c.source : locale === "vi" ? "Mở bài học" : locale === "zh" ? "打开课程" : "Open lesson"}</button>
        <button disabled={busy !== null} onClick={async () => {
          setBusy(item.id); setError(null);
          try { await resolveClinicMistake(item.id); setResolved(old => new Set([...old, item.id])); window.dispatchEvent(new Event("polyglot:review-change")); refresh(value => value + 1); }
          catch (cause) { setError(cause as Error); } finally { setBusy(null); }
        }}>{c.resolve}</button>
      </div>
    </article>)}
  </div>;
}

function ClinicRetry({ item }: { item: ClinicMistake }) {
  const { locale } = useApp(), c = copy[locale];
  const [answer, setAnswer] = useState(""), [checked, setChecked] = useState(false);
  const normalize = (value: string) => value.normalize("NFKC").toLowerCase().replace(/\s+/gu, " ").trim();
  return <div data-testid="clinic-retry-exercise" style={{ display: "grid", gap: 12 }}>
    {!!item.options?.length && <div role="group" aria-label={c.input} style={{display:"grid",gap:8}}>{item.options.map((option,index)=><button key={index} type="button" aria-pressed={answer===option} onClick={()=>{setAnswer(option);setChecked(false);}}>{option}</button>)}</div>}
    <label>{c.input}<textarea autoFocus rows={3} maxLength={8000} value={answer} onChange={event => { setAnswer(event.target.value); setChecked(false); }} /></label>
    <button data-testid="clinic-compare" disabled={!answer.trim()} onClick={() => setChecked(true)}>{c.check}</button>
    {checked && <p role="status">{normalize(answer) === normalize(item.expectedAnswer) ? c.match : c.different}</p>}
  </div>;
}
