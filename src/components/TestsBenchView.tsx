import { useMemo, useState } from 'react';
import { Play, Search } from 'lucide-react';
import { BENCH_REPORTS } from '../data/touchtuneData';
import { TestRunResponse } from '../types';

export function TestsBenchView() {
  const [running, setRunning] = useState(false);
  const [testRun, setTestRun] = useState<TestRunResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [showRaw, setShowRaw] = useState(false);

  const runSuite = async () => {
    setRunning(true);
    setError(null);
    try {
      const res = await fetch('/api/tests/run', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Test execution failed');
      } else {
        setTestRun(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach test runner');
    } finally {
      setRunning(false);
    }
  };

  const filteredTests = useMemo(() => {
    if (!testRun) return [];
    const q = query.trim().toLowerCase();
    if (!q) return testRun.tests;
    return testRun.tests.filter(
      (t) => t.description.toLowerCase().includes(q) || String(t.number).includes(q),
    );
  }, [testRun, query]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Host Tests &amp; Bench Reports
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Execute the repository&apos;s disposable POSIX regression suite (<span className="font-mono">./tests/run.sh</span>)
            and compare physical 2019 CX-5 bench validation cycles.
          </p>
        </div>

        <button
          type="button"
          onClick={runSuite}
          disabled={running}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="w-4 h-4" />
          {running ? 'Running 49 host tests...' : 'Run Host Test Suite'}
        </button>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm">
            <span className="font-semibold text-slate-900">Regression Suite Output</span>
            {testRun && (
              <span className="ml-3 text-xs text-slate-600 tabular-nums">
                <span className={testRun.passed ? 'text-emerald-700 font-medium' : 'text-red-700 font-medium'}>
                  {testRun.passedCount} / {testRun.total} passed
                </span>
                {' · '}
                {(testRun.durationMs / 1000).toFixed(1)}s
              </span>
            )}
          </div>

          {testRun && (
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter tests..."
                  className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white text-slate-900"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowRaw((v) => !v)}
                className="text-xs font-medium text-slate-700 hover:text-slate-900 underline underline-offset-4 whitespace-nowrap cursor-pointer"
              >
                {showRaw ? 'Show table' : 'Raw TAP log'}
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="px-6 py-4 text-sm text-red-700 border-b border-slate-200">{error}</div>
        )}

        {!testRun && !running && (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            Click <strong className="text-slate-800">Run Host Test Suite</strong> to execute all 49
            disposable fixture tests covering install, repair, removal, absent NVRAM keys, signals,
            rollback, optional <span className="font-mono">oem-aa-mod</span> pairing, and
            reproducible ZIP verification.
          </div>
        )}

        {running && (
          <div className="px-6 py-10 text-center text-sm text-slate-600">
            Running <span className="font-mono">sh tests/run.sh</span> in disposable temp
            directories (typically takes 25–35 seconds)...
          </div>
        )}

        {testRun && showRaw && (
          <pre className="p-5 bg-slate-950 text-slate-200 font-mono text-xs overflow-auto max-h-[420px] leading-relaxed">
            {testRun.rawOutput}
          </pre>
        )}

        {testRun && !showRaw && (
          <div className="max-h-[400px] overflow-auto divide-y divide-slate-200">
            {filteredTests.map((t) => (
              <div
                key={t.number}
                className="px-6 py-2.5 flex items-center justify-between gap-4 text-xs hover:bg-slate-50/70"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-slate-400 tabular-nums w-6 shrink-0">
                    {t.number}.
                  </span>
                  <span className="text-slate-800 truncate">{t.description}</span>
                </div>
                <span
                  className={
                    t.status === 'ok'
                      ? 'font-mono text-emerald-700 shrink-0'
                      : 'font-mono text-red-700 shrink-0'
                  }
                >
                  {t.status === 'ok' ? 'ok' : 'not ok'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-5">
        <h2 className="text-base font-semibold text-slate-900">Physical Bench Validation Reports</h2>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {BENCH_REPORTS.map((report) => (
            <article key={report.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    TouchTune {report.version} — {report.date}
                  </h3>
                  <span className="text-xs font-medium text-emerald-700 tabular-nums">
                    {report.hostTests}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{report.vehicle}</p>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">{report.highlight}</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-500 font-medium">
                      <th className="px-5 py-2">Check</th>
                      <th className="px-3 py-2">Before</th>
                      <th className="px-3 py-2">After Install</th>
                      <th className="px-5 py-2">After Removal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {report.rows.map((row) => (
                      <tr key={row.check}>
                        <td className="px-5 py-2.5 text-slate-700">{row.check}</td>
                        <td className="px-3 py-2.5 font-mono text-slate-600 tabular-nums">
                          {row.before}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-900 tabular-nums">
                          {row.afterInstall}
                        </td>
                        <td className="px-5 py-2.5 font-mono text-slate-600 tabular-nums">
                          {row.afterRemove}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 text-xs font-mono text-slate-500 truncate">
                {report.packageName} · sha256 {report.packageSha256}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
