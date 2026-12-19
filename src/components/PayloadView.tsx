import { useRef, useState } from 'react';
import { Download, FolderOpen, FileCode2, X } from 'lucide-react';
import { TOUCHTUNE_CONSTANTS } from '../data/touchtuneData';
import { PayloadEntry, PayloadResponse } from '../types';
import { UsbVerificationReport, verifySelectedUsbFiles } from '../lib/usbVerifier';

interface PayloadViewProps {
  payload: PayloadResponse | null;
  onRefresh: () => void;
  onDownloadZip: () => void;
  downloading: boolean;
}

export function PayloadView({
  payload,
  onRefresh,
  onDownloadZip,
  downloading,
}: PayloadViewProps) {
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [usbReport, setUsbReport] = useState<UsbVerificationReport | null>(null);
  const [verifyingUsb, setVerifyingUsb] = useState(false);
  const [inspected, setInspected] = useState<{
    path: string;
    bytes: number;
    lines: number;
    sha256: string;
    content: string;
  } | null>(null);
  const [loadingSource, setLoadingSource] = useState(false);

  const handleFolderChange = async (files: FileList | null) => {
    if (!files || !files.length || !payload) return;
    setVerifyingUsb(true);
    try {
      const report = await verifySelectedUsbFiles(files, payload.entries, payload.launcherName);
      setUsbReport(report);
    } finally {
      setVerifyingUsb(false);
    }
  };

  const inspectFile = async (entry: PayloadEntry) => {
    if (!entry.inspectable) return;
    setLoadingSource(true);
    try {
      const res = await fetch(`/api/source?path=${encodeURIComponent(entry.relativePath)}`);
      if (res.ok) {
        setInspected(await res.json());
      }
    } finally {
      setLoadingSource(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Payload Manifest &amp; USB Verifier
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live SHA-256 verification of the repository&apos;s <span className="font-mono">usb/</span>{' '}
            directory, plus client-side USB drive checks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Re-check Manifest
          </button>
          <button
            type="button"
            onClick={onDownloadZip}
            disabled={downloading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {downloading ? 'Packaging...' : 'Download ZIP'}
          </button>
        </div>
      </div>

      {/* Browser-side USB Verifier */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Verify Your Prepared USB Stick</h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Checks all 8 payload hashes, empty <span className="font-mono">jci-autoupdate</span>,
              conflicting <span className="font-mono">*.up</span> / macOS{' '}
              <span className="font-mono">._*.up</span> launchers, and stray patches locally in your
              browser (nothing is uploaded).
            </p>
          </div>
          <div>
            <input
              ref={folderInputRef}
              type="file"
              multiple
              webkitdirectory=""
              className="hidden"
              onChange={(e) => handleFolderChange(e.target.files)}
            />
            <button
              type="button"
              onClick={() => folderInputRef.current?.click()}
              disabled={!payload || verifyingUsb}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FolderOpen className="w-4 h-4" />
              {verifyingUsb ? 'Hashing files...' : 'Select USB Folder'}
            </button>
          </div>
        </div>

        {usbReport && (
          <div className="border-t border-slate-200 pt-4 space-y-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span
                className={
                  usbReport.ok
                    ? 'text-emerald-700 font-semibold'
                    : 'text-red-700 font-semibold'
                }
              >
                {usbReport.ok ? 'TouchTune USB verified.' : 'USB verification failed.'}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-600 tabular-nums">
                {usbReport.verifiedCount} / 8 runtime files matched
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-600 tabular-nums">
                {usbReport.checkedFiles} files scanned
              </span>
            </div>

            {usbReport.issues.length > 0 && (
              <ul className="space-y-1.5 text-xs">
                {usbReport.issues.map((issue, idx) => (
                  <li
                    key={idx}
                    className={
                      issue.severity === 'error' ? 'text-red-700' : 'text-amber-700'
                    }
                  >
                    {issue.severity === 'error' ? 'Error: ' : 'Warning: '}
                    {issue.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Repository Payload Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Repository Payload Inventory</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {payload ? payload.releaseCheckMessage : 'Loading repository checks...'}
            </p>
          </div>
          {payload && (
            <div className="text-xs text-slate-600 font-mono">
              {payload.mediaIdentity} · cksum {payload.mediaIdentityCksum.crc}{' '}
              {payload.mediaIdentityCksum.bytes}
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-500 font-medium">
                <th className="px-6 py-2.5">File</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5 text-right">Mode</th>
                <th className="px-4 py-2.5 text-right">Bytes</th>
                <th className="px-4 py-2.5">SHA-256</th>
                <th className="px-6 py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {payload?.entries.map((entry) => (
                <tr key={entry.key} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-6 py-3 font-mono text-slate-900 max-w-[260px] truncate">
                    {entry.inspectable ? (
                      <button
                        type="button"
                        onClick={() => inspectFile(entry)}
                        className="inline-flex items-center gap-1.5 text-left hover:underline underline-offset-4 cursor-pointer max-w-full"
                      >
                        <FileCode2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{entry.key === '@launcher' ? '@launcher' : entry.displayName}</span>
                      </button>
                    ) : (
                      <span>{entry.key === '@launcher' ? '@launcher' : entry.displayName}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600 capitalize">{entry.category}</td>
                  <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                    {entry.mode}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                    {entry.bytes.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-500 max-w-[220px] truncate">
                    {entry.actualSha256}
                  </td>
                  <td className="px-6 py-3 text-right font-medium">
                    <span
                      className={
                        entry.status === 'verified'
                          ? 'text-emerald-700'
                          : entry.status === 'mismatch' || entry.status === 'missing'
                            ? 'text-red-700'
                            : 'text-slate-500'
                      }
                    >
                      {entry.status === 'verified'
                        ? 'Verified'
                        : entry.status === 'document'
                          ? 'Document'
                          : entry.status === 'mismatch'
                            ? 'Mismatch'
                            : 'Missing'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Common.js Exact Transformation */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Exact Common.js Single-Line Diff</h2>
          </div>
          <div className="p-4 bg-slate-950 font-mono text-xs space-y-1 overflow-x-auto">
            <div className="text-red-300">- {TOUCHTUNE_CONSTANTS.stockLine}</div>
            <div className="text-emerald-300">+ {TOUCHTUNE_CONSTANTS.patchedLine}</div>
          </div>
          <div className="px-5 py-3 border-t border-slate-200 text-xs text-slate-600 space-y-1 font-mono">
            <div className="truncate">stock: {TOUCHTUNE_CONSTANTS.stockCommonSha256}</div>
            <div className="truncate">patched: {TOUCHTUNE_CONSTANTS.patchedCommonSha256}</div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Decoded USB Launcher Command</h2>
          </div>
          <pre className="p-4 bg-slate-950 text-slate-200 font-mono text-xs overflow-x-auto whitespace-pre-wrap break-all leading-relaxed">
            {payload?.launcherCommand || 'Loading...'}
          </pre>
          <div className="px-5 py-3 border-t border-slate-200 text-xs text-slate-600">
            Selects exactly one mounted volume (`sda1`–`sdd1`) whose <span className="font-mono">TOUCHTUNE.ID</span>{' '}
            matches POSIX <span className="font-mono">cksum 745427070 17</span>.
          </div>
        </div>
      </section>

      {/* Source Inspector Drawer */}
      {(inspected || loadingSource) && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex justify-end">
          <div className="w-full max-w-3xl bg-white h-full shadow-xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="font-mono text-sm font-semibold text-slate-900 truncate">
                  {loadingSource ? 'Loading file...' : inspected?.path}
                </div>
                {inspected && !loadingSource && (
                  <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5 truncate">
                    {inspected.lines} lines · {inspected.bytes.toLocaleString()} bytes ·{' '}
                    {inspected.sha256.slice(0, 16)}…
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setInspected(null)}
                aria-label="Close source viewer"
                className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="flex-1 overflow-auto p-5 bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed">
              {loadingSource ? 'Reading file from repository...' : inspected?.content}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
