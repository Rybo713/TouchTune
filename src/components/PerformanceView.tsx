import { useState } from 'react';
import { OPTIMIZATION_ITEMS } from '../data/touchtuneData';
import { OptimizationMetrics } from '../types';

interface PerformanceViewProps {
  metrics: OptimizationMetrics | null;
}

export function PerformanceView({ metrics }: PerformanceViewProps) {
  const [filter, setFilter] = useState<'all' | 'installer' | 'runtime'>('all');

  const items = OPTIMIZATION_ITEMS.filter((item) =>
    filter === 'all' ? true : item.scope === filter,
  );

  const opensslBase = metrics?.baselineOpensslTotal ?? 23;
  const opensslOpt = metrics?.optimizedOpensslTotal ?? 15;
  const commonBase = metrics?.baselineCommonHashes ?? 11;
  const commonOpt = metrics?.optimizedCommonHashes ?? 6;
  const grepBase = metrics?.baselineMetaGrepForks ?? 48;
  const grepOpt = metrics?.optimizedMetaGrepForks ?? 0;
  const statBase = metrics?.baselineStatForks ?? 15;
  const statOpt = metrics?.optimizedStatForks ?? 5;
  const verBase = metrics?.baselineVersionForks ?? 8;
  const verOpt = metrics?.optimizedVersionForks ?? 0;

  const totalForksBase = opensslBase + grepBase + statBase + verBase;
  const totalForksOpt = opensslOpt + grepOpt + statOpt + verOpt;
  const totalForksSavedPct = Math.round(((totalForksBase - totalForksOpt) / totalForksBase) * 100);

  const barRows = [
    { label: 'Metadata grep forks', before: grepBase, after: grepOpt, unit: 'forks' },
    { label: 'OpenSSL SHA-256 spawns', before: opensslBase, after: opensslOpt, unit: 'spawns' },
    { label: 'stat attribute forks', before: statBase, after: statOpt, unit: 'forks' },
    { label: '98 KB Common.js full hashes', before: commonBase, after: commonOpt, unit: 'reads' },
    { label: 'version.ini pipeline forks', before: verBase, after: verOpt, unit: 'forks' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            CMU Speed &amp; Memory Optimization Audit
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-3xl">
            Short answer: <strong className="font-semibold text-slate-900">post-install runtime</strong>{' '}
            is already minimal (0 background daemons, 1 fewer JS event binding).{' '}
            <strong className="font-semibold text-slate-900">Installer execution</strong> on the
            i.MX6 CMU can eliminate <span className="font-mono tabular-nums">{totalForksBase - totalForksOpt}</span>{' '}
            redundant subprocess forks ({totalForksSavedPct}%) without dropping a single safety check.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {(['all', 'installer', 'runtime'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'all' ? 'All Findings' : tab}
            </button>
          ))}
        </div>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs text-slate-500">Runtime Daemons Added</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">0</div>
          <div className="mt-1 text-xs text-slate-500">Zero extra RAM after reboot</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Subprocess Forks (Install)</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {totalForksBase} → {totalForksOpt}
          </div>
          <div className="mt-1 text-xs text-emerald-700 font-medium tabular-nums">
            −{totalForksSavedPct}% peak fork pressure
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">OpenSSL SHA-256 Spawns</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {opensslBase} → {opensslOpt}
          </div>
          <div className="mt-1 text-xs text-emerald-700 font-medium tabular-nums">
            −{Math.round(((opensslBase - opensslOpt) / opensslBase) * 100)}% OpenSSL init overhead
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">98 KB Common.js Reads</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {commonBase} → {commonOpt}
          </div>
          <div className="mt-1 text-xs text-emerald-700 font-medium tabular-nums">
            −{Math.round(((commonBase - commonOpt) / commonBase) * 100)}% eMMC read passes
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">
            First-Time Install Subprocess Comparison (BusyBox ash)
          </h2>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-300" /> Baseline v1.2.1
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-900" /> Safe optimized
            </span>
          </div>
        </div>

        <div className="space-y-4">
          {barRows.map((row) => {
            const max = Math.max(row.before, 1);
            const beforePct = (row.before / max) * 100;
            const afterPct = (row.after / max) * 100;
            return (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800">{row.label}</span>
                  <span className="font-mono text-slate-600 tabular-nums">
                    {row.before} → {row.after} {row.unit}
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="h-2.5 bg-slate-100 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-slate-300 rounded-sm transition-all"
                      style={{ width: `${beforePct}%` }}
                    />
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-slate-900 rounded-sm transition-all"
                      style={{ width: `${Math.max(afterPct, row.after === 0 ? 0 : 2)}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Actionable Engineering Recommendations
          </h2>
          <span className="text-xs text-slate-500">
            Bench-validated v1.2.1 usb/ scripts left intact to preserve release SHA-256
          </span>
        </div>

        {items.map((item) => (
          <article key={item.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-xs text-slate-500 font-mono">{item.location}</p>
              </div>
              <div className="text-xs text-slate-600 flex items-center gap-2">
                <span className="capitalize">{item.scope}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    item.safetyImpact === 'None (safe)'
                      ? 'text-emerald-700 font-medium'
                      : 'text-amber-700 font-medium'
                  }
                >
                  {item.safetyImpact}
                </span>
                {item.forksSaved > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-slate-900 tabular-nums">
                      −{item.forksSaved} forks
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">{item.summary}</p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                    Current: {item.baselineCost}
                  </div>
                  <pre className="p-3 bg-slate-950 text-slate-200 text-xs font-mono overflow-x-auto leading-relaxed">
                    {item.beforeSnippet}
                  </pre>
                </div>
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-900">
                    Optimized: {item.optimizedCost}
                  </div>
                  <pre className="p-3 bg-slate-950 text-emerald-200 text-xs font-mono overflow-x-auto leading-relaxed">
                    {item.afterSnippet}
                  </pre>
                </div>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
