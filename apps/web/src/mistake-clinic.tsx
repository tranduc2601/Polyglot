import { useState } from "react";
import type { ClinicMistake, ClinicMistakes } from "../../../packages/contracts/mistake-clinic.js";
import { createMinedCard, upsertMinedCard } from "../../../packages/contracts/sentence-mining.js";
import { bulkResolveClinicMistakes, useData, resolveClinicMistake } from "./api.js";
import { readMinedCards, saveMinedCards } from "./click-to-mine.js";
import { useApp } from "./context.js";
import { Alert, LoadState, PageHeader } from "./ui.js";
import { AppIcon } from "./app-icons.js";
import { MicroDrillModal } from "./micro-drill-modal.js";

const copy = {
  en: { title: "Mistake Clinic", original: "Original task", yours: "Your recorded answer", unknown: "The original answer was not retained in this older record.", expected: "Source answer / standard usage", rationale: "Explanation", retry: "Practise this now", source: "Open original work", resolve: "Mark resolved", empty: "No unresolved mistakes in these submitted records.", input: "Try your answer again", check: "Compare wording", match: "The wording matches the source. Check the meaning before marking this resolved.", different: "Different wording. Compare the source yourself; a paraphrase may be valid.", all: "All languages", back: "All mistakes", note: "Private self-check practice. No proficiency score or Ranked credit is awarded." },
  vi: { title: "Trạm khắc phục lỗi sai", original: "Đề bài gốc", yours: "Câu trả lời đã ghi", unknown: "Bản ghi cũ này không lưu câu trả lời gốc.", expected: "Đáp án nguồn / cách dùng chuẩn", rationale: "Giải thích", retry: "Luyện lại ngay", source: "Mở bài gốc", resolve: "Đánh dấu đã khắc phục", empty: "Chưa có lỗi chưa khắc phục trong các bài đã nộp.", input: "Thử trả lời lại", check: "Đối chiếu cách viết", match: "Cách viết đã khớp nguồn. Kiểm tra ý nghĩa trước khi đánh dấu đã khắc phục.", different: "Cách viết chưa khớp. Hãy tự đối chiếu nguồn; cách diễn đạt tương đương vẫn có thể đúng.", all: "Tất cả ngôn ngữ", back: "Tất cả lỗi", note: "Tự luyện riêng tư, không chấm trình độ hoặc cộng điểm Ranked." },
  zh: { title: "错题诊所", original: "原始题目", yours: "你记录的答案", unknown: "此旧记录未保留原始回答。", expected: "来源答案 / 标准用法", rationale: "说明", retry: "立即重练", source: "打开原作业", resolve: "标记已解决", empty: "已提交记录中暂无未解决的错题。", input: "再次尝试回答", check: "对照措辞", match: "措辞与来源一致，请核对含义后再标记解决。", different: "措辞不一致，请自行对照；同义表达仍可能正确。", all: "所有语言", back: "全部错题", note: "仅供私人自查练习，不评定水平或增加排位积分。" },
};

