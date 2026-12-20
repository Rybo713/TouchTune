export type NavView =
  | 'overview'
  | 'suite'
  | 'simulator'
  | 'android-auto'
  | 'performance'
  | 'payload'
  | 'tests'
  | 'docs';

export interface PayloadEntry {
  key: string;
  relativePath: string;
  displayName: string;
  category: 'runtime' | 'document' | 'launcher';
  expectedSha256: string | null;
  actualSha256: string;
  bytes: number;
  mode: string;
  expectedMode: string;
  status: 'verified' | 'mismatch' | 'missing' | 'document';
  inspectable: boolean;
}

export interface PayloadResponse {
  version: string;
  mediaIdentity: string;
  mediaIdentityCksum: { crc: number; bytes: number };
  launcherName: string;
  launcherCommand: string;
  manifestCurrent: boolean;
  releaseCheckOk: boolean;
  releaseCheckMessage: string;
  entries: PayloadEntry[];
  checkedAt: string;
}

export interface TestResultItem {
  number: number;
  description: string;
  status: 'ok' | 'not_ok';
}

export interface TestRunResponse {
  passed: boolean;
  exitCode: number;
  total: number;
  passedCount: number;
  failedCount: number;
  durationMs: number;
  tests: TestResultItem[];
  rawOutput: string;
  ranAt: string;
}

export interface DocItem {
  id: string;
  title: string;
  filename: string;
  content: string;
}

export interface OptimizationAuditItem {
  id: string;
  title: string;
  scope: 'installer' | 'runtime';
  safetyImpact: 'None (safe)' | 'Requires bench check';
  location: string;
  baselineCost: string;
  optimizedCost: string;
  forksSaved: number;
  opensslSaved: number;
  commonReadsSaved: number;
  summary: string;
  beforeSnippet: string;
  afterSnippet: string;
}

export interface OptimizationMetrics {
  baselineOpensslTotal: number;
  optimizedOpensslTotal: number;
  baselineCommonHashes: number;
  optimizedCommonHashes: number;
  baselineMetaGrepForks: number;
  optimizedMetaGrepForks: number;
  baselineStatForks: number;
  optimizedStatForks: number;
  baselineVersionForks: number;
  optimizedVersionForks: number;
  runtimeBytesDelta: number;
  runtimePersistentDaemons: number;
  scriptCounts: {
    file: string;
    lines: number;
    bytes: number;
  }[];
}
