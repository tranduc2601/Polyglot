export interface SecurityConfigAuditReport {
  ok: boolean;
  checkedAt: string;
  checks: Array<Record<string, unknown>>;
  errors: string[];
}

export function runSecurityConfigAudit(repoRoot?: string): Promise<SecurityConfigAuditReport>;