export function MistakeClinicPage({ id }: { id?: string }) {
  const { locale, go, user } = useApp(), c = copy[locale];
  const [language, setLanguage] = useState(""),
    [skill, setSkill] = useState(""),
    [sourceType, setSourceType] = useState(""),
    [revision, refresh] = useState(0);
  const [error, setError] = useState<Error | null>(null), [busy, setBusy] = useState<string | null>(null);
  const [resolved, setResolved] = useState(new Set<string>());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [exportedIds, setExportedIds] = useState<Set<string>>(() => new Set());
  const [rescueOpen, setRescueOpen] = useState(false);
  const qs = new URLSearchParams({ limit: "20" });
  if (language) qs.set("language", language);
  if (skill) qs.set("skill", skill);
  if (sourceType) qs.set("sourceType", sourceType);
  const state = useData<ClinicMistakes | ClinicMistake>(id ? `/clinic/mistakes/${encodeURIComponent(id)}` : `/clinic/mistakes?${qs}`, revision);
  const items = state.data ? ("items" in state.data ? state.data.items : [state.data]).filter(item => !resolved.has(item.id)) : [];
  return <div style={{ display: "grid", gap: 16, minWidth: 0, overflowWrap: "anywhere" }}>
    <PageHeader title={c.title} description={c.note} />
    {id ? <button onClick={() => go("clinic")}>{c.back}</button> : (
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
        <select aria-label={c.all} value={language} onChange={event => setLanguage(event.target.value)}><option value="">{c.all}</option><option value="en">English</option><option value="zh">中文</option><option value="vi">Tiếng Việt</option></select>
        <select aria-label="Skill" value={skill} onChange={event => setSkill(event.target.value)}>
          <option value="">{locale === "vi" ? "Mọi kỹ năng" : locale === "zh" ? "全部技能" : "All skills"}</option>
          <option value="reading">Reading</option>
          <option value="listening">Listening</option>
          <option value="writing">Writing</option>
          <option value="speaking">Speaking</option>
          <option value="typing">Typing</option>
        </select>
        <select aria-label="Source" value={sourceType} onChange={event => setSourceType(event.target.value)}>
          <option value="">{locale === "vi" ? "Mọi nguồn" : locale === "zh" ? "全部来源" : "All sources"}</option>
          <option value="lesson">{locale === "vi" ? "Bài học" : locale === "zh" ? "课程" : "Lesson"}</option>
          <option value="mock">{locale === "vi" ? "Đề thi thử" : locale === "zh" ? "模拟测验" : "Mock Exam"}</option>
        </select>
        {selectedIds.size > 0 && (
          <button
            type="button"
            data-testid="clinic-bulk-resolve-btn"
            disabled={busy !== null}
            onClick={async () => {
              const ids = Array.from(selectedIds);
              setBusy("bulk");
              setError(null);
              try {
                await bulkResolveClinicMistakes(ids);
                setResolved((old) => new Set([...old, ...ids]));
                setSelectedIds(new Set());
                window.dispatchEvent(new Event("polyglot:review-change"));
                refresh((v) => v + 1);
              } catch (cause) {
                setError(cause as Error);
              } finally {
                setBusy(null);
              }
            }}
          >
            {locale === "vi" ? `Đánh dấu đã sửa (${selectedIds.size})` : locale === "zh" ? `批量标记解决 (${selectedIds.size})` : `Resolve selected (${selectedIds.size})`}
          </button>
        )}
        {items.length > 0 && (
          <button
            type="button"
            className="primary"
            data-testid="clinic-rescue-pack-btn"
            onClick={() => setRescueOpen(true)}
            style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <AppIcon name="flame" tone="crimson" size={15} />
            <span>
              {locale === "zh"
                ? "3分钟急救包"
                : locale === "en"
                  ? "3-Min Rescue Pack"
                  : "Gói Giải Cứu 3 Phút"}
            </span>
          </button>
        )}
      </div>
    )}
    {!id && (
      <MicroDrillModal
        open={rescueOpen}
        items={items}
        locale={locale}
        userId={user.id}
        onClose={() => setRescueOpen(false)}
        onResolveMistake={async (mistakeId) => {
          await resolveClinicMistake(mistakeId);
          setResolved((old) => new Set([...old, mistakeId]));
          window.dispatchEvent(new Event("polyglot:review-change"));
          refresh((value) => value + 1);
        }}
      />
    )}
    <LoadState loading={state.loading} error={state.error} /><Alert>{error}</Alert>
    {!state.loading && !state.error && !items.length && (
      <div className="card" style={{ display: "grid", gap: "10px", justifyItems: "start" }}>
        <p data-testid="clinic-empty" style={{ margin: 0 }}>{c.empty}</p>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button type="button" className="primary" onClick={() => go("courses")}>
            {locale === "vi" ? "Mở khóa học" : locale === "zh" ? "浏览课程" : "Browse courses"}
          </button>
          <button type="button" onClick={() => go("history")}>
            {locale === "vi" ? "Xem lịch sử" : locale === "zh" ? "查看学习记录" : "View history"}
          </button>
        </div>
      </div>
    )}
    <div className="clinic-grid">
    {!state.loading && !state.error && items.map(item => <article className="card clinic-error-card" key={item.id} data-testid="clinic-server-item" style={{ display: "grid", gap: 12, minWidth: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
        <h2 style={{ display: "flex", alignItems: "center", gap: "8px", margin: 0 }}><AppIcon name="stethoscope" tone="crimson" size={18} /><span>{c.original}</span></h2>
        {!id && (
          <input
            type="checkbox"
            aria-label={`Select ${item.id}`}
            checked={selectedIds.has(item.id)}
            onChange={(e) => {
              setSelectedIds((prev) => {
                const next = new Set(prev);
                if (e.target.checked) next.add(item.id);
                else next.delete(item.id);
                return next;
              });
            }}
            style={{ width: "auto" }}
          />
        )}
      </div>
      <p>{item.prompt}</p>
      {!!item.context?.text && <blockquote data-testid="clinic-pinned-context" style={{margin:0,whiteSpace:"pre-wrap"}}>{item.context.text}</blockquote>}
      {item.context?.audio && /^\/audio\/[a-zA-Z0-9/_.-]+$/u.test(item.context.audio.src) && <audio controls preload="none" src={item.context.audio.src} />}
      <div className="mock-exam-meta-chips"><span className="icon-chip"><AppIcon name="globe" tone="sapphire" size={13} /><span>{item.language.toUpperCase()} · {item.skill}</span></span></div>
      <h3>{c.yours}</h3><blockquote style={{ margin: 0, whiteSpace: "pre-wrap" }}>{item.answerKnown ? item.learnerAnswer : c.unknown}</blockquote>
      <details open={!id}><summary>{c.expected}</summary><p style={{ whiteSpace: "pre-wrap" }}>{item.expectedAnswer}</p><h4>{c.rationale}</h4><p style={{ whiteSpace: "pre-wrap" }}>{item.rationale}</p></details>
      {id ? <ClinicRetry item={item} /> : <button className="primary" onClick={() => go(item.retryRoute)}><AppIcon name="rotate-ccw" size={15} /><span>{c.retry}</span></button>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <button onClick={() => go(item.sourceRoute)}><AppIcon name="book-open" size={15} /><span>{item.sourceType === "mock" ? c.source : locale === "vi" ? "Mở bài học" : locale === "zh" ? "打开课程" : "Open lesson"}</span></button>
        <button
          type="button"
          data-testid={`clinic-export-srs-${item.id}`}
          disabled={exportedIds.has(item.id)}
          onClick={() => {
            const lang: "en" | "zh" | "vi" = item.language === "zh" ? "zh" : item.language === "vi" ? "vi" : "en";
            const card = createMinedCard({
              term: item.expectedAnswer.slice(0, 80) || item.prompt.slice(0, 60),
              sentence: item.prompt,
              language: lang,
              sourceTitle: c.title,
              meaningVi: item.rationale,
              meaningEn: item.rationale,
            });
            saveMinedCards(user.id, upsertMinedCard(readMinedCards(user.id), card));
            setExportedIds((old) => new Set([...old, item.id]));
          }}
        >
          <span>{exportedIds.has(item.id) ? "✓ SRS" : "+ SRS"}</span>
        </button>
        <button disabled={busy !== null} onClick={async () => {
          setBusy(item.id); setError(null);
          try { await resolveClinicMistake(item.id); setResolved(old => new Set([...old, item.id])); window.dispatchEvent(new Event("polyglot:review-change")); refresh(value => value + 1); }
          catch (cause) { setError(cause as Error); } finally { setBusy(null); }
        }}><AppIcon name="check-circle" tone="emerald" size={15} /><span>{c.resolve}</span></button>
      </div>
    </article>)}
    </div>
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
