import { PayloadEntry } from '../types';

export interface UsbCheckIssue {
  severity: 'error' | 'warning';
  code: string;
  message: string;
}

export interface UsbVerificationReport {
  ok: boolean;
  checkedFiles: number;
  verifiedCount: number;
  issues: UsbCheckIssue[];
  results: Array<{
    name: string;
    expected: string;
    actual: string;
    status: 'verified' | 'mismatch' | 'missing';
  }>;
}

async function sha256File(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function normalizedRelativePath(file: File): string {
  const raw = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
  const parts = raw.split('/').filter(Boolean);
  // Strip top-level USB folder name when selected via directory picker.
  if (parts.length > 1) {
    return parts.slice(1).join('/');
  }
  return parts[0] || file.name;
}

export async function verifySelectedUsbFiles(
  fileList: FileList | File[],
  manifestEntries: PayloadEntry[],
  expectedLauncherName: string,
): Promise<UsbVerificationReport> {
  const files = Array.from(fileList);
  const byPath = new Map<string, File>();
  const issues: UsbCheckIssue[] = [];

  for (const file of files) {
    const rel = normalizedRelativePath(file);
    byPath.set(rel, file);

    // Mirror macos-usb-eject.sh checks for conflicting launchers and patches.
    const base = rel.split('/').pop() || rel;
    if (/\.up$/i.test(base) && rel !== expectedLauncherName) {
      if (base.startsWith('._')) {
        issues.push({
          severity: 'error',
          code: 'appledouble-launcher',
          message: `macOS AppleDouble file found (${rel}). Run macos-usb-eject.sh before inserting into the CMU.`,
        });
      } else {
        issues.push({
          severity: 'error',
          code: 'extra-launcher',
          message: `Undeclared launcher found: ${rel}. Remove conflicting .up files.`,
        });
      }
    }

    if (/^patches\/[^/]+\.sh$/.test(rel) && rel !== 'patches/touch-while-driving.sh') {
      issues.push({
        severity: 'error',
        code: 'extra-patch',
        message: `Unmanifested patch script found: ${rel}. Remove leftover patches.`,
      });
    }

    if (base === '.DS_Store') {
      issues.push({
        severity: 'warning',
        code: 'finder-metadata',
        message: `Finder metadata file (${rel}) detected; harmless, though macos-usb-eject.sh cleans it.`,
      });
    }
  }

  const runtimeEntries = manifestEntries.filter(
    (e) => e.category === 'runtime' || e.category === 'launcher',
  );
  const results: UsbVerificationReport['results'] = [];

  for (const entry of runtimeEntries) {
    const expectedPath = entry.key === '@launcher' ? expectedLauncherName : entry.key;
    const match = byPath.get(expectedPath);
    if (!match) {
      results.push({
        name: entry.key === '@launcher' ? '@launcher' : expectedPath,
        expected: entry.expectedSha256 || '',
        actual: '',
        status: 'missing',
      });
      issues.push({
        severity: 'error',
        code: 'missing-file',
        message: `Required payload file missing: ${expectedPath}.`,
      });
      continue;
    }

    const actual = await sha256File(match);
    const ok = entry.expectedSha256 === actual;
    results.push({
      name: entry.key === '@launcher' ? '@launcher' : expectedPath,
      expected: entry.expectedSha256 || '',
      actual,
      status: ok ? 'verified' : 'mismatch',
    });

    if (!ok) {
      issues.push({
        severity: 'error',
        code: 'digest-mismatch',
        message: `SHA-256 mismatch for ${expectedPath}. Re-extract the release ZIP onto a clean USB.`,
      });
    }

    if (entry.key === 'jci-autoupdate' && match.size !== 0) {
      issues.push({
        severity: 'error',
        code: 'non-empty-trigger',
        message: 'jci-autoupdate must be an empty (0 byte) trigger file.',
      });
    }
  }

  const verifiedCount = results.filter((r) => r.status === 'verified').length;
  const hasErrors = issues.some((i) => i.severity === 'error');

  return {
    ok: !hasErrors && verifiedCount === runtimeEntries.length,
    checkedFiles: files.length,
    verifiedCount,
    issues,
    results,
  };
}
