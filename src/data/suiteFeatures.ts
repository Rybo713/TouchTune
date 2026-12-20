export type SuiteCategory =
  | 'implemented'
  | 'performance'
  | 'services'
  | 'ui';

export interface SuiteFeatureDef {
  id: string;
  confKey: string;
  title: string;
  category: SuiteCategory;
  defaultEnabled: boolean;
  supportStatus: 'usb-ready' | 'usb-guarded';
  targetHint: string;
  description: string;
}

export interface SuiteProfile {
  touchWhileMoving: boolean;
  androidAutoTouch: boolean;
  fastBootOptimization: boolean;
  wirelessCarPlayEarly: boolean;
  reliabilityPatches: boolean;
  disableCd: boolean;
  disableDvd: boolean;
  disableTv: boolean;
  disableSiriusXm: boolean;
  disableStitcher: boolean;
  disableAha: boolean;
  disablePandora: boolean;
  disableTraffic: boolean;
  disableWeather: boolean;
  disableUiTransitions: boolean;
  disableVerboseLogs: boolean;
  skipStartupDisclaimer: boolean;
  skipStartupAnimation: boolean;
  removeReverseCameraWarning: boolean;
  disableMenuBeeps: boolean;
  fastListLoopScrolling: boolean;
  ghostTouchLock: boolean;
  meterTheme: 'obsidian' | 'soul-red' | 'amber';
  meterUnits: 'metric' | 'imperial';
  bootGreeting: string;
}

export const DEFAULT_SUITE_PROFILE: SuiteProfile = {
  touchWhileMoving: true,
  androidAutoTouch: true,
  fastBootOptimization: true,
  wirelessCarPlayEarly: false,
  reliabilityPatches: true,
  disableCd: true,
  disableDvd: true,
  disableTv: true,
  disableSiriusXm: true,
  disableStitcher: true,
  disableAha: true,
  disablePandora: true,
  disableTraffic: true,
  disableWeather: true,
  disableUiTransitions: true,
  disableVerboseLogs: true,
  skipStartupDisclaimer: true,
  skipStartupAnimation: false,
  removeReverseCameraWarning: true,
  disableMenuBeeps: false,
  fastListLoopScrolling: true,
  ghostTouchLock: false,
  meterTheme: 'obsidian',
  meterUnits: 'metric',
  bootGreeting: 'MAZDA CONNECT',
};

