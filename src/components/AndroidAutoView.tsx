import { useState } from 'react';
import { ExternalLink } from 'lucide-react';

type ProjectionMode = 'wired-aa' | 'wireless-aa-native' | 'aa-over-carplay' | 'carplay';
type VehicleSpeed = 'parked' | 'moving';
type InstalledStack = 'stock' | 'touchtune' | 'touchtune-plus-oemaamod';

interface MatrixResult {
  touchWorks: boolean;
  label: string;
  reason: string;
  nextStep: string;
}

function evaluateTouchBehavior(
  projection: ProjectionMode,
  speed: VehicleSpeed,
  stack: InstalledStack,
): MatrixResult {
  const isNativeAa = projection === 'wired-aa' || projection === 'wireless-aa-native';

  if (isNativeAa) {
    if (stack === 'stock') {
      return {
        touchWorks: false,
        label: 'Commander knob only',
        reason:
          'Mazda Connect blocks touchscreen events inside native Android Auto (blmjciaapa.so / aap_service) even when parked, and locks out all touch input above ~15 km/h.',
        nextStep:
          'Run TouchTune 1.2.1-a with oem-aa-mod/libpatch-blmjciaapa.so + oem-aa-mod/SHA256 on the same USB.',
      };
    }
    if (stack === 'touchtune') {
      return {
        touchWorks: false,
        label: 'Native UI unlocked · Android Auto still knob only',
        reason:
          speed === 'parked'
            ? 'Without oem-aa-mod/ on the USB, TouchTune patches Common.js and the two NVRAM keys only. Native Android Auto drops touch input inside its separate projection service.'
            : 'TouchTune removes the speed lockout for Mazda Connect menus and LVDS, so moving no longer blocks hardware touch—but native Android Auto still omits touch support without the oem-aa-mod shim.',
        nextStep:
          'Place libpatch-blmjciaapa.so and SHA256 from VitaliyKurokhtin/oem-aa-mod into oem-aa-mod/ on your TouchTune 1.2.1-a USB.',
      };
    }
    return {
      touchWorks: true,
      label: 'Touchscreen enabled',
      reason:
        speed === 'parked'
          ? 'TouchTune 1.2.1-a installs libpatch-blmjciaapa.so and injects LD_PRELOAD into <service name="jciAAPA"> in /jci/sm/sm.conf.'
          : 'TouchTune clears the BCM and LVDS speed restrictions while oem-aa-mod passes touch events through to Android Auto while moving.',
      nextStep:
        'Test paired install/remove on the CMU bench before driving; TouchTune REMOVE restores both sm.conf and Common.js.',
    };
  }

  if (speed === 'parked') {
    return {
      touchWorks: true,
      label: 'Touchscreen enabled',
      reason:
        projection === 'aa-over-carplay'
          ? 'The dongle translates Android Auto into the Apple CarPlay protocol, which Mazda Connect natively accepts touch input for when stationary.'
          : 'Apple CarPlay natively accepts touchscreen input on Mazda Connect when parked.',
      nextStep:
        stack === 'stock'
          ? 'Install TouchTune 1.2.1-a if you also want touchscreen control while driving.'
          : 'No extra Android Auto shim is required.',
    };
  }

  if (stack === 'stock') {
    return {
      touchWorks: false,
      label: 'Locked out while driving',
      reason:
        'Stock Mazda Connect enables the factory BCM and LVDS speed restrictions while in motion, disabling the touchscreen.',
      nextStep: 'Install TouchTune 1.2.1-a to keep the touchscreen enabled above the speed threshold.',
    };
  }

  return {
    touchWorks: true,
    label: 'Touchscreen enabled',
    reason:
      projection === 'aa-over-carplay'
        ? 'TouchTune disables the speed lockout while the dongle routes Android Auto over the touch-capable CarPlay protocol.'
        : 'TouchTune disables the BCM and LVDS speed restrictions so Apple CarPlay stays touch-enabled while driving.',
    nextStep: 'No extra Android Auto shim is needed for this setup.',
  };
}

