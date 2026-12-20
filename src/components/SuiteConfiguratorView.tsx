import { useEffect, useMemo, useState } from 'react';
import { Copy, Download, Pause, Play, RotateCcw, Check } from 'lucide-react';
import {
  BooleanFeatureKey,
  DEFAULT_SUITE_PROFILE,
  SUITE_FEATURES,
  SuiteCategory,
  SuiteProfile,
} from '../data/suiteFeatures';
import { TOUCHTUNE_CONSTANTS } from '../data/touchtuneData';

const STORAGE_KEY = 'touchtune_suite_profile_v1';

type SuiteTab = 'tweaks' | 'meters' | 'previews' | 'export';

function loadProfile(): SuiteProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SUITE_PROFILE;
    return { ...DEFAULT_SUITE_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SUITE_PROFILE;
  }
}

export function SuiteConfiguratorView() {
  const [tab, setTab] = useState<SuiteTab>('tweaks');
  const [profile, setProfile] = useState<SuiteProfile>(loadProfile);
  const [copied, setCopied] = useState(false);
  const [copiedConf, setCopiedConf] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [zipFeedback, setZipFeedback] = useState<string | null>(null);

  // Live Meters simulation state
  const [demoRunning, setDemoRunning] = useState(true);
  const [throttle, setThrottle] = useState(32);
  const [rpm, setRpm] = useState(2850);
  const [speedKmh, setSpeedKmh] = useState(64);
  const [coolantC, setCoolantC] = useState(89);
  const [oilC, setOilC] = useState(96);
  const [voltage, setVoltage] = useState(14.1);
  const [boostPsi, setBoostPsi] = useState(-4.2);

  // Ghost-touch interactive test state
  const [tapFeedback, setTapFeedback] = useState<string>('Tap inside the screen to test input');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota issues.
    }
  }, [profile]);

  useEffect(() => {
    if (tab !== 'meters' || !demoRunning) return;
    let tick = 0;
    const id = window.setInterval(() => {
      tick += 0.12;
      const wave = Math.sin(tick) * 0.5 + 0.5;
      const load = Math.min(100, Math.max(0, throttle * 0.7 + wave * 35));
      setRpm(Math.round(900 + load * 61));
      setSpeedKmh(Math.round(load * 1.45));
      setCoolantC(Number((87 + (load / 100) * 6).toFixed(1)));
      setOilC(Number((93 + (load / 100) * 14).toFixed(1)));
      setVoltage(Number((13.8 + (wave * 0.5)).toFixed(1)));
      setBoostPsi(Number((-10.5 + (load / 100) * 18.5).toFixed(1)));
    }, 180);
    return () => window.clearInterval(id);
  }, [tab, demoRunning, throttle]);

  const toggle = (key: BooleanFeatureKey) => {
    setProfile((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const resetDefaults = () => setProfile(DEFAULT_SUITE_PROFILE);

  const disabledServicesCount = useMemo(() => {
    const keys: BooleanFeatureKey[] = [
      'disableCd',
      'disableDvd',
      'disableTv',
      'disableSiriusXm',
      'disableStitcher',
      'disableAha',
      'disablePandora',
      'disableTraffic',
      'disableWeather',
    ];
    return keys.filter((k) => profile[k]).length;
  }, [profile]);

  const activeGuardedCount = useMemo(() => {
    return SUITE_FEATURES.filter(
      (f) => f.supportStatus === 'usb-guarded' && profile[f.id as BooleanFeatureKey],
    ).length;
  }, [profile]);

  const hasGhostConflict = profile.ghostTouchLock && profile.touchWhileMoving;

  const exportedConf = useMemo(() => {
    const lines = [
      `# TouchTune ${TOUCHTUNE_CONSTANTS.version} USB configuration`,
      '# Strictly parsed as KEY=0|1 by install-patches.sh (no shell execution).',
      ...SUITE_FEATURES.map((f) => `${f.confKey}=${profile[f.id as BooleanFeatureKey] ? 1 : 0}`),
    ];
    return lines.join('\n') + '\n';
  }, [profile]);

  const exportedJson = useMemo(() => {
    return JSON.stringify(
      {
        schema: 'touchtune-suite-profile-v2',
        touchtuneVersion: TOUCHTUNE_CONSTANTS.version,
        targetFirmware: ['74.00.324', '74.00.324A'],
        usbHashLocked: {
          touchWhileMoving: profile.touchWhileMoving,
          androidAutoTouch: profile.androidAutoTouch,
        },
        usbPatternGuarded: {
          fastBootOptimization: profile.fastBootOptimization,
          wirelessCarPlayEarly: profile.wirelessCarPlayEarly,
          reliabilityPatches: profile.reliabilityPatches,
          disableUiTransitions: profile.disableUiTransitions,
          disableVerboseLogs: profile.disableVerboseLogs,
          disabledServices: {
            cd: profile.disableCd,
            dvd: profile.disableDvd,
            tv: profile.disableTv,
            siriusXm: profile.disableSiriusXm,
            stitcher: profile.disableStitcher,
            aha: profile.disableAha,
            pandora: profile.disablePandora,
            traffic: profile.disableTraffic,
            weather: profile.disableWeather,
          },
          ui: {
            skipStartupDisclaimer: profile.skipStartupDisclaimer,
            skipStartupAnimation: profile.skipStartupAnimation,
            removeReverseCameraWarning: profile.removeReverseCameraWarning,
            disableMenuBeeps: profile.disableMenuBeeps,
            fastListLoopScrolling: profile.fastListLoopScrolling,
            ghostTouchLock: profile.ghostTouchLock,
          },
        },
        metersPreview: {
          theme: profile.meterTheme,
          units: profile.meterUnits,
          bootGreeting: profile.bootGreeting,
          note: 'Live OBD/CAN app requires an optional compiled ARMv7 binary in meters/meters-app + meters/SHA256 on USB.',
        },
      },
      null,
      2,
    );
  }, [profile]);

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(exportedJson);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable.
    }
  };

  const copyConf = async () => {
    try {
      await navigator.clipboard.writeText(exportedConf);
      setCopiedConf(true);
      window.setTimeout(() => setCopiedConf(false), 1800);
    } catch {
      // Clipboard unavailable.
    }
  };

  const downloadJson = () => {
    const blob = new Blob([exportedJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `touchtune-suite-profile-${TOUCHTUNE_CONSTANTS.version}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const downloadConfiguredZip = async () => {
    setZipFeedback(null);
    if (hasGhostConflict) {
      setZipFeedback('Disable either Touch while moving or Ghost-touch mode before packaging.');
      return;
    }
    setDownloadingZip(true);
    try {
      const response = await fetch('/api/release/download-custom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: profile }),
      });
      if (!response.ok) {
        const errData = (await response.json().catch(() => ({}))) as { error?: string };
        setZipFeedback(errData.error || 'Could not build configured ZIP.');
        return;
      }
      const sha = response.headers.get('X-TouchTune-SHA256');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `TouchTune-${TOUCHTUNE_CONSTANTS.version}-custom.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setZipFeedback(
        sha ? `Downloaded configured ZIP (SHA-256: ${sha.slice(0, 16)}...)` : 'Downloaded configured ZIP.',
      );
    } catch {
      setZipFeedback('Network error while building configured ZIP.');
    } finally {
      setDownloadingZip(false);
    }
  };

  const categoryTitles: Record<SuiteCategory, { title: string; note: string }> = {
    implemented: {
      title: 'Hash-Locked Core & Android Auto Pairing',
      note: 'Verified against exact firmware digests or companion SHA-256 + ELF checks.',
    },
    performance: {
      title: 'Performance & Boot Optimization (touchtune.conf)',
      note: 'Backed up first, atomically staged, and skipped cleanly if target lines differ on a CMU.',
    },
    services: {
      title: 'Unused Background Services (touchtune.conf)',
      note: 'Commented out with reversible markers in /jci/sm/sm.conf (and sm_WCP.conf if present) and restored verbatim on --restore.',
    },
    ui: {
      title: 'Everyday UI, Camera & Input Tweaks (touchtune.conf)',
      note: 'Pattern-guarded edits across systemApp.js, List2Ctrl.js, backupparking, beep handlers, and TouchCtrl.js.',
    },
  };

  const themeAccent =
    profile.meterTheme === 'soul-red'
      ? { stroke: '#EF4444', text: 'text-red-400', label: 'Soul Red' }
      : profile.meterTheme === 'amber'
        ? { stroke: '#F59E0B', text: 'text-amber-400', label: 'Amber Classic' }
        : { stroke: '#E2E8F0', text: 'text-slate-100', label: 'Obsidian' };

  const displaySpeed =
    profile.meterUnits === 'imperial' ? Math.round(speedKmh * 0.621371) : speedKmh;
  const speedUnit = profile.meterUnits === 'imperial' ? 'mph' : 'km/h';
  const displayCoolant =
    profile.meterUnits === 'imperial' ? Math.round(coolantC * 1.8 + 32) : coolantC;
  const displayOil = profile.meterUnits === 'imperial' ? Math.round(oilC * 1.8 + 32) : oilC;
  const tempUnit = profile.meterUnits === 'imperial' ? '°F' : '°C';

  // Tachometer arc calculation (max 7500 RPM)
  const rpmRatio = Math.min(1, Math.max(0, rpm / 7500));
  const arcRadius = 78;
  const arcCircumference = Math.PI * arcRadius;
  const dashOffset = arcCircumference * (1 - rpmRatio);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Feature Suite &amp; Customizer
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-3xl">
            Every toggle below writes a strict <span className="font-mono text-slate-900">KEY=0|1</span>{' '}
            entry into <span className="font-mono text-slate-900">touchtune.conf</span> executed by
            TouchTune <span className="font-mono text-slate-900">v1.2.1-a</span> with write-once
            backups, atomic staging, fail-soft pattern guards, and verbatim{' '}
            <span className="font-mono text-slate-900">--restore</span>.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {(
            [
              ['tweaks', 'Tweaks & Services'],
              ['meters', 'Meters App'],
              ['previews', 'UI & Camera'],
              ['export', 'Download ZIP'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {hasGhostConflict && (
        <div className="px-4 py-3 bg-amber-50 border border-amber-300 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
          <span>
            <strong>Conflict:</strong> Ghost-touch lock and Touch while moving are mutually
            exclusive. Disable one before downloading your configured USB ZIP.
          </span>
          <button
            type="button"
            onClick={() => setProfile((p) => ({ ...p, touchWhileMoving: false }))}
            className="px-2.5 py-1 bg-white border border-amber-300 rounded-md font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
          >
            Turn off Touch while moving
          </button>
        </div>
      )}

      {/* Honest scope summary bar */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs text-slate-500">Core Hash-Locked</div>
          <div className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums">
            {(profile.touchWhileMoving ? 1 : 0) + (profile.androidAutoTouch ? 1 : 0)} / 2 active
          </div>
          <div className="mt-1 text-xs text-emerald-700">Touch in motion + AA pairing</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">USB Pattern-Guarded</div>
          <div className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums">
            {activeGuardedCount} / 20 active
          </div>
          <div className="mt-1 text-xs text-emerald-700">Backup-first &amp; fail-soft</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Unused Services Off</div>
          <div className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums">
            {disabledServicesCount} / 9
          </div>
          <div className="mt-1 text-xs text-slate-500">CD, DVD, TV, radio, traffic, weather</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Meters Companion</div>
          <div className="mt-1.5 text-xl font-bold text-slate-900">{themeAccent.label}</div>
          <div className="mt-1 text-xs text-slate-500">BYO meters/meters-app</div>
        </div>
      </section>

      {tab === 'tweaks' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Changes save automatically in your browser and export straight into{' '}
              <span className="font-mono">touchtune.conf</span> inside the USB ZIP.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={resetDefaults}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset defaults
              </button>
              <button
                type="button"
                onClick={downloadConfiguredZip}
                disabled={downloadingZip || hasGhostConflict}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {downloadingZip ? 'Building ZIP…' : 'Download Configured ZIP'}
              </button>
            </div>
          </div>
          {zipFeedback && (
            <div className="text-xs font-mono text-slate-700 bg-slate-100 border border-slate-200 rounded-lg px-3.5 py-2">
              {zipFeedback}
            </div>
          )}

          {(['implemented', 'performance', 'services', 'ui'] as SuiteCategory[]).map((cat) => {
            const catItems = SUITE_FEATURES.filter((f) => f.category === cat);
            return (
              <section key={cat} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h2 className="text-base font-semibold text-slate-900">
                    {categoryTitles[cat].title}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">{categoryTitles[cat].note}</p>
                </div>
                <div className="divide-y divide-slate-200">
                  {catItems.map((feature) => {
                    const key = feature.id as BooleanFeatureKey;
                    const checked = profile[key];
                    return (
                      <label
                        key={feature.id}
                        className="px-6 py-4 flex items-start justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-medium text-slate-900">
                              {feature.title}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span
                              className={
                                feature.supportStatus === 'usb-ready'
                                  ? 'text-xs font-medium text-emerald-700'
                                  : 'text-xs font-medium text-sky-700'
                              }
                            >
                              {feature.supportStatus === 'usb-ready'
                                ? 'Hash-locked USB'
                                : 'Pattern-guarded USB'}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="text-[11px] font-mono text-slate-500">
                              {feature.confKey}={checked ? '1' : '0'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                            {feature.description}
                          </p>
                          <p className="text-[11px] font-mono text-slate-400">
                            {feature.targetHint}
                          </p>
                        </div>

                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggle(key)}
                          className="mt-1 h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 shrink-0 cursor-pointer"
                        />
                      </label>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {tab === 'meters' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8 bg-[#090A0C] border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 h-11 border-b border-white/10 flex items-center justify-between text-xs text-slate-300">
              <span className="font-medium tracking-wide">Meters · Live Preview (800×480)</span>
              <span className="font-mono text-slate-400 tabular-nums">
                {profile.bootGreeting || 'MAZDA CONNECT'}
              </span>
            </div>

            <div className="p-6 sm:p-8 bg-gradient-to-b from-[#13151A] to-[#060708] space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                {/* Tachometer Arc */}
                <div className="flex flex-col items-center justify-center">
                  <svg viewBox="0 0 200 118" className="w-full max-w-[260px]">
                    <path
                      d="M 22 100 A 78 78 0 0 1 178 100"
                      fill="none"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 22 100 A 78 78 0 0 1 178 100"
                      fill="none"
                      stroke={themeAccent.stroke}
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={arcCircumference}
                      strokeDashoffset={dashOffset}
                      style={{ transition: 'stroke-dashoffset 160ms ease-out' }}
                    />
                    <text
                      x="100"
                      y="84"
                      textAnchor="middle"
                      className="fill-white font-mono text-2xl font-bold"
                    >
                      {rpm.toLocaleString()}
                    </text>
                    <text
                      x="100"
                      y="104"
                      textAnchor="middle"
                      className="fill-slate-400 font-sans text-[11px] tracking-widest"
                    >
                      RPM
                    </text>
                  </svg>
                </div>

                {/* Big Speed Readout */}
                <div className="text-center md:text-left space-y-1">
                  <div className="text-xs text-slate-400 tracking-wide">Vehicle Speed</div>
                  <div className={`text-6xl font-mono font-bold tabular-nums ${themeAccent.text}`}>
                    {displaySpeed}
                  </div>
                  <div className="text-sm font-mono text-slate-400">{speedUnit}</div>
                </div>
              </div>

              {/* Secondary OBD Telemetry Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-white/10 pt-5 gap-4">
                <div>
                  <div className="text-[11px] text-slate-400">Coolant</div>
                  <div className="mt-1 text-xl font-mono font-semibold text-white tabular-nums">
                    {displayCoolant}
                    {tempUnit}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Oil Temp</div>
                  <div className="mt-1 text-xl font-mono font-semibold text-white tabular-nums">
                    {displayOil}
                    {tempUnit}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Intake / Boost</div>
                  <div className="mt-1 text-xl font-mono font-semibold text-white tabular-nums">
                    {boostPsi > 0 ? `+${boostPsi}` : boostPsi} psi
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Battery</div>
                  <div className="mt-1 text-xl font-mono font-semibold text-white tabular-nums">
                    {voltage} V
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Gauge Controls</h2>
              <button
                type="button"
                onClick={() => setDemoRunning((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer"
              >
                {demoRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {demoRunning ? 'Pause' : 'Play'}
              </button>
            </div>

            <label className="block space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="font-medium text-slate-700">Simulated Throttle</span>
                <span className="font-mono text-slate-500 tabular-nums">{throttle}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={throttle}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setThrottle(v);
                  if (!demoRunning) {
                    setRpm(Math.round(900 + v * 61));
                    setSpeedKmh(Math.round(v * 1.45));
                  }
                }}
                className="w-full accent-slate-900 cursor-pointer"
              />
            </label>

            <div className="space-y-1.5 text-xs">
              <span className="font-medium text-slate-700">Theme</span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    ['obsidian', 'Obsidian'],
                    ['soul-red', 'Soul Red'],
                    ['amber', 'Amber'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setProfile((p) => ({ ...p, meterTheme: id }))}
                    className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      profile.meterTheme === id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <span className="font-medium text-slate-700">Units</span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                {(['metric', 'imperial'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => setProfile((p) => ({ ...p, meterUnits: unit }))}
                    className={`py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                      profile.meterUnits === unit
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {unit === 'metric' ? 'km/h · °C' : 'mph · °F'}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed pt-1 border-t border-slate-200">
              TouchTune <span className="font-mono">v1.2.1-a</span> includes a verified companion
              slot (<span className="font-mono">meters/meters-app</span> +{' '}
              <span className="font-mono">meters/SHA256</span> on the USB) that installs to{' '}
              <span className="font-mono">/data_persist/touchtune-meters/</span> and removes cleanly
              on <span className="font-mono">--restore</span>. The compiled ARMv7 OBD/CAN binary
              itself must be supplied externally.
            </p>
          </div>
        </div>
      )}

      {tab === 'previews' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Startup / Disclaimer Preview */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-slate-900">Startup Screen</span>
              <button
                type="button"
                onClick={() => toggle('skipStartupDisclaimer')}
                className="text-xs font-medium text-slate-700 underline underline-offset-4 cursor-pointer"
              >
                {profile.skipStartupDisclaimer ? 'Disclaimer skipped' : 'Disclaimer shown'}
              </button>
            </div>
            <div className="bg-[#0B0C0E] p-8 min-h-[220px] flex flex-col items-center justify-center text-center">
              {profile.skipStartupDisclaimer ? (
                <div className="space-y-2">
                  <div className="text-white text-xl font-semibold tracking-[0.18em]">
                    {profile.bootGreeting || 'MAZDA CONNECT'}
                  </div>
                  <div className="text-xs text-emerald-400">
                    {profile.skipStartupAnimation
                      ? 'Boot animation skipped · straight to Home'
                      : 'Ready immediately without safety prompt'}
                  </div>
                </div>
              ) : (
                <div className="border border-white/40 bg-black p-6 max-w-sm space-y-3">
                  <div className="text-xs text-amber-300 font-semibold tracking-widest">
                    WARNING
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    Always drive safely and obey traffic laws. Watching this screen while driving
                    can cause a serious accident.
                  </p>
                  <div className="pt-2 border-t border-white/20 text-xs text-white tracking-widest">
                    I AGREE
                  </div>
                </div>
              )}
            </div>
            <div className="p-4 border-t border-slate-200 flex items-center gap-3 text-xs">
              <label className="flex-1 flex items-center gap-2">
                <span className="text-slate-600 shrink-0">Boot label:</span>
                <input
                  type="text"
                  value={profile.bootGreeting}
                  onChange={(e) => setProfile((p) => ({ ...p, bootGreeting: e.target.value }))}
                  maxLength={24}
                  className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-md text-slate-900 font-mono"
                />
              </label>
            </div>
          </div>

          {/* Reverse Camera Warning Overlay Preview */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-slate-900">Reverse Camera Overlay</span>
              <button
                type="button"
                onClick={() => toggle('removeReverseCameraWarning')}
                className="text-xs font-medium text-slate-700 underline underline-offset-4 cursor-pointer"
              >
                {profile.removeReverseCameraWarning ? 'Warning removed' : 'Warning visible'}
              </button>
            </div>
            <div className="relative bg-gradient-to-b from-slate-700 via-slate-800 to-slate-950 min-h-[220px] flex flex-col justify-between p-4 overflow-hidden">
              {!profile.removeReverseCameraWarning ? (
                <div className="bg-black/70 text-white text-xs text-center py-2 px-3 rounded-sm">
                  Please Check Surroundings For Safety
                </div>
              ) : (
                <div className="text-right text-[11px] text-emerald-300 font-mono">
                  Unobstructed feed
                </div>
              )}

              {/* Subtle parking guide lines */}
              <svg viewBox="0 0 400 140" className="w-full h-32 opacity-80">
                <line x1="90" y1="135" x2="155" y2="25" stroke="#FACC15" strokeWidth="3" />
                <line x1="310" y1="135" x2="245" y2="25" stroke="#FACC15" strokeWidth="3" />
                <line x1="115" y1="95" x2="285" y2="95" stroke="#EF4444" strokeWidth="2" strokeDasharray="8 6" />
                <line x1="138" y1="55" x2="262" y2="55" stroke="#22C55E" strokeWidth="2" strokeDasharray="8 6" />
              </svg>
            </div>
            <div className="px-4 py-3 border-t border-slate-200 text-xs text-slate-600">
              Parking guidelines remain visible regardless of the text overlay setting.
            </div>
          </div>

          {/* Ghost Touch Test Pad */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-xl">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Touch Digitizer Gate (Ghost-Touch Mode)
                </h3>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span
                  className={
                    profile.ghostTouchLock ? 'text-xs font-medium text-amber-700' : 'text-xs font-medium text-emerald-700'
                  }
                >
                  {profile.ghostTouchLock ? 'Touch blocked · knob active' : 'Touch enabled'}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Useful on failing digitizers that register phantom taps. Toggle to test how touch
                events are ignored while physical Commander knob control stays active.
              </p>
              <button
                type="button"
                onClick={() => toggle('ghostTouchLock')}
                className="mt-2 px-3 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                {profile.ghostTouchLock ? 'Re-enable touchscreen' : 'Enable ghost-touch lock'}
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                setTapFeedback(
                  profile.ghostTouchLock
                    ? 'Touch ignored (ghost-touch lock active)'
                    : `Touch accepted at ${new Date().toLocaleTimeString()}`,
                )
              }
              className="w-full sm:w-72 h-28 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 hover:bg-slate-900 transition-colors px-4 cursor-pointer"
            >
              {tapFeedback}
            </button>
          </div>
        </div>
      )}

      {tab === 'export' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Ready-to-Flash USB Package (touchtune.conf)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Downloads TouchTune <span className="font-mono">1.2.1-a</span> with the{' '}
                  <span className="font-mono">touchtune.conf</span> file below placed at the USB
                  root. Strictly parsed without shell execution.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={copyConf}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                >
                  {copiedConf ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedConf ? 'Copied' : 'Copy touchtune.conf'}
                </button>
                <button
                  type="button"
                  onClick={downloadConfiguredZip}
                  disabled={downloadingZip || hasGhostConflict}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloadingZip ? 'Building ZIP…' : 'Download Configured ZIP'}
                </button>
              </div>
            </div>

            {zipFeedback && (
              <div className="text-xs font-mono text-slate-700 bg-slate-100 border border-slate-200 rounded-lg px-3.5 py-2">
                {zipFeedback}
              </div>
            )}

            <pre className="p-4 bg-slate-950 text-slate-100 rounded-lg font-mono text-xs overflow-auto max-h-[300px] leading-relaxed">
              {exportedConf}
            </pre>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Exported Feature Profile JSON
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Backup copy of your toggles and Meters preview preferences.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={copyJson}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy JSON'}
                </button>
                <button
                  type="button"
                  onClick={downloadJson}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download JSON
                </button>
              </div>
            </div>

            <pre className="p-4 bg-slate-950 text-slate-100 rounded-lg font-mono text-xs overflow-auto max-h-[320px] leading-relaxed">
              {exportedJson}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
