import type { MockRubricFeedback } from "../../../packages/contracts/mock-rubric.js";
import { useApp } from "./context.js";

const copy = {
  en: {
    title: "Subjective response self-check", note: "Automatic structure and literal reference-term matching only. Terms are comparison cues, not mandatory answers. This does not assess meaning, prove grammar correctness, measure speaking, or award Ranked points.",
    length: "Response length", words: "words", characters: "characters", minimum: "source minimum", unknown: "Not specified in the source", keypoints: "Source reference terms", noPoints: "No reliable task-specific keypoints were found. Compare the source manually.",
    matched: "Present in your text", missing: "Not matched; check alternative wording", observed: "Observed; verify meaning yourself", "needs-review": "Review this evidence", "self-check": "Requires your judgment", formNotes: "Reference terms come from general form notes; task relevance requires review.",
    criteria: { "task-fulfillment": "Task Fulfillment", "lexical-precision": "Lexical Precision", "grammatical-structure": "Grammatical Structure", "l1-interference": "L1 Interference Trap Check" },
  },
  vi: {
    title: "Tự đối chiếu bài tự luận", note: "Chỉ đối chiếu cấu trúc và thuật ngữ trùng nguồn. Từ tham chiếu là gợi ý đối chiếu, không phải yêu cầu bắt buộc. Không chấm đúng nghĩa, khẳng định ngữ pháp, đo phát âm hoặc cộng điểm Ranked.",
    length: "Độ dài bài viết", words: "từ", characters: "chữ", minimum: "tối thiểu theo đề", unknown: "Nguồn chưa quy định", keypoints: "Thuật ngữ tham chiếu từ nguồn", noPoints: "Chưa xác định được ý chính riêng cho tác vụ. Hãy đối chiếu đáp án nguồn.",
    matched: "Có trong bài viết", missing: "Chưa khớp; kiểm tra cách diễn đạt tương đương", observed: "Đã quan sát; tự kiểm tra ý nghĩa", "needs-review": "Cần xem lại bằng chứng", "self-check": "Cần tự đánh giá", formNotes: "Thuật ngữ lấy từ ghi chú chung của đề; cần kiểm tra có liên quan đến tác vụ không.",
    criteria: { "task-fulfillment": "Đáp ứng yêu cầu đề", "lexical-precision": "Dùng từ chính xác", "grammatical-structure": "Cấu trúc ngữ pháp", "l1-interference": "Kiểm tra bẫy chuyển di tiếng mẹ đẻ" },
  },
  zh: {
    title: "主观题自查", note: "仅自动检查结构与来源术语字面匹配。术语仅作对照线索，并非必填答案。不判断语义、证明语法正确、评测口语或增加排位积分。",
    length: "回答长度", words: "词", characters: "字", minimum: "原题最低要求", unknown: "原题未规定", keypoints: "来源参考术语", noPoints: "未找到可靠的题目专属要点，请自行对照原始答案。",
    matched: "文本中已出现", missing: "未匹配，请检查同义表达", observed: "已观察到，请自行核对含义", "needs-review": "请复查此证据", "self-check": "需要自行判断", formNotes: "术语来自整份试卷的笔记，请核对与本题的相关性。",
    criteria: { "task-fulfillment": "任务完成度", "lexical-precision": "词汇准确性", "grammatical-structure": "语法结构", "l1-interference": "母语迁移陷阱检查" },
  },
};

export function MockSubjectiveFeedback({ feedback }: { feedback: MockRubricFeedback[] }) {
  const { locale } = useApp(), c = copy[locale];
  return <section data-testid="mock-subjective-feedback" style={{ display: "grid", gap: 16, minWidth: 0, overflowWrap: "anywhere" }}>
    <h2>{c.title}</h2><p>{c.note}</p>
    {feedback.map(item => <article className="card mock-rubric-feedback" key={item.taskId} style={{ minWidth: 0, display: "grid", gap: 12 }}>
      <h3>{item.prompt}</h3>
      <blockquote style={{ margin: 0, whiteSpace: "pre-wrap" }}>{item.learnerAnswer}</blockquote>
      <p>{c.length}: {item.length.count} {c[item.length.unit]} — {item.length.minimum === null ? c.unknown : `${c.minimum}: ${item.length.minimum}`}</p>
      {item.referenceScope === "form-notes" && <p>{c.formNotes}</p>}
      {item.referenceText && <details><summary>{({en: "Source reference", vi: "Nội dung tham chiếu từ nguồn", zh: "来源参考内容"})[locale]}</summary><p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{item.referenceText}</p></details>}
      <h4>{c.keypoints}</h4>
      {item.keypoints.length ? <ul>{item.keypoints.map(point => <li key={point.text}><strong>{point.text}</strong>: {point.matched ? c.matched : c.missing}</li>)}</ul> : <p>{c.noPoints}</p>}
      <fieldset style={{ minWidth: 0, border: 0, padding: 0, display: "grid", gap: 12 }}>
        <legend>{c.title}</legend>
        {item.criteria.map(criterion => <div key={criterion.id} data-testid={`rubric-${criterion.id}`}>
          <label style={{ display: "flex", alignItems: "flex-start", gap: 10 }}><input type="checkbox" style={{ width: "auto", flexShrink: 0 }} /><span>{c.criteria[criterion.id]} — {c[criterion.status]}</span></label>
          {!!criterion.evidence.length && (criterion.id === "grammatical-structure" || criterion.id === "l1-interference") && <ul>{criterion.evidence.map((evidence, index) => <li key={index}>{evidence}</li>)}</ul>}
        </div>)}
      </fieldset>
    </article>)}
  </section>;
}
