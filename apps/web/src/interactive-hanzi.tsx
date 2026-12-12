import type { ReactNode } from "react";

const HAN_TEST_RE = /\p{Script=Han}/u;
const HAN_SPLIT_RE = /(\p{Script=Han}+)/gu;
const HAN_TOKEN_RE = /^\p{Script=Han}+$/u;

export function renderInteractiveHanzi(
  content: string,
  currentLocale: string,
  onSelect: (term: string) => void,
): ReactNode {
  if (!content || !HAN_TEST_RE.test(content)) return content;
  const tokens = content.split(HAN_SPLIT_RE);
  return tokens.map((token, idx) => {
    if (HAN_TOKEN_RE.test(token)) {
      return (
        <span
          key={idx}
          role="button"
          tabIndex={0}
          className="interactive-hanzi-token clickable"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(token);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              onSelect(token);
            }
          }}
          title={
            currentLocale === "vi"
              ? `Bấm để tra cứu chiết tự & âm Hán-Việt cho '${token}'`
              : currentLocale === "zh"
                ? `点击查阅 '${token}' 的字源与汉越音`
                : `Click to inspect morpheme & etymology for '${token}'`
          }
          style={{
            cursor: "pointer",
            textDecoration: "underline dotted rgba(56, 189, 248, 0.6)",
            textUnderlineOffset: "3px",
          }}
        >
          {token}
        </span>
      );
    }
    return token;
  });
}
