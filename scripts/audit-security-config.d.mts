export interface SecurityConfigAuditReport {
  ok: boolean;
  checkedAt: string;
  checks: Array<Record<string, unknown>>;
  errors: string[];
}

export function runSecurityConfigAudit(repoRoot?: string): Promise<SecurityConfigAuditReport>;
export function auditSqlTemplatesInSource(source: string, relPath: string): string[];
export function scanTrackedSecretsInSource(source: string, relPath: string): string[];