export function AndroidAutoView() {
  const [projection, setProjection] = useState<ProjectionMode>('wired-aa');
  const [speed, setSpeed] = useState<VehicleSpeed>('moving');
  const [stack, setStack] = useState<InstalledStack>('touchtune-plus-oemaamod');

  const outcome = evaluateTouchBehavior(projection, speed, stack);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Android Auto Pairing (<span className="font-mono">oem-aa-mod</span> · v1.2.1-a)
        </h1>
        <p className="mt-1 text-sm text-slate-600 max-w-3xl">
          TouchTune <span className="font-mono text-slate-900">1.2.1-a</span> now includes built-in,
          rollback-safe pairing for{' '}
          <a
            href="https://github.com/VitaliyKurokhtin/oem-aa-mod"
            target="_blank"
            rel="noreferrer"
            className="text-slate-900 underline underline-offset-4"
          >
            VitaliyKurokhtin/oem-aa-mod
          </a>{' '}
          (AGPL-3.0). Place the verified upstream ARMv7 binary on your TouchTune USB and the
          installer handles backup, <span className="font-mono text-slate-900">LD_PRELOAD</span>{' '}
          injection into <span className="font-mono text-slate-900">/jci/sm/sm.conf</span>, and
          clean removal.
        </p>
      </div>

      {/* USB Setup */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">
            USB Companion Folder Layout (Bring Your Own Binary)
          </h2>
          <span className="text-xs font-medium text-emerald-700">
            Supported in TouchTune 1.2.1-a
          </span>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
          No third-party AGPL-3.0 binary is bundled in the TouchTune ZIP. Download the official
          ARMv7 <span className="font-mono text-slate-900">libpatch-blmjciaapa.so</span> release
          from <span className="font-mono text-slate-900">oem-aa-mod</span> and place these two
          files on your prepared TouchTune USB:
        </p>

        <pre className="p-4 bg-slate-950 text-slate-100 rounded-lg font-mono text-xs overflow-x-auto leading-relaxed">{`USB_ROOT/
├── install-patches.sh
├── PAYLOAD.SHA256
├── ... (standard TouchTune 1.2.1-a files)
└── oem-aa-mod/
    ├── libpatch-blmjciaapa.so   # Verified ARMv7 ELF binary (from oem-aa-mod release)
    └── SHA256                   # Single-line 64-hex lowercase SHA-256 checksum`}</pre>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-700">
              Exact /jci/sm/sm.conf change
            </div>
            <pre className="p-4 bg-slate-950 text-xs font-mono overflow-x-auto leading-relaxed text-slate-200">{`  <service name="jciAAPA" path="/jci/aapa/aap_service">
    <environ_var>EXISTING=1</environ_var>
`}<span className="text-emerald-300">{`+   <environ_var>LD_PRELOAD=/data_persist/oem-aa-mod/libpatch-blmjciaapa.so</environ_var>`}</span>{`
  </service>`}</pre>
          </div>

          <div className="border border-slate-200 rounded-lg p-4 space-y-2 text-xs text-slate-600 leading-relaxed">
            <div className="font-semibold text-slate-900">Safety checks enforced automatically</div>
            <p>1. Refuses partial folders (missing <span className="font-mono">SHA256</span> or <span className="font-mono">.so</span>).</p>
            <p>2. Verifies exact 64-hex SHA-256 digest and ELF header (<span className="font-mono">7f454c46</span>) before mutating anything.</p>
            <p>3. Saves write-once <span className="font-mono">touchtune-sm-backup-v1</span> of <span className="font-mono">sm.conf</span> before staging.</p>
            <p>4. Publishes <span className="font-mono">.so</span> before <span className="font-mono">sm.conf</span>; rolls back both on error or <span className="font-mono">REMOVE</span>.</p>
          </div>
        </div>
      </section>

      {/* Interactive matrix */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <h2 className="text-base font-semibold text-slate-900">Check Your Setup</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <label className="space-y-1.5">
            <span className="font-medium text-slate-700">Projection Method</span>
            <select
              value={projection}
              onChange={(e) => setProjection(e.target.value as ProjectionMode)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white text-slate-900"
            >
              <option value="wired-aa">Wired Android Auto (native)</option>
              <option value="wireless-aa-native">Wireless Android Auto (native AAP)</option>
              <option value="aa-over-carplay">AA-over-CarPlay wireless dongle</option>
              <option value="carplay">Apple CarPlay</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="font-medium text-slate-700">Vehicle State</span>
            <select
              value={speed}
              onChange={(e) => setSpeed(e.target.value as VehicleSpeed)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white text-slate-900"
            >
              <option value="moving">Moving (&gt;15 km/h)</option>
              <option value="parked">Parked / Stationary</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="font-medium text-slate-700">Installed Mods</span>
            <select
              value={stack}
              onChange={(e) => setStack(e.target.value as InstalledStack)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white text-slate-900"
            >
              <option value="touchtune-plus-oemaamod">TouchTune 1.2.1-a + oem-aa-mod</option>
              <option value="touchtune">TouchTune 1.2.1-a only</option>
              <option value="stock">Stock Mazda Connect</option>
            </select>
          </label>
        </div>

        <div className="border-t border-slate-200 pt-5 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold text-slate-900">Expected result:</span>
            <span className={outcome.touchWorks ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-700'}>
              {outcome.label}
            </span>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">{outcome.reason}</p>
          <p className="text-xs text-slate-500 pt-1">
            <strong className="font-medium text-slate-700">Next step:</strong> {outcome.nextStep}
          </p>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600">
        <a
          href="https://github.com/VitaliyKurokhtin/oem-aa-mod"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-slate-800 hover:text-slate-950 underline underline-offset-4"
        >
          VitaliyKurokhtin/oem-aa-mod (AGPL-3.0)
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
        <a
          href="https://github.com/piotrmocko/mzd-v74-tweaks"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-slate-800 hover:text-slate-950 underline underline-offset-4"
        >
          piotrmocko/mzd-v74-tweaks
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