export const SUITE_FEATURES: SuiteFeatureDef[] = [
  {
    id: 'touchWhileMoving',
    confKey: 'TOUCH_WHILE_MOVING',
    title: 'Touch while moving',
    category: 'implemented',
    defaultEnabled: true,
    supportStatus: 'usb-ready',
    targetHint: '/jci/gui/common/js/Common.js + BCM/LVDS NVRAM',
    description:
      'Hash-locked patch that removes the factory speed lockout while keeping the instrument cluster compass working normally.',
  },
  {
    id: 'androidAutoTouch',
    confKey: 'OEM_AA_MOD',
    title: 'Android Auto touchscreen (oem-aa-mod)',
    category: 'implemented',
    defaultEnabled: true,
    supportStatus: 'usb-ready',
    targetHint: '/jci/sm/sm.conf + /data_persist/oem-aa-mod/libpatch-blmjciaapa.so',
    description:
      'Enables tap, swipe, and drag inside native Android Auto when the verified upstream ARMv7 binary + SHA256 are placed in oem-aa-mod/ on the USB.',
  },
  {
    id: 'fastBootOptimization',
    confKey: 'FAST_BOOT',
    title: 'Faster startup & boot optimization',
    category: 'performance',
    defaultEnabled: true,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/sm/sm.conf (priority="low" on telemetry/diag/Wi-Fi)',
    description:
      'Lowers startup priority on matching non-critical telemetry, diagnostic, and Wi-Fi services. Backs up sm.conf first and skips cleanly if none match.',
  },
  {
    id: 'wirelessCarPlayEarly',
    confKey: 'EARLY_CARPLAY',
    title: 'Early wireless CarPlay startup',
    category: 'performance',
    defaultEnabled: false,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/sm/sm.conf (priority="high" on jciCarPlay)',
    description:
      'Raises CarPlay service startup priority when jciCarPlay/carplay exists in sm.conf without an explicit priority attribute.',
  },
  {
    id: 'reliabilityPatches',
    confKey: 'RELIABILITY_PATCHES',
    title: 'Reliability restart-delay clamp',
    category: 'performance',
    defaultEnabled: true,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/gui/apps/system/js/systemApp.js (_restartDelay)',
    description:
      'Shortens a matching single _restartDelay timer to 500 ms with a write-once backup and skips safely if the line differs on your firmware.',
  },
  {
    id: 'disableUiTransitions',
    confKey: 'DISABLE_UI_TRANSITIONS',
    title: 'Disable CSS menu transitions',
    category: 'performance',
    defaultEnabled: true,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/gui/common/css/common.css (fallback: framework.css)',
    description:
      'Appends a reversible marker block zeroing CSS transition and animation durations to 0ms (including Opera -o-/-webkit- prefixes) so menus snap immediately without breaking transitionend callbacks.',
  },
  {
    id: 'disableVerboseLogs',
    confKey: 'DISABLE_VERBOSE_LOGS',
    title: 'Disable verbose runtime logging',
    category: 'performance',
    defaultEnabled: true,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/gui/framework/js/framework.js + /jci/scripts/start_logger.sh',
    description:
      'Clamps matching GUI logLevel/debugMode settings and JCI logger script verbosity to error-only levels to cut flash write churn while leaving APIs and touchtune.log intact.',
  },
  {
    id: 'disableCd',
    confKey: 'DISABLE_CD',
    title: 'Disable unused CD service',
    category: 'services',
    defaultEnabled: true,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/sm/sm.conf (cd / jciCD / cdu)',
    description:
      'Wraps a matching CD service block in reversible TouchTune comment markers inside sm.conf; restores verbatim on --restore.',
  },
  {
    id: 'disableDvd',
    confKey: 'DISABLE_DVD',
    title: 'Disable unused DVD service',
    category: 'services',
    defaultEnabled: true,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/sm/sm.conf (dvd / jciDVD)',
    description: 'Comments out the matching DVD service block in sm.conf to skip loading it at boot.',
  },
  {
    id: 'disableTv',
    confKey: 'DISABLE_TV',
    title: 'Disable unused TV tuner service',
    category: 'services',
    defaultEnabled: true,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/sm/sm.conf (tv / jciTV / tvtuner)',
    description: 'Disables matching regional TV tuner service definitions inside sm.conf.',
  },
  {
    id: 'disableSiriusXm',
    confKey: 'DISABLE_SIRIUSXM',
    title: 'Disable SiriusXM module',
    category: 'services',
    defaultEnabled: true,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/sm/sm.conf (xm / sxm / siriusxm / jciSXM)',
    description: 'Comments out SiriusXM satellite radio services when unused.',
  },
  {
    id: 'disableStitcher',
    confKey: 'DISABLE_STITCHER',
    title: 'Disable Stitcher module',
    category: 'services',
    defaultEnabled: true,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/sm/sm.conf (stitcher / jciStitcher)',
    description: 'Disables the discontinued Stitcher audio service in sm.conf.',
  },
  {
    id: 'disableAha',
    confKey: 'DISABLE_AHA',
    title: 'Disable Aha Radio module',
    category: 'services',
    defaultEnabled: true,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/sm/sm.conf (aha / aharadio / jciAha)',
    description: 'Disables the legacy Aha Radio background app in sm.conf.',
  },
  {
    id: 'disablePandora',
    confKey: 'DISABLE_PANDORA',
    title: 'Disable Pandora module',
    category: 'services',
    defaultEnabled: true,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/sm/sm.conf & sm_WCP.conf (pandora / jciPandora)',
    description: 'Disables the Pandora streaming client in sm.conf (and sm_WCP.conf if present).',
  },
  {
    id: 'disableTraffic',
    confKey: 'DISABLE_TRAFFIC',
    title: 'Disable legacy traffic service',
    category: 'services',
    defaultEnabled: true,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/sm/sm.conf & sm_WCP.conf (traffic / jciTraffic / tmc / hdtraffic)',
    description:
      'Comments out matching legacy TMC/HD/SiriusXM traffic daemons in sm.conf and sm_WCP.conf; restores verbatim on --restore.',
  },
  {
    id: 'disableWeather',
    confKey: 'DISABLE_WEATHER',
    title: 'Disable weather / Travel Link service',
    category: 'services',
    defaultEnabled: true,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/sm/sm.conf & sm_WCP.conf (weather / jciWeather / travellink)',
    description:
      'Comments out matching weather and Travel Link background services in sm.conf and sm_WCP.conf; restores verbatim on --restore.',
  },
  {
    id: 'skipStartupDisclaimer',
    confKey: 'SKIP_DISCLAIMER',
    title: 'Shorten startup safety disclaimer',
    category: 'ui',
    defaultEnabled: true,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/gui/apps/system/js/systemApp.js (_disclaimerTime.remaining = 3500 → 100)',
    description:
      'Matches the MZD-AIO timer tweak: drops the startup disclaimer delay from 3500 ms to 100 ms so it auto-dismisses almost immediately (keeps the template intact so boot callbacks stay safe).',
  },
  {
    id: 'skipStartupAnimation',
    confKey: 'SKIP_BOOT_ANIM',
    title: 'Replace startup/exit boot animations (.ivf)',
    category: 'ui',
    defaultEnabled: false,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/resources/{TranLogo,LoopLogo,ExitLogo}.ivf + USB boot-anim/SHA256',
    description:
      'Safely swaps factory .ivf logo animations only when verified DKIF/IVF replacements and SHA256 are provided in boot-anim/ on the USB; never deletes or zeroes live files (prevents splash freezes).',
  },
  {
    id: 'removeReverseCameraWarning',
    confKey: 'REMOVE_CAMERA_WARNING',
    title: 'Remove reverse-camera safety alert',
    category: 'ui',
    defaultEnabled: true,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/nativegui/images/SafetyText_*.png + backupparkingAppDict_en_US.js',
    description:
      'Backs up each SafetyText_*.png banner overlay and swaps in a valid 1×1 transparent PNG (prevents nativegui errors), and also clears the backupparkingAppDict_en_US.js text string if present. Keeps parking guidelines and restores originals verbatim on --restore.',
  },
  {
    id: 'disableMenuBeeps',
    confKey: 'DISABLE_MENU_BEEPS',
    title: 'Mute menu & UI notification beeps',
    category: 'ui',
    defaultEnabled: false,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/scripts/play_beep.sh (fallback: ButtonCtrl.js)',
    description:
      'Mutes UI click/tap beeps via a reversible marker without touching vehicle safety warning chimes.',
  },
  {
    id: 'fastListLoopScrolling',
    confKey: 'FAST_LIST_LOOP',
    title: 'Fast list scrolling & wrap-around loop',
    category: 'ui',
    defaultEnabled: true,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/gui/common/controls/List2/js/List2Ctrl.js',
    description:
      'Enables wrap-around list looping and shortens long-press scroll delays (≥400 ms → 250 ms) where exact patterns match.',
  },
  {
    id: 'ghostTouchLock',
    confKey: 'GHOST_TOUCH_LOCK',
    title: 'Disable touchscreen (ghost-touch mode)',
    category: 'ui',
    defaultEnabled: false,
    supportStatus: 'usb-guarded',
    targetHint: '/jci/gui/common/controls/Touch/js/TouchCtrl.js (mutually exclusive with Touch While Moving)',
    description:
      'Disables touchEnabled while leaving the Commander knob active. TouchTune refuses if both GHOST_TOUCH_LOCK and TOUCH_WHILE_MOVING are enabled.',
  },
];

export type BooleanFeatureKey =
  | 'touchWhileMoving'
  | 'androidAutoTouch'
  | 'fastBootOptimization'
  | 'wirelessCarPlayEarly'
  | 'reliabilityPatches'
  | 'disableCd'
  | 'disableDvd'
  | 'disableTv'
  | 'disableSiriusXm'
  | 'disableStitcher'
  | 'disableAha'
  | 'disablePandora'
  | 'disableTraffic'
  | 'disableWeather'
  | 'disableUiTransitions'
  | 'disableVerboseLogs'
  | 'skipStartupDisclaimer'
  | 'skipStartupAnimation'
  | 'removeReverseCameraWarning'
  | 'disableMenuBeeps'
  | 'fastListLoopScrolling'
  | 'ghostTouchLock';
