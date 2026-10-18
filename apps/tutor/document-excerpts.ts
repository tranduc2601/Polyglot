const normalize = (text: string) => text.normalize("NFKC").toLowerCase();
const common = new Set(
  "what why how does do is are am can could would should the a an to of in for with me i you my your explain mean means please tell help english chinese vietnamese example this these notes document resource tôi mình bạn là có của cho với này gì sao không nào giải thích trong tài liệu tiếng việt anh trung 这个 什么 意思 解释 请 中文 英语 资料 文档".split(
    " ",
  ),
);
const wordSegments = new Intl.Segmenter("und", { granularity: "word" });
const sentenceSegments = new Intl.Segmenter("und", { granularity: "sentence" });
const words = (text: string) =>
  new Set(
    [...wordSegments.segment(normalize(text))]
      .filter(
        (part) =>
          part.isWordLike &&
          part.segment.length > 1 &&
          !common.has(part.segment),
      )
      .map((part) => part.segment),
  );

export function documentExcerpts(content: string, question: string): string[] {
  const tokens = words(question);
  const quotes = [
    ...question.matchAll(/["“‘「]([^"”’」]{1,160})["”’」]/gu),
  ].map((match) => normalize(match[1]!));
  const summary = /summari[sz]e|tóm tắt|总结|概括/iu.test(question);
  const chunks: string[] = [];
  for (const sentence of sentenceSegments.segment(content)) {
    for (const row of sentence.segment.split(/\n+/)) {
      let start = 0;
      while (start < row.length) {
        let end = Math.min(start + 900, row.length);
        if (end < row.length && /[\uD800-\uDBFF]/u.test(row[end - 1]!)) end--;
        const chunk = row.slice(start, end).trim();
        if (chunk) chunks.push(chunk);
        start = end;
      }
    }
  }
  const unique = [...new Set(chunks)];
  return unique
    .map((text, i) => {
      const body = normalize(text),
        present = words(text);
      const score =
        [...tokens].filter((token) => present.has(token)).length +
        quotes
          .filter((quote) => body.includes(quote))
          .reduce((total, quote) => total + quote.length * 2, 0);
      return { text, i, score };
    })
    .filter((item) => item.score > 0 || summary)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, 4)
    .map((item) => item.text);
}
