import { useMemo, useState } from 'react';
import { RotateCcw, Home, Bluetooth, ChevronLeft } from 'lucide-react';
import {
  FaultOption,
  NvramOption,
  OemAaUsbOption,
  SIM_PRESETS,
  SimConfig,
  SimResult,
  initialSnapshot,
  simulateTouchTune,
} from '../lib/cmuSimulator';

export function SimulatorView() {
  const [config, setConfig] = useState<SimConfig>(SIM_PRESETS[0].config);
  const [optimizedMode, setOptimizedMode] = useState(false);
  const [result, setResult] = useState<SimResult | null>(null);

  const activeSnapshot = useMemo(
    () => (result ? result.snapshot : initialSnapshot(config)),
    [result, config],
  );

  const isInstalled = activeSnapshot.commonState === 'patched';

  const runAction = (action: 'install' | 'uninstall' | 'cancel') => {
    const out = simulateTouchTune(config, action, optimizedMode);
    setResult(out);
  };

  const reset = (nextConfig?: SimConfig) => {
    if (nextConfig) setConfig(nextConfig);
    setResult(null);
  };

  const outcomeLabel = (outcome: SimResult['outcome']) => {
    switch (outcome) {
      case 'success':
        return { text: 'Verified · SafeReboot accepted', cls: 'text-emerald-700' };
      case 'rolled_back':
        return { text: 'Transaction failed · Rollback verified', cls: 'text-amber-700' };
      case 'refused':
        return { text: 'Preflight refused · Nothing changed', cls: 'text-red-700' };
      case 'failed_incomplete':
        return { text: 'Cleanup failed · Restart blocked', cls: 'text-red-700' };
      case 'cancelled':
        return { text: 'Cancelled by user', cls: 'text-slate-600' };
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Mazda Connect CMU Simulator
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Replicates <span className="font-mono text-slate-900">install-patches.sh</span>,{' '}
            <span className="font-mono text-slate-900">touch-while-driving.sh</span>, and fault
            rollback rules directly in the browser.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setOptimizedMode(false);
              if (result) setResult(simulateTouchTune(config, result.action, false));
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !optimizedMode ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Current v1.2.1-a
          </button>
          <button
            type="button"
            onClick={() => {
              setOptimizedMode(true);
              if (result) setResult(simulateTouchTune(config, result.action, true));
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              optimizedMode ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            With hash caching
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-500 mr-1">Scenarios:</span>
        {SIM_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => reset(preset.config)}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:border-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 space-y-5">
          {/* Authentic 800x480 Mazda Connect dark UI screen */}
          <div className="bg-[#0B0C0E] border border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="flex items-center justify-between px-4 h-11 border-b border-white/15 bg-black text-white">
              <div className="flex items-center gap-3 text-sm font-medium">
                <Home className="w-4 h-4 text-white" />
                <span className="text-white/30">|</span>
                <span className="tracking-wide">Applications</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm font-mono tabular-nums">
                <Bluetooth className="w-3.5 h-3.5 text-white/75" />
                <span>10:28</span>
              </div>
            </div>

            <div className="relative px-6 py-10 sm:px-10 sm:py-12 bg-gradient-to-b from-[#17181B] via-[#0B0C0E] to-[#050506] flex items-center justify-center min-h-[340px]">
              <ChevronLeft className="hidden sm:block absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 text-white/50" />

              <div className="w-full max-w-[540px] bg-black border border-white/50">
                <div className="py-3 text-center border-b border-white/40 text-white text-lg font-medium tracking-[0.14em]">
                  {result ? result.dialogTitle.toUpperCase() : 'TOUCHTUNE'}
                </div>

                <div className="px-6 py-12 text-center min-h-[168px] flex flex-col items-center justify-center">
                  {result ? (
                    <p className="text-white text-sm sm:text-base whitespace-pre-line leading-relaxed">
                      {result.dialogMessage}
                    </p>
                  ) : (
                    <p className="text-white text-base sm:text-lg leading-relaxed">
                      {isInstalled
                        ? 'TouchTune is installed.\nChoose an action.'
                        : 'Install TouchTune?'}
                    </p>
                  )}
                </div>

                {result ? (
                  <div className="border-t border-white/40 flex">
                    <button
                      type="button"
                      onClick={() => setResult(null)}
                      className="flex-1 py-3.5 text-sm tracking-[0.12em] text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      RETURN TO DIALOG
                    </button>
                  </div>
                ) : isInstalled ? (
                  <div className="border-t border-white/40 grid grid-cols-3 divide-x divide-white/40">
                    <button
                      type="button"
                      onClick={() => runAction('install')}
                      className="py-3.5 text-xs sm:text-sm tracking-[0.1em] text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      REPAIR
                    </button>
                    <button
                      type="button"
                      onClick={() => runAction('uninstall')}
                      className="py-3.5 text-xs sm:text-sm tracking-[0.1em] text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      REMOVE
                    </button>
                    <button
                      type="button"
                      onClick={() => runAction('cancel')}
                      className="py-3.5 text-xs sm:text-sm tracking-[0.1em] text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      CANCEL
                    </button>
                  </div>
                ) : (
                  <div className="border-t border-white/40 grid grid-cols-2 divide-x divide-white/40">
                    <button
                      type="button"
                      onClick={() => runAction('install')}
                      className="py-3.5 text-sm tracking-[0.12em] text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      INSTALL
                    </button>
                    <button
                      type="button"
                      onClick={() => runAction('cancel')}
                      className="py-3.5 text-sm tracking-[0.12em] text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      CANCEL
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="px-4 py-2.5 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
              <span className={result ? outcomeLabel(result.outcome).cls.replace('700', '400') : 'text-slate-400'}>
                {result ? outcomeLabel(result.outcome).text : 'Ready — select an action on the dialog'}
              </span>
              <span className="font-mono tabular-nums text-slate-400">
                {activeSnapshot.cssTransitionsDisabled
                  ? `CSS 0ms · logs error-only · ${activeSnapshot.servicesDisabled.length} services off`
                  : result
                    ? `exit=${result.exitCode} · openssl=${result.opensslSpawns} calls`
                    : '800×480 simulated CMU'}
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">touchtune.log transcript</h2>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {result ? `${result.logs.length} lines` : '0 lines'}
              </span>
            </div>
            <div className="p-4 bg-slate-950 text-slate-200 font-mono text-xs leading-relaxed max-h-[260px] overflow-auto">
              {result ? (
                result.logs.map((line, i) => (
                  <div
                    key={i}
                    className={
                      line.includes('ERROR:')
                        ? 'text-red-400'
                        : line.includes('verified') || line.includes('accepted')
                          ? 'text-emerald-400'
                          : line.includes('rolling back')
                            ? 'text-amber-300'
                            : 'text-slate-200'
                    }
                  >
                    {line}
                  </div>
                ))
              ) : (
                <div className="text-slate-400">
                  Choose INSTALL, REPAIR, REMOVE, or CANCEL on the Mazda Connect dialog above to
                  trace every check, NVRAM commit, backup step, and cleanup call.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="xl:col-span-5 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Simulated CMU State</h2>
              <button
                type="button"
                onClick={() => reset()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-600 font-medium">Firmware</span>
                <select
                  value={config.firmware}
                  onChange={(e) => reset({ ...config, firmware: e.target.value as SimConfig['firmware'] })}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-md bg-white text-slate-900 font-mono"
                >
                  <option value="74.00.324A">74.00.324A (supported)</option>
                  <option value="74.00.324">74.00.324 (supported)</option>
                  <option value="74.00.331">74.00.331 (unsupported)</option>
                  <option value="missing">Missing version.ini</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-slate-600 font-medium">Common.js State</span>
                <select
                  value={config.commonState}
                  onChange={(e) =>
                    reset({ ...config, commonState: e.target.value as SimConfig['commonState'] })
                  }
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-md bg-white text-slate-900"
                >
                  <option value="stock">Stock (98,348 bytes)</option>
                  <option value="patched">TouchTune 1.2 (98,375 bytes)</option>
                  <option value="legacy-1.1">Legacy 1.1 (no backup)</option>
                  <option value="corrupt">Unknown / modified file</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-slate-600 font-medium">Mode / UID / GID</span>
                <select
                  value={`${config.fileMode}:${config.fileUid}:${config.fileGid}`}
                  onChange={(e) => {
                    const [m, u, g] = e.target.value.split(':');
                    reset({
                      ...config,
                      fileMode: m as SimConfig['fileMode'],
                      fileUid: Number(u),
                      fileGid: Number(g),
                    });
                  }}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-md bg-white text-slate-900 font-mono"
                >
                  <option value="775:1000:1000">775 / 1000 / 1000 (Mazda stock)</option>
                  <option value="775:0:0">775 / 0 / 0 (root bench)</option>
                  <option value="664:1000:1000">664 / 1000 / 1000 (unusual)</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-slate-600 font-medium">Private Backup</span>
                <select
                  value={config.hasBackup ? 'yes' : 'no'}
                  onChange={(e) => reset({ ...config, hasBackup: e.target.value === 'yes' })}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-md bg-white text-slate-900"
                >
                  <option value="no">Not created yet</option>
                  <option value="yes">Existing backup-v3</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-slate-600 font-medium">bus_bcm_speed_restriction</span>
                <select
                  value={config.busNvram}
                  onChange={(e) => reset({ ...config, busNvram: e.target.value as NvramOption })}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-md bg-white text-slate-900 font-mono"
                >
                  <option value="enable">enable</option>
                  <option value="disable">disable</option>
                  <option value="absent">absent (factory default)</option>
                  <option value="garbage">maybe (malformed)</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-slate-600 font-medium">lvds_speed_restriction</span>
                <select
                  value={config.lvdsNvram}
                  onChange={(e) => reset({ ...config, lvdsNvram: e.target.value as NvramOption })}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-md bg-white text-slate-900 font-mono"
                >
                  <option value="enable">enable</option>
                  <option value="disable">disable</option>
                  <option value="absent">absent (factory default)</option>
                  <option value="garbage">maybe (malformed)</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="text-slate-600 font-medium">oem-aa-mod USB Companion</span>
              <select
                value={config.oemAaUsb}
                onChange={(e) =>
                  reset({ ...config, oemAaUsb: e.target.value as OemAaUsbOption })
                }
                className="w-full px-2.5 py-2 border border-slate-300 rounded-md bg-white text-slate-900 font-mono"
              >
                <option value="none">Not on USB (TouchTune only)</option>
                <option value="verified">Present &amp; ELF/SHA-256 verified</option>
                <option value="bad-sha">SHA-256 mismatch</option>
                <option value="non-elf">Invalid non-ELF file</option>
                <option value="missing-service">sm.conf missing jciAAPA</option>
              </select>
            </label>

            <label className="block space-y-1 text-xs">
              <span className="text-slate-600 font-medium">touchtune.conf Suite Profile</span>
              <select
                value={config.suiteConf}
                onChange={(e) =>
                  reset({ ...config, suiteConf: e.target.value as SimConfig['suiteConf'] })
                }
                className="w-full px-2.5 py-2 border border-slate-300 rounded-md bg-white text-slate-900 font-mono"
              >
                <option value="none">Absent (core TouchTune only)</option>
                <option value="recommended">Recommended (9 services, CSS 0ms, quiet logs, cam)</option>
                <option value="ghost-conflict">Conflict (GHOST_TOUCH_LOCK + TOUCH_WHILE_MOVING)</option>
              </select>
            </label>

            <label className="block space-y-1 text-xs">
              <span className="text-slate-600 font-medium">sm_WCP.conf (Wireless CarPlay)</span>
              <select
                value={config.smWcpPresent ? 'yes' : 'no'}
                onChange={(e) => reset({ ...config, smWcpPresent: e.target.value === 'yes' })}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-md bg-white text-slate-900 font-mono"
              >
                <option value="no">Absent (wired / sm.conf only)</option>
                <option value="yes">Present (prune sm_WCP.conf too)</option>
              </select>
            </label>

            <label className="block space-y-1 text-xs">
              <span className="text-slate-600 font-medium">Fault Injection</span>
              <select
                value={config.fault}
                onChange={(e) => reset({ ...config, fault: e.target.value as FaultOption })}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-md bg-white text-slate-900 font-mono"
              >
                <option value="none">none (healthy CMU & USB)</option>
                <option value="corrupt-payload">corrupt-payload</option>
                <option value="corrupt-backup">corrupt-backup</option>
                <option value="backup-write-failure">backup-write-failure</option>
                <option value="common-write-failure">common-write-failure</option>
                <option value="truncate-common-candidate">truncate-common-candidate</option>
                <option value="common-fsync-failure">common-fsync-failure</option>
                <option value="nvram-setter-failure">nvram-setter-failure</option>
                <option value="nvram-readback-mismatch">nvram-readback-mismatch</option>
                <option value="interrupt-before-common-rename">interrupt-before-common-rename</option>
                <option value="interrupt-after-common-rename">interrupt-after-common-rename</option>
                <option value="corrupt-common-after-rename">corrupt-common-after-rename</option>
                <option value="signal-TERM">signal-TERM</option>
                <option value="cleanup-mount-failure">cleanup-mount-failure</option>
                <option value="cleanup-watchdog-failure">cleanup-watchdog-failure</option>
              </select>
            </label>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">CMU Verification Matrix</h2>
            </div>
            <table className="w-full text-xs">
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="px-5 py-2.5 text-slate-500">Common.js</td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-900 tabular-nums">
                    {activeSnapshot.commonState} ({activeSnapshot.commonBytes.toLocaleString()} B)
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-2.5 text-slate-500">Attributes</td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-900 tabular-nums">
                    {activeSnapshot.fileMode} / {activeSnapshot.fileUid} / {activeSnapshot.fileGid}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-2.5 text-slate-500">BCM NVRAM</td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-900">
                    {activeSnapshot.busLive}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-2.5 text-slate-500">LVDS NVRAM</td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-900">
                    {activeSnapshot.lvdsLive}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-2.5 text-slate-500">Backup-v3</td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-900">
                    {activeSnapshot.backupState}
                    {activeSnapshot.backupBaseline ? ` (${activeSnapshot.backupBaseline})` : ''}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-2.5 text-slate-500">Root Mount</td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-900">
                    {activeSnapshot.rootMount === 'ro' ? 'read-only (ro)' : 'read-write (rw)'}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-2.5 text-slate-500">Watchdog Disabled</td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-900 tabular-nums">
                    {activeSnapshot.watchdogDisabled}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-2.5 text-slate-500">SafeReboot</td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-900">
                    {activeSnapshot.rebootRequested ? 'requested (100)' : 'not requested'}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-2.5 text-slate-500">oem-aa-mod shim</td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-900">
                    {activeSnapshot.oemAaShimInstalled ? 'installed' : 'absent'}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-2.5 text-slate-500">sm.conf LD_PRELOAD</td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-900">
                    {activeSnapshot.smConfHasPreload ? 'jciAAPA enabled' : 'stock'}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-2.5 text-slate-500">sm_WCP.conf</td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-900">
                    {!activeSnapshot.smWcpPresent
                      ? 'absent'
                      : activeSnapshot.smWcpPatched
                        ? 'pruned (9 services)'
                        : 'stock (present)'}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-2.5 text-slate-500">Unused services off</td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-900 tabular-nums">
                    {activeSnapshot.servicesDisabled.length > 0
                      ? `${activeSnapshot.servicesDisabled.length} / 9 (incl. Traffic, Weather)`
                      : '0 / 9'}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-2.5 text-slate-500">CSS menu transitions</td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-900">
                    {activeSnapshot.cssTransitionsDisabled ? '0ms (instant)' : 'stock'}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-2.5 text-slate-500">Runtime logging</td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-900">
                    {activeSnapshot.verboseLogsDisabled ? 'error-only (quiet)' : 'stock (verbose)'}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-2.5 text-slate-500">Backup cam alert</td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-900">
                    {activeSnapshot.cameraAlertRemoved ? 'removed (1×1 PNG + JS)' : 'stock'}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-2.5 text-slate-500">Startup disclaimer</td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-900 tabular-nums">
                    {activeSnapshot.disclaimerMs} ms
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-2.5 text-slate-500">Suite tweaks applied</td>
                  <td className="px-5 py-2.5 text-right font-mono text-slate-900 tabular-nums">
                    {activeSnapshot.suiteAppliedCount > 0
                      ? `${activeSnapshot.suiteAppliedCount} modules`
                      : 'none'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
