import { ArrowRight, Download, ShieldCheck } from 'lucide-react';
import { INSTALL_STEPS, TOUCHTUNE_CONSTANTS } from '../data/touchtuneData';
import { NavView, PayloadResponse } from '../types';

interface OverviewViewProps {
  payload: PayloadResponse | null;
  onNavigate: (view: NavView) => void;
  onDownloadZip: () => void;
  downloading: boolean;
}

export function OverviewView({
  payload,
  onNavigate,
  onDownloadZip,
  downloading,
}: OverviewViewProps) {
  const verifiedRuntimeCount = payload
    ? payload.entries.filter((e) => e.status === 'verified').length
    : 8;

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-7">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Miatafy · Release {TOUCHTUNE_CONSTANTS.version} · GPL-3.0-or-later
            </p>
            <h1 className="mt-3 text-3xl lg:text-[2.25rem] font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
              Keep the Mazda Connect touchscreen active while driving
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-slate-600 max-w-2xl">
              TouchTune is an open-source USB installer for Gen 6 Mazda Connect{' '}
              <span className="font-mono text-slate-900">74.00.324</span> and{' '}
              <span className="font-mono text-slate-900">74.00.324A</span>. It modifies only{' '}
              <span className="font-mono text-slate-900">Common.js</span> and the two factory
              speed-restriction NVRAM settings, saves a verified private backup, and rolls back
              failed transactions before requesting a managed restart.
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onDownloadZip}
              disabled={downloading}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {downloading ? 'Packaging ZIP...' : `Download TouchTune-${TOUCHTUNE_CONSTANTS.version}.zip`}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('simulator')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open CMU Simulator
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('performance')}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              CMU Speed & Memory Analysis
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="relative flex-1 min-h-[240px] flex items-center justify-center bg-black">
            <img
              src="/touchtune-install-prompt.png"
              alt="TouchTune install confirmation dialog rendered at 800 by 480 on Mazda Connect"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-between gap-4 text-xs text-slate-300">
            <span>Captured 800×480 Mazda Connect prompt</span>
            <span className="font-mono text-slate-400">jci-dialog</span>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs text-slate-500">Supported Firmware</div>
          <div className="mt-1.5 text-lg font-semibold text-slate-900 font-mono tabular-nums">
            74.00.324 / A
          </div>
          <div className="mt-1 text-xs text-slate-500">Gen 6 CMU (NA & EU verified)</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Runtime Payload</div>
          <div className="mt-1.5 text-lg font-semibold text-slate-900 tabular-nums">
            {verifiedRuntimeCount} / 8 verified
          </div>
          <div className="mt-1 text-xs text-slate-500">SHA-256 checked on USB</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Common.js Delta</div>
          <div className="mt-1.5 text-lg font-semibold text-slate-900 font-mono tabular-nums">
            +27 bytes
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">98,348 → 98,375 bytes</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Background Overhead</div>
          <div className="mt-1.5 text-lg font-semibold text-slate-900 tabular-nums">
            0 daemons
          </div>
          <div className="mt-1 text-xs text-slate-500">Single commented line</div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">USB Installation Steps</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Keep the same stick afterward to repair or remove TouchTune.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('payload')}
            className="text-xs font-medium text-slate-700 hover:text-slate-900 underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Verify your USB folder
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:gap-px bg-slate-200">
          {INSTALL_STEPS.map((step) => (
            <div key={step.number} className="bg-white p-6">
              <div className="text-xs font-mono text-slate-400 tabular-nums">{step.number}.</div>
              <h3 className="mt-2 text-sm font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{step.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900">What changed in 1.2.1</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Version 1.2.0 refused stock cars because it asserted the test bench&apos;s root-owned{' '}
            <span className="font-mono text-slate-900">775/0/0</span> attributes instead of Mazda&apos;s{' '}
            <span className="font-mono text-slate-900">1000:1000</span> GUI tree. TouchTune 1.2.1 records
            and preserves whatever mode and ownership the car already has, handles absent speed-restriction
            NVRAM keys as factory values, and always commits NVRAM setters on repair.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex items-start gap-3.5">
          <ShieldCheck className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">Safety & Warranty</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              TouchTune disables a factory speed lockout and is provided as is with no warranty
              under GPL-3.0-or-later. Failed checks stop installation without requesting a reboot.
              Preserve <span className="font-mono text-slate-900">touchtune.log</span> on the USB
              if installation stops.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
