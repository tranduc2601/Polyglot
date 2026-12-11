export const DEFAULT_TESTBANK_ROOT: string;
export const DEFAULT_ERRATA_OUTPUT: string;

export interface TestbankErrataEntry {
  formId: string;
  sourceHash: string;
  formRevision: string;
  suppressByDefault: boolean;
  issueCodes: string[];
  notes: string;
  questionPatches?: Record<string, { rationale?: string }>;
}

export interface TestbankErrataOverlay {
  schemaVersion: 1;
  generatedAt: string;
  sourceRevision: string;
  stats: {
    totalForms: number;
    annotatedForms: number;
    partialSuppressedForms: number;
    missingKeyForms: number;
    missingRationaleForms: number;
    incompleteItemForms: number;
  };
  entries: Record<string, TestbankErrataEntry>;
}

export function buildTestbankErrata(options?: {
  testbankRoot?: string;
  outputPath?: string | null;
}): Promise<TestbankErrataOverlay>;
