import { AppError } from "../../packages/runtime/security.js";
import type { Lesson, Locale, Question } from "../../packages/contracts/index.js";
import { curriculumAnswer, tutorContext } from "./evidence.js";
import { tutorInstructions, type TutorProvider } from "./providers.js";
import {
  CircuitBreaker,
  assertAllowedRemoteAiUrl,
  assertLocalOllamaUrl,
  sanitizeTutorPayloadForExternalAi,
  scrubPiiForExternalAi,
} from "./ai-security.js";

export interface HybridTutorOptions {
  ollamaUrl?: string;
  ollamaModel?: string;
  groqApiKey?: string;
  groqModel?: string;
  geminiApiKey?: string;
  geminiModel?: string;
  fetchFn?: typeof fetch;
  beforeRemoteRequest?: (signal: AbortSignal, userId?: string) => Promise<void>;
}

const MAX_GROQ_PROMPT_CHARS = 3000;
const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b";
const DEFAULT_GEMINI_MODEL = "gemini-3.1-flash-lite";

function compressAndScrubContext(
  lesson: Lesson,
  question: string,
  locale: Locale,
  practiceQuestion?: Pick<Question, "prompt" | "options">,
): string {
  const sanitized = sanitizeTutorPayloadForExternalAi({
    lesson: tutorContext(lesson, locale),
    question,
    practiceQuestion,
    responseLanguage: { vi: "Vietnamese", en: "English", zh: "Chinese" }[locale],
  });
  let serialized = scrubPiiForExternalAi(JSON.stringify(sanitized));
  if (serialized.length > MAX_GROQ_PROMPT_CHARS) {
    // Keep question intact while trimming lesson excerpts to fit Groq 8K TPM budget
    const compactLesson = sanitizeTutorPayloadForExternalAi({
      lesson: {
        id: lesson.id,
        title: lesson.title[locale] ?? lesson.title.en ?? lesson.id,
        text: lesson.text.slice(0, 1200),
        explanation: (lesson.explanation[locale] ?? lesson.explanation.en ?? "").slice(0, 600),
      },
      question,
    });
    serialized = scrubPiiForExternalAi(JSON.stringify(compactLesson)).slice(0, MAX_GROQ_PROMPT_CHARS);
  }
  return serialized;
}

function safeStaticFallback(lesson: Lesson, locale: Locale): string {
  const title = lesson.title[locale] ?? lesson.title.en ?? lesson.title.vi ?? lesson.id;
  const explanation =
    lesson.explanation[locale] ?? lesson.explanation.en ?? lesson.explanation.vi ?? "";
  const firstWord = lesson.vocabulary[0]
    ? `${lesson.vocabulary[0].term} (${lesson.vocabulary[0].meaning[locale] ?? lesson.vocabulary[0].meaning.en ?? ""})`
    : "";
  if (locale === "vi") {
    return [
      `Hướng dẫn ôn tập nhanh cho bài "${title}":`,
      explanation,
      firstWord ? `Từ khóa trọng tâm: ${firstWord}.` : "",
      "Hãy thử đặt câu hỏi cụ thể về một từ hoặc mẫu câu ngay trong bài học này.",
    ]
      .filter(Boolean)
      .join(" ");
  }
  if (locale === "zh") {
    return [
      `课程「${title}」学习提示：`,
      explanation,
      firstWord ? `核心词汇示例：${firstWord}。` : "",
      "请直接针对本课中的生词或例句提问。",
    ]
      .filter(Boolean)
      .join(" ");
  }
  return [
    `Study guide for "${title}":`,
    explanation,
    firstWord ? `Key item: ${firstWord}.` : "",
    "Try asking about a specific word or sentence directly from this lesson.",
  ]
    .filter(Boolean)
    .join(" ");
}

