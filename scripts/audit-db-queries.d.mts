export function runDbQueryAudit(): Promise<{
  ok: boolean;
  checkedAt: string;
  totalConcurrentIndexes: number;
  plans: Array<{
    id: string;
    expectedIndex: string;
    usesExpectedIndex: boolean;
    nodes: Array<{ nodeType: string; indexName: string | null }>;
  }>;
  errors: string[];
}>;
