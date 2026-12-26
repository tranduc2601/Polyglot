import { AppError } from "../../packages/runtime/security.js";
import type { Lesson, Locale, Question } from "../../packages/contracts/index.js";
import { curriculumAnswer, tutorContext } from "./evidence.js";
import { tutorInstructions, type TutorProvider } from "./providers.js";
import { readProviderResponse } from "./provider-response.js";
import type { DocumentQuestion, DocumentAnswer } from "./document-provider.js";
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

  async function answerDetailed(input: {
    lesson: Lesson;
    question: string;
    locale: Locale;
    signal?: AbortSignal;
    practiceQuestion?: Pick<Question, "prompt" | "options">;
    userId?: string;
  }): Promise<{
    answer: string;
    source: "curriculum" | "local_ai" | "remote_ai" | "static_fallback";
    liveAI: boolean;
  }> {
    const { lesson, question, locale, signal, practiceQuestion, userId } = input;
    signal?.throwIfAborted();

    const staticDirect = curriculumAnswer(lesson, question, locale);
    if (staticDirect) {
      return { answer: staticDirect, source: "curriculum", liveAI: false };
    }

    const userPrompt = compressAndScrubContext(lesson, question, locale, practiceQuestion);

    if (ollamaUrl && ollamaBreaker.canAttempt()) {
      try {
        const base = assertLocalOllamaUrl(ollamaUrl);
        const endpoint = new URL("/api/chat", base).toString();
        const timeoutSignal = AbortSignal.timeout(4000);
        const reqSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
        const data = (await readProviderResponse(
          () =>
            fetchFn(endpoint, {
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
            }),
          reqSignal,
          131072,
        )) as { message?: { content?: string } };
        const text = data.message?.content?.trim();
        if (text) {
          ollamaBreaker.recordSuccess();
          return { answer: text, source: "local_ai", liveAI: true };
        }
        ollamaBreaker.recordFailure();
      } catch (err) {
        if (signal?.aborted) throw err;
        ollamaBreaker.recordFailure();
      }
    }

    let remoteAdmitted = false;
    const admitRemote = async (reqSignal: AbortSignal) => {
      if (remoteAdmitted) return;
      await options.beforeRemoteRequest?.(reqSignal, userId);
      remoteAdmitted = true;
    };

    if (groqKey && groqBreaker.canAttempt()) {
      const timeoutSignal = AbortSignal.timeout(12_000);
      const reqSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
      await admitRemote(reqSignal);
      try {
        const endpoint = assertAllowedRemoteAiUrl(GROQ_CHAT_URL).toString();
        const data = (await readProviderResponse(
          () =>
            fetchFn(endpoint, {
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
            }),
          reqSignal,
          131072,
        )) as { choices?: Array<{ message?: { content?: string } }> };
        const text = data.choices?.[0]?.message?.content?.trim();
        if (text) {
          groqBreaker.recordSuccess();
          return { answer: text, source: "remote_ai", liveAI: true };
        }
        groqBreaker.recordFailure();
      } catch (err) {
        if (signal?.aborted) throw err;
        if (err instanceof AppError && err.status === 429) throw err;
        groqBreaker.recordFailure();
      }
    }

    if (geminiKey && geminiBreaker.canAttempt()) {
      const timeoutSignal = AbortSignal.timeout(12_000);
      const reqSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
      await admitRemote(reqSignal);
      try {
        const endpoint = assertAllowedRemoteAiUrl(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent`,
        ).toString();
        const data = (await readProviderResponse(
          () =>
            fetchFn(endpoint, {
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
            }),
          reqSignal,
          131072,
        )) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          geminiBreaker.recordSuccess();
          return { answer: text, source: "remote_ai", liveAI: true };
        }
        geminiBreaker.recordFailure();
      } catch (err) {
        if (signal?.aborted) throw err;
        if (err instanceof AppError && err.status === 429) throw err;
        geminiBreaker.recordFailure();
      }
    }

    return {
      answer: safeStaticFallback(lesson, locale),
      source: "static_fallback",
      liveAI: false,
    };
  }

  return {
    kind: "hybrid",
    shouldCall: ({ lesson, question, locale }) =>
      !curriculumAnswer(lesson, question, locale),
    answerDetailed,
    async answer(input) {
      return (await answerDetailed(input)).answer;
    },
    async answerDocument(doc: DocumentQuestion): Promise<DocumentAnswer | undefined> {
      const excerptBlock = doc.excerpts
        .slice(0, 4)
        .map((ex, i) => `[${i}] ${ex}`)
        .join("\n")
        .slice(0, MAX_GROQ_PROMPT_CHARS);
      const docPrompt = scrubPiiForExternalAi(
        `Document: ${doc.title}\nExcerpts:\n${excerptBlock}\nQuestion: ${doc.question}\nReply concisely in ${doc.locale}.`,
      );
      if (ollamaUrl && ollamaBreaker.canAttempt()) {
        try {
          const base = assertLocalOllamaUrl(ollamaUrl);
          const endpoint = new URL("/api/chat", base).toString();
          const reqSignal = doc.signal ? AbortSignal.any([doc.signal, AbortSignal.timeout(4000)]) : AbortSignal.timeout(4000);
          const data = (await readProviderResponse(
            () =>
              fetchFn(endpoint, {
                method: "POST",
                redirect: "error",
                signal: reqSignal,
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                  model: ollamaModel,
                  stream: false,
                  messages: [
                    { role: "system", content: tutorInstructions(doc.locale) },
                    { role: "user", content: docPrompt },
                  ],
                }),
              }),
            reqSignal,
            131072,
          )) as { message?: { content?: string } };
          const text = data.message?.content?.trim();
          if (text) {
            ollamaBreaker.recordSuccess();
            return { answer: text.slice(0, 4000), citations: [0] };
          }
          ollamaBreaker.recordFailure();
        } catch {
          if (doc.signal?.aborted) return undefined;
          ollamaBreaker.recordFailure();
        }
      }
      if (groqKey && groqBreaker.canAttempt()) {
        try {
          const reqSignal = doc.signal ? AbortSignal.any([doc.signal, AbortSignal.timeout(10_000)]) : AbortSignal.timeout(10_000);
          await options.beforeRemoteRequest?.(reqSignal);
          const endpoint = assertAllowedRemoteAiUrl(GROQ_CHAT_URL).toString();
          const data = (await readProviderResponse(
            () =>
              fetchFn(endpoint, {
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
                    { role: "system", content: tutorInstructions(doc.locale) },
                    { role: "user", content: docPrompt },
                  ],
                }),
              }),
            reqSignal,
            131072,
          )) as { choices?: Array<{ message?: { content?: string } }> };
          const text = data.choices?.[0]?.message?.content?.trim();
          if (text) {
            groqBreaker.recordSuccess();
            return { answer: text.slice(0, 4000), citations: [0] };
          }
          groqBreaker.recordFailure();
        } catch {
          if (doc.signal?.aborted) return undefined;
          groqBreaker.recordFailure();
        }
      }
      if (geminiKey && geminiBreaker.canAttempt()) {
        try {
          const reqSignal = doc.signal ? AbortSignal.any([doc.signal, AbortSignal.timeout(10_000)]) : AbortSignal.timeout(10_000);
          await options.beforeRemoteRequest?.(reqSignal);
          const endpoint = assertAllowedRemoteAiUrl(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent`,
          ).toString();
          const data = (await readProviderResponse(
            () =>
              fetchFn(endpoint, {
                method: "POST",
                redirect: "error",
                signal: reqSignal,
                headers: {
                  "x-goog-api-key": geminiKey,
                  "content-type": "application/json",
                },
                body: JSON.stringify({
                  contents: [{ role: "user", parts: [{ text: `${tutorInstructions(doc.locale)}\n\n${docPrompt}` }] }],
                  generationConfig: { maxOutputTokens: 350 },
                }),
              }),
            reqSignal,
            131072,
          )) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (text) {
            geminiBreaker.recordSuccess();
            return { answer: text.slice(0, 4000), citations: [0] };
          }
          geminiBreaker.recordFailure();
        } catch {
          if (doc.signal?.aborted) return undefined;
          geminiBreaker.recordFailure();
        }
      }
      return undefined;
    },
  };
}
