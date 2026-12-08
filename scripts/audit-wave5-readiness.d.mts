export interface Wave5ReadinessReport {
  auditedAt: string;
  repoRoot: string;
  metrics: {
    crossServiceAppImportsCount: number;
    crossServiceImportsSample: { file: string; target: string }[];
    inlineMigrationsCount: number;
    publicAudioWavCount: number;
    publicAudioTotalMB: number;
    publicTexturesTotalMB: number;
    testbankFormFilesOnDisk: number;
    agentSrsFixtureFiles: number;
    agentSrsFixtureMB: number;
  };
  readinessChecklist: {
    id: string;
    title: string;
    current: number;
    target: number;
    ready: boolean;
  }[];
}

export function auditWave5Readiness(repoRoot?: string): Promise<Wave5ReadinessReport>;