export function createHybridTutorProvider(
  options: HybridTutorOptions = {},
): TutorProvider {
  const fetchFn = options.fetchFn ?? globalThis.fetch;
  const ollamaBreaker = new CircuitBreaker({ failureThreshold: 3, cooldownMs: 30_000 });
  const groqBreaker = new CircuitBreaker({ failureThreshold: 3, cooldownMs: 30_000 });
  const geminiBreaker = new CircuitBreaker({ failureThreshold: 3, cooldownMs: 30_000 });

  const groqKey = options.groqApiKey?.trim() || "";
  const groqModel = options.groqModel?.trim() || DEFAULT_GROQ_MODEL;
  const geminiKey = options.geminiApiKey?.trim() || "";
  const geminiModel = options.geminiModel?.trim() || DEFAULT_GEMINI_MODEL;
  const ollamaUrl = options.ollamaUrl?.trim() || "";
  const ollamaModel = options.ollamaModel?.trim() || "qwen3:4b-instruct";

  return {
    kind: "hybrid",
    shouldCall: ({ lesson, question, locale }) =>
      !curriculumAnswer(lesson, question, locale),
    async answer({ lesson, question, locale, signal, practiceQuestion, userId }) {
      signal?.throwIfAborted();

      // Tier 0: Free instant deterministic curriculum knowledge
      const staticDirect = curriculumAnswer(lesson, question, locale);
      if (staticDirect) return staticDirect;

      const userPrompt = compressAndScrubContext(lesson, question, locale, practiceQuestion);

      // Tier 1: Local Ollama (up to 4s)
      if (ollamaUrl && ollamaBreaker.canAttempt()) {
        try {
          const base = assertLocalOllamaUrl(ollamaUrl);
          const endpoint = new URL("/api/chat", base).toString();
          const timeoutSignal = AbortSignal.timeout(4000);
          const reqSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
          const res = await fetchFn(endpoint, {
            method: "POST",
            redirect: "error",
            signal: reqSignal,
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              model: ollamaModel,
              stream: false,
              messages: [
                { role: "system", content: tutorInstructions(locale) },
                { role: "user", content: userPrompt },
              ],
            }),
          });
          if (!res.ok) throw new Error(`Ollama status ${res.status}`);
          const data = (await res.json()) as { message?: { content?: string } };
          const text = data.message?.content?.trim();
          if (text) {
            ollamaBreaker.recordSuccess();
            return text;
          }
          ollamaBreaker.recordFailure();
        } catch (err) {
          if (signal?.aborted) throw err;
          ollamaBreaker.recordFailure();
        }
      }

      // Remote AI tier quota check (1 admission charge per remote request attempt)
      let remoteAdmitted = false;
      const admitRemote = async (reqSignal: AbortSignal) => {
        if (remoteAdmitted) return;
        await options.beforeRemoteRequest?.(reqSignal, userId);
        remoteAdmitted = true;
      };

      // Tier 2: Groq Free (12s, <= 3000 chars user prompt, max_tokens 350)
      if (groqKey && groqBreaker.canAttempt()) {
        const timeoutSignal = AbortSignal.timeout(12_000);
        const reqSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
        await admitRemote(reqSignal);
        try {
          const endpoint = assertAllowedRemoteAiUrl(GROQ_CHAT_URL).toString();
          const res = await fetchFn(endpoint, {
            method: "POST",
            redirect: "error",
            signal: reqSignal,
            headers: {
              authorization: `Bearer ${groqKey}`,
              "content-type": "application/json",
            },
            body: JSON.stringify({
              model: groqModel,
              max_tokens: 350,
              temperature: 0.3,
              messages: [
                { role: "system", content: tutorInstructions(locale) },
                { role: "user", content: userPrompt },
              ],
            }),
          });
          if (!res.ok) throw new Error(`Groq status ${res.status}`);
          const data = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const text = data.choices?.[0]?.message?.content?.trim();
          if (text) {
            groqBreaker.recordSuccess();
            return text;
          }
          groqBreaker.recordFailure();
        } catch (err) {
          if (signal?.aborted) throw err;
          if (err instanceof AppError && err.status === 429) throw err;
          groqBreaker.recordFailure();
        }
      }

      // Tier 3: Google Gemini Free (12s, PII scrubbed, maxOutputTokens 350)
      if (geminiKey && geminiBreaker.canAttempt()) {
        const timeoutSignal = AbortSignal.timeout(12_000);
        const reqSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
        await admitRemote(reqSignal);
        try {
          const endpoint = assertAllowedRemoteAiUrl(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent`,
          ).toString();
          const res = await fetchFn(endpoint, {
            method: "POST",
            redirect: "error",
            signal: reqSignal,
            headers: {
              "x-goog-api-key": geminiKey,
              "content-type": "application/json",
            },
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts: [
                    {
                      text: scrubPiiForExternalAi(
                        `${tutorInstructions(locale)}\n\n${userPrompt}`,
                      ),
                    },
                  ],
                },
              ],
              generationConfig: { maxOutputTokens: 350 },
            }),
          });
          if (!res.ok) throw new Error(`Gemini status ${res.status}`);
          const data = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (text) {
            geminiBreaker.recordSuccess();
            return text;
          }
          geminiBreaker.recordFailure();
        } catch (err) {
          if (signal?.aborted) throw err;
          if (err instanceof AppError && err.status === 429) throw err;
          geminiBreaker.recordFailure();
        }
      }

      // Tier 4: Graceful static curriculum guidance (never HTTP 500)
      return safeStaticFallback(lesson, locale);
    },
  };
}
