import { AppError } from "../../packages/runtime/security.js";

export const unavailableAnswer = () =>
  new AppError(
    503,
    "HELP_AI_UNAVAILABLE",
    "AI response invalid or unavailable.",
  );

export async function readProviderResponse(
  fetchResponse: () => Promise<Response>,
  signal: AbortSignal,
  maxBytes = 65536,
): Promise<unknown> {
  let response: Response | undefined;
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  let complete = false;
  const cancel = () => {
    void reader?.cancel().catch(() => {});
  };
  try {
    signal.throwIfAborted();
    response = await fetchResponse();
    signal.throwIfAborted();
    if (!response.ok || !response.body) throw unavailableAnswer();
    reader = response.body.getReader();
    signal.addEventListener("abort", cancel, { once: true });
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let bytes = 0,
      text = "";
    while (true) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) throw unavailableAnswer();
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    const result: unknown = JSON.parse(text);
    complete = true;
    return result;
  } catch {
    throw unavailableAnswer();
  } finally {
    signal.removeEventListener("abort", cancel);
    if (!complete) {
      if (reader) await reader.cancel().catch(() => {});
      else await response?.body?.cancel().catch(() => {});
    }
    reader?.releaseLock();
  }
}

const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function completedResponseText(body: unknown, maxText = 12000) {
  if (
    !object(body) ||
    body.status !== "completed" ||
    body.error != null ||
    body.incomplete_details != null ||
    !Array.isArray(body.output)
  )
    throw unavailableAnswer();
  const messages: { phase: unknown; text: string }[] = [];
  let refused = false;
  for (const item of body.output) {
    if (!object(item)) throw unavailableAnswer();
    if (item.type === "reasoning") continue;
    if (
      item.type !== "message" ||
      item.role !== "assistant" ||
      item.status !== "completed" ||
      !Array.isArray(item.content) ||
      (item.phase != null &&
        item.phase !== "commentary" &&
        item.phase !== "final_answer")
    )
      throw unavailableAnswer();
    const text: string[] = [];
    for (const part of item.content) {
      if (!object(part)) throw unavailableAnswer();
      if (part.type === "refusal") {
        refused = true;
        continue;
      }
      if (part.type !== "output_text" || typeof part.text !== "string")
        throw unavailableAnswer();
      text.push(part.text);
    }
    messages.push({ phase: item.phase, text: text.join("\n") });
  }
  if (refused) return;
  const final = messages.some((item) => item.phase === "final_answer");
  const text = messages
    .filter((item) =>
      final ? item.phase === "final_answer" : item.phase == null,
    )
    .map((item) => item.text)
    .join("\n")
    .trim();
  if (!text || text.length > maxText) throw unavailableAnswer();
  return text;
}
