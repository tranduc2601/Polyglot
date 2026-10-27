import type { CompiledTestbankForm } from "../apps/learning/testbank-store.js";
export function parseTestbankMarkdown(
  text: string,
  options: { sourcePath: string },
): {
  forms: CompiledTestbankForm[];
  issues: { code: string; sourcePath?: string }[];
};
export function buildTestbankIndex(options: {
  sourceRoot: string;
  outputRoot: string;
}): Promise<{
  revision: string;
  sources: number;
  forms: number;
  playable: number;
  questions: number;
  unrecognizedSources: string[];
}>;
