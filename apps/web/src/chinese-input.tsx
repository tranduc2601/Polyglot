import {
  forwardRef,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { InputHTMLAttributes } from "react";
import {
  createPinyinEngine,
  type PinyinCandidate,
  type PinyinEngine,
} from "../../../packages/contracts/pinyin.js";
import { AppIcon } from "./app-icons.js";

type InputElement = HTMLInputElement | HTMLTextAreaElement;
export interface ChineseInputProps extends InputHTMLAttributes<InputElement> {
  enabled?: boolean;
  showHelp?: boolean;
  multiline?: boolean;
  rows?: number;
  locale?: "vi" | "en" | "zh";
  showVirtualKeyboard?: boolean;
}
interface Session {
  start: number;
  end: number;
  raw: string;
}
const allowed = /^[a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ0-5 \t'’:]+$/i;
const punctuation: Record<string, string> = {
  ",": "，",
  ".": "。",
  "?": "？",
  "!": "！",
  ";": "；",
  ":": "：",
  "(": "（",
  ")": "）",
  "[": "【",
  "]": "】",
};
const copy = {
  vi: {
    candidates: "Chọn chữ Hán",
    loading: "Đang tải bộ gõ…",
    failed: "Không tải được từ điển. Có thể dùng bộ gõ hệ điều hành.",
    help: "Space / Enter chọn chữ · ↑ ↓ đổi lựa chọn · 1–9 chọn nhanh. Dấu ' tách âm; ü = v hoặc u:. Bật 1–5 để gõ số thanh.",
    tones: "Gõ số thanh 1–5",
    attribution: "Từ điển CC-CEDICT · CC BY-SA 4.0; tần suất jieba · MIT",
  },
  en: {
    candidates: "Chinese candidates",
    loading: "Loading Pinyin…",
    failed: "Dictionary unavailable. You can use your system keyboard.",
    help: "Space / Enter select · ↑ ↓ navigate · 1–9 choose. Apostrophe separates syllables; ü = v or u:. Enable 1–5 to type tone numbers.",
    tones: "Type tone numbers 1–5",
    attribution: "CC-CEDICT dictionary · CC BY-SA 4.0; jieba frequencies · MIT",
  },
  zh: {
    candidates: "选择汉字",
    loading: "正在加载拼音输入…",
    failed: "词典无法加载。可以使用系统输入法。",
    help: "空格 / 回车选字 · ↑ ↓ 切换 · 1–9 选择。用 ' 分隔音节；ü 可写 v 或 u:。开启 1–5 输入声调。",
    tones: "输入声调数字 1–5",
    attribution: "CC-CEDICT 词典 · CC BY-SA 4.0；jieba 词频 · MIT",
  },
};
let enginePromise: Promise<PinyinEngine> | undefined;
function loadEngine() {
  return (enginePromise ??= fetch("/pinyin/lexicon.tsv")
    .then((response) => {
      if (!response.ok) throw new Error("Pinyin dictionary unavailable");
      return response.text();
    })
    .then(createPinyinEngine)
    .catch((error) => {
      enginePromise = undefined;
      throw error;
    }));
}
function difference(before: string, after: string) {
  let start = 0,
    tail = 0;
  while (
    start < before.length &&
    start < after.length &&
    before[start] === after[start]
  )
    start++;
  while (
    tail < before.length - start &&
    tail < after.length - start &&
    before[before.length - 1 - tail] === after[after.length - 1 - tail]
  )
    tail++;
  return { start, oldEnd: before.length - tail, newEnd: after.length - tail };
}

export const ChineseInput = forwardRef<InputElement, ChineseInputProps>(
  function ChineseInput(
    {
      enabled = true,
      showHelp = true,
      multiline = false,
      locale = "en",
      showVirtualKeyboard: controlledVirtualKeyboard,
      onChange,
      onKeyDown,
      onKeyUp,
      onSelect,
      onBlur,
      onCompositionStart,
      onCompositionEnd,
      onCompositionUpdate,
      ...props
    },
    forwardedRef,
  ) {
    const Editor = multiline ? "textarea" : "input";
    const input = useRef<InputElement>(null),
      composing = useRef(false),
      replacing = useRef(false);
    const previous = useRef(String(props.value ?? props.defaultValue ?? ""));
    const active = useRef<Session | null>(null),
      nextCaret = useRef<{ value: string; position: number } | null>(null);
    const queuedCommit = useRef<" " | "Enter" | null>(null),
      id = useId(),
      labels = copy[locale];
    const [session, setSession] = useState<Session | null>(null),
      [engine, setEngine] = useState<PinyinEngine | null>(null);
    const [selected, setSelected] = useState(0),
      [tones, setTones] = useState(false),
      [failed, setFailed] = useState(false),
      [pressedKey, setPressedKey] = useState(""),
      [virtualKeyboardOpen, setVirtualKeyboardOpen] = useState(false);
    const keyboardVisible = controlledVirtualKeyboard ?? virtualKeyboardOpen;
    const usable = enabled && !props.disabled && !props.readOnly;
    const choices = useMemo(
      () =>
        session && engine && usable ? engine.candidates(session.raw, 512) : [],
      [session, engine, usable],
    );
    const page = Math.floor(selected / 9),
      visible = choices.slice(page * 9, page * 9 + 9);
    function update(next: Session | null) {
      active.current = next;
      setSession(next);
      setSelected(0);
    }
    useEffect(() => {
      if (!usable) {
        update(null);
        return;
      }
      let canceled = false;
      loadEngine()
        .then((value) => {
          if (!canceled) setEngine(value);
        })
        .catch(() => {
          if (!canceled) setFailed(true);
        });
      return () => {
        canceled = true;
      };
    }, [usable]);
    useLayoutEffect(() => {
      const element = input.current;
      if (!element) return;
      const caret = nextCaret.current;
      if (caret && caret.value === element.value) {
        element.setSelectionRange(caret.position, caret.position);
        nextCaret.current = null;
      }
      if (previous.current !== element.value) {
        previous.current = element.value;
        update(null);
      }
    }, [props.value]);

    function replace(start: number, end: number, text: string, caret: number) {
      const element = input.current!;
      const value =
        element.value.slice(0, start) + text + element.value.slice(end);
      nextCaret.current = { value, position: caret };
      replacing.current = true;
      Object.getOwnPropertyDescriptor(
        element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
        "value",
      )!.set!.call(element, value);
      element.dispatchEvent(
        new InputEvent("input", {
          bubbles: true,
          inputType: "insertReplacementText",
          data: text,
        }),
      );
      replacing.current = false;
      previous.current = value;
      element.setSelectionRange(caret, caret);
    }
    function commit(candidate: PinyinCandidate, suffix = "", dropTail = 0) {
      const current = active.current;
      if (!current) return;
      const consumed = candidate.consumed + dropTail;
      const remaining = current.raw.slice(consumed);
      const start = current.start + candidate.text.length + suffix.length;
      update(
        remaining && allowed.test(remaining)
          ? { start, end: start + remaining.length, raw: remaining }
          : null,
      );
      replace(
        current.start,
        current.start + consumed,
        candidate.text + suffix,
        start + remaining.length,
      );
    }
    useEffect(() => {
      if (failed && queuedCommit.current) {
        const key = queuedCommit.current;
        queuedCommit.current = null;
        update(null);
        if ((key === " " || (multiline && key === "Enter")) && input.current) {
          const start =
            input.current.selectionStart ?? input.current.value.length;
          replace(start, input.current.selectionEnd ?? start, key === "Enter" ? "\n" : " ", start + 1);
        }
        return;
      }
      if (engine && queuedCommit.current) {
        queuedCommit.current = null;
        const current = active.current;
        const candidate = current && engine.candidates(current.raw)[0];
        if (candidate) commit(candidate);
      }
    }, [engine, failed]);

    return (
      <div className="pinyin-input">
        <Editor
          {...props}
          id={props.id ?? `${id}-field`}
          name={props.name ?? "chineseInput"}
          ref={(element: InputElement | null) => {
            input.current = element;
            if (typeof forwardedRef === "function") forwardedRef(element);
            else if (forwardedRef) forwardedRef.current = element;
          }}
          autoComplete={props.autoComplete ?? (usable ? "off" : undefined)}
          autoCapitalize={props.autoCapitalize ?? (usable ? "none" : undefined)}
          spellCheck={props.spellCheck ?? !usable}
          aria-controls={
            choices.length ? `${id}-candidates` : props["aria-controls"]
          }
          aria-activedescendant={
            choices.length ? `${id}-${selected}` : undefined
          }
          onChange={(event) => {
            const element = event.currentTarget,
              value = element.value;
            const edit = difference(previous.current, value);
            previous.current = value;
            if (replacing.current) {
              onChange?.(event);
              return;
            }
            if (
              !usable ||
              composing.current ||
              (event.nativeEvent as InputEvent).isComposing
            ) {
              update(null);
              onChange?.(event);
              return;
            }
            const current = active.current,
              delta = edit.newEnd - edit.oldEnd;
            const inserted = value.slice(edit.start, edit.newEnd);
            let next: Session | null = null;
            if (
              current &&
              edit.start >= current.start &&
              edit.oldEnd <= current.end
            ) {
              const end = current.end + delta,
                raw = value.slice(current.start, end);
              next =
                raw && allowed.test(raw)
                  ? { start: current.start, end, raw }
                  : null;
              const candidate = engine?.candidates(current.raw)[selected];
              if (
                candidate &&
                (inserted === " " || (multiline && inserted === "\n") || punctuation[inserted]) &&
                edit.start === current.end
              ) {
                update({ start: current.start, end, raw });
                onChange?.(event);
                commit(candidate, inserted === "\n" ? "\n" : punctuation[inserted] ?? "", inserted.length);
                return;
              }
            } else if (inserted && allowed.test(inserted))
              next = { start: edit.start, end: edit.newEnd, raw: inserted };
            if (
              punctuation[inserted] &&
              !(inserted === ":" && current?.raw.endsWith("u"))
            ) {
              update(null);
              onChange?.(event);
              replace(
                edit.start,
                edit.newEnd,
                punctuation[inserted]!,
                edit.start + 1,
              );
              return;
            }
            update(next);
            onChange?.(event);
          }}
          onKeyDown={(event) => {
            if (
              usable &&
              !composing.current &&
              !event.nativeEvent.isComposing &&
              event.nativeEvent.keyCode !== 229 &&
              !event.ctrlKey &&
              !event.metaKey &&
              !event.altKey
            ) {
              const current = active.current,
                candidate = choices[selected];
              if (current && (event.key === " " || event.key === "Enter")) {
                if (candidate) {
                  event.preventDefault();
                  commit(candidate);
                } else if (!engine && !failed) {
                  event.preventDefault();
                  queuedCommit.current = event.key;
                }
              } else if (
                candidate &&
                (event.key === "ArrowDown" || event.key === "ArrowUp")
              ) {
                event.preventDefault();
                setSelected(
                  (index) =>
                    (index +
                      (event.key === "ArrowDown" ? 1 : -1) +
                      choices.length) %
                    choices.length,
                );
              } else if (
                candidate &&
                (event.key === "PageDown" || event.key === "PageUp")
              ) {
                event.preventDefault();
                setSelected(
                  Math.max(
                    0,
                    Math.min(
                      choices.length - 1,
                      (page + (event.key === "PageDown" ? 1 : -1)) * 9,
                    ),
                  ),
                );
              } else if (
                candidate &&
                /^[1-9]$/.test(event.key) &&
                !(tones && /^[1-5]$/.test(event.key)) &&
                visible[Number(event.key) - 1]
              ) {
                event.preventDefault();
                commit(visible[Number(event.key) - 1]!);
              } else if (
                punctuation[event.key] &&
                !(event.key === ":" && current?.raw.endsWith("u"))
              ) {
                event.preventDefault();
                if (candidate) commit(candidate, punctuation[event.key]);
                else {
                  update(null);
                  const start =
                    event.currentTarget.selectionStart ??
                    event.currentTarget.value.length;
                  const end = event.currentTarget.selectionEnd ?? start;
                  replace(start, end, punctuation[event.key]!, start + 1);
                }
              } else if (
                [
                  "Escape",
                  "ArrowLeft",
                  "ArrowRight",
                  "Home",
                  "End",
                  "Tab",
                ].includes(event.key)
              )
                update(null);
            }
            setPressedKey(event.code || event.key.toUpperCase());
            onKeyDown?.(event);
          }}
          onKeyUp={(event) => {
            setPressedKey("");
            onKeyUp?.(event);
          }}
          onSelect={(event) => {
            const current = active.current;
            if (
              current &&
              (event.currentTarget.selectionStart !==
                event.currentTarget.selectionEnd ||
                event.currentTarget.selectionStart! < current.start ||
                event.currentTarget.selectionStart! > current.end)
            )
              update(null);
            onSelect?.(event);
          }}
          onBlur={(event) => {
            update(null);
            queuedCommit.current = null;
            setPressedKey("");
            onBlur?.(event);
          }}
          onCompositionStart={(event) => {
            composing.current = true;
            update(null);
            queuedCommit.current = null;
            onCompositionStart?.(event);
          }}
          onCompositionUpdate={onCompositionUpdate}
          onCompositionEnd={(event) => {
            composing.current = false;
            previous.current = event.currentTarget.value;
            update(null);
            onCompositionEnd?.(event);
          }}
        />
        {choices.length > 0 && (
          <div
            className="pinyin-candidates"
            role="listbox"
            id={`${id}-candidates`}
            aria-label={labels.candidates}
          >
            {visible.map((candidate, index) => (
              <button
                type="button"
                role="option"
                id={`${id}-${page * 9 + index}`}
                data-hanzi={candidate.text}
                aria-selected={page * 9 + index === selected}
                className={page * 9 + index === selected ? "selected" : ""}
                key={candidate.text}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => {
                  commit(candidate);
                  input.current?.focus();
                }}
              >
                <small>{index + 1}</small> <span>{candidate.text}</span>{" "}
                {showHelp && <small>{candidate.pinyin}</small>}
              </button>
            ))}
            {choices.length > 9 && (
              <div className="pinyin-pages">
                <button
                  type="button"
                  aria-label={
                    locale === "vi"
                      ? "Chữ phía trước"
                      : locale === "zh"
                        ? "上一页候选"
                        : "Previous candidates"
                  }
                  disabled={!page}
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setSelected((page - 1) * 9);
                    input.current?.focus();
                  }}
                >
                  ‹
                </button>
                <small>
                  {page + 1} / {Math.ceil(choices.length / 9)}
                </small>
                <button
                  type="button"
                  aria-label={
                    locale === "vi"
                      ? "Chữ tiếp theo"
                      : locale === "zh"
                        ? "下一页候选"
                        : "Next candidates"
                  }
                  disabled={(page + 1) * 9 >= choices.length}
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setSelected((page + 1) * 9);
                    input.current?.focus();
                  }}
                >
                  ›
                </button>
              </div>
            )}
          </div>
        )}
        {usable && (
          <div className="pinyin-toolbar">
            <button
              type="button"
              className="pinyin-tones"
              aria-label={labels.tones}
              aria-pressed={tones}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => {
                setTones((value) => !value);
                input.current?.focus();
              }}
            >
              1–5
            </button>
            <button
              type="button"
              className={`pinyin-tones pinyin-keyboard-toggle ${keyboardVisible ? "active" : ""}`}
              aria-label={
                locale === "vi"
                  ? "Bàn phím ảo hỗ trợ"
                  : locale === "zh"
                    ? "虚拟键盘辅助"
                    : "Virtual keyboard guide"
              }
              aria-pressed={keyboardVisible}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => {
                setVirtualKeyboardOpen((value) => !value);
                input.current?.focus();
              }}
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}
            >
              <AppIcon name="keyboard" size={14} />
            </button>
            {showHelp && <small className="muted">{labels.help}</small>}
            <small role="status" className="pinyin-status" data-reserve={labels.failed}>
              <span>{engine ? "" : failed ? labels.failed : labels.loading}</span>
            </small>
            {showHelp && (
              <a
                className="pinyin-attribution"
                href="/pinyin/NOTICE.txt"
                target="_blank"
                rel="noreferrer"
              >
                {labels.attribution}
              </a>
            )}
          </div>
        )}
        {usable && keyboardVisible && (
          <div
            className="keyboard-overlay pinyin-keyboard-overlay"
            role="region"
            aria-label={
              locale === "vi"
                ? "Bàn phím ảo hỗ trợ"
                : locale === "zh"
                  ? "虚拟键盘辅助"
                  : "Virtual keyboard guide"
            }
          >
            {["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"].map((row) => (
              <div key={row}>
                {row.split("").map((k) => (
                  <kbd
                    className={
                      pressedKey === `Key${k}` ||
                      pressedKey.toUpperCase() === k ||
                      pressedKey.toUpperCase() === `KEY${k}`
                        ? "pressed"
                        : ""
                    }
                    key={k}
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  },
);
