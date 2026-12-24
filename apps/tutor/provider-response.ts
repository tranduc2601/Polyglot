import {
  unavailableAnswer,
  readProviderResponse,
} from "../../packages/runtime/speech-providers.js";

export { unavailableAnswer, readProviderResponse };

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
