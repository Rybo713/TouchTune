import { OptimizationAuditItem } from '../types';

export const TOUCHTUNE_CONSTANTS = {
  version: '1.2.1-a',
  supportedBaseFw: '74.00.324',
  supportedFw: '74.00.324A',
  profileId: 'mazda-connect-74.00.324-common-v1',
  mediaIdentity: 'touchtune-oss-v2',
  mediaCrc: 745427070,
  mediaBytes: 17,
  stockCommonSha256: '376b30a46366a543122956d7feb1b44f147425015837a4d83fedf12a67943351',
  patchedCommonSha256: '019eba18e8d629ddb1d55563aab138ce1eb3329fab67b71d9b4178377cf9d9ce',
  stockCommonBytes: 98348,
  patchedCommonBytes: 98375,
  targetPath: '/jci/gui/common/js/Common.js',
  backupDir: '/data/touchtune/backups/common-js',
  sourceUrl: 'https://github.com/Miatafy/TouchTune',
  stockLine: '        "Global.AtSpeed" : this._AtSpeedMsgHandler.bind(this),',
  patchedLine:
    '        // MZD_TOUCH_WHILE_DRIVING "Global.AtSpeed" : this._AtSpeedMsgHandler.bind(this),',
};

export const INSTALL_STEPS = [
  {
    number: '01',
    title: 'Check firmware version',
    detail:
      'Open Settings → System → About on Mazda Connect. The unit must run 74.00.324 or 74.00.324A (the screen sometimes omits the trailing A).',
  },
  {
    number: '02',
    title: 'Format an empty USB stick',
    detail:
      'Prepare a clean USB drive formatted FAT32 with an MBR partition map. Avoid leaving other USB storage devices plugged in during installation.',
  },
  {
    number: '03',
    title: 'Extract release files to root',
    detail:
      'Copy the contents of the release ZIP (or usb/ from source), including the $(...).up launcher file. Never merge releases or copy an enclosing folder.',
  },
  {
    number: '04',
    title: 'Clean metadata and eject',
    detail:
      'On macOS, run sh macos-usb-eject.sh /Volumes/NAME to remove Finder sidecars (._*.up files can block detection), verify hashes, and eject.',
  },
  {
    number: '05',
    title: 'Insert USB and choose INSTALL',
    detail:
      'With the car on, insert the stick and select INSTALL on the TouchTune dialog. Keep the USB connected until verification finishes.',
  },
  {
    number: '06',
    title: 'Remove USB on restart prompt',
    detail:
      'Remove the stick once the completion dialog asks. Mazda Connect performs a managed SafeReboot to load the updated Common.js.',
  },
];

export const BENCH_REPORTS = [
  {
    id: '2026-09-22',
    version: '1.2.1',
    date: 'September 22, 2026',
    vehicle: '2019 CX-5 bench CMU · NA 74.00.324A',
    packageName: 'TouchTune-1.2.1.zip',
    packageSha256: '3397a541aacebb1c0a4476c12eeb3479a643990ba67521745c7de47ad072dc68',
    hostTests: '45 / 45 passed',
    bootIds: 'c9c0a3c3… → 43bf71b1… → db4daf06…',
    highlight:
      'Validates attribute preservation at Mazda stock ownership (775 / 1000 / 1000), fixing the 1.2.0 refusal on unmodified vehicles.',
    rows: [
      { check: 'Common.js', before: 'Exact stock digest', afterInstall: 'Exact TouchTune digest', afterRemove: 'Exact stock digest' },
      { check: 'Bytes', before: '98,348', afterInstall: '98,375', afterRemove: '98,348' },
      { check: 'Mode / UID / GID', before: '775 / 1000 / 1000', afterInstall: '775 / 1000 / 1000', afterRemove: '775 / 1000 / 1000' },
      { check: 'BCM restriction', before: 'enable', afterInstall: 'disable', afterRemove: 'enable' },
      { check: 'LVDS restriction', before: 'enable', afterInstall: 'disable', afterRemove: 'enable' },
      { check: 'Watchdog disabled flag', before: '0', afterInstall: '0', afterRemove: '0' },
      { check: 'Effective root mount', before: 'read-only', afterInstall: 'read-only', afterRemove: 'read-only' },
    ],
  },
  {
    id: '2026-09-09',
    version: '1.2.0',
    date: 'September 9, 2026',
    vehicle: '2019 CX-5 bench CMU · NA 74.00.324A',
    packageName: 'TouchTune-1.2.0.zip',
    packageSha256: '8ec6b8993808ef0d3b22ee9941e13a1de6b47f3ff71dabe411a5ba6d853b5d36',
    hostTests: '39 / 39 passed',
    bootIds: 'Verified distinct boot IDs across cycles',
    highlight:
      'Initial atomic-staging and verified-backup release tested directly from FAT32 USB with 800×480 native dialog confirmation.',
    rows: [
      { check: 'Common.js', before: 'Exact stock digest', afterInstall: 'Exact TouchTune digest', afterRemove: 'Exact stock digest' },
      { check: 'Bytes', before: '98,348', afterInstall: '98,375', afterRemove: '98,348' },
      { check: 'Mode / UID / GID', before: '775 / 0 / 0', afterInstall: '775 / 0 / 0', afterRemove: '775 / 0 / 0' },
      { check: 'BCM restriction', before: 'enable', afterInstall: 'disable', afterRemove: 'enable' },
      { check: 'LVDS restriction', before: 'enable', afterInstall: 'disable', afterRemove: 'enable' },
      { check: 'Watchdog disabled flag', before: '0', afterInstall: '0', afterRemove: '0' },
      { check: 'Effective root mount', before: 'read-only', afterInstall: 'read-only', afterRemove: 'read-only' },
    ],
  },
];

export const OPTIMIZATION_ITEMS: OptimizationAuditItem[] = [
  {
    id: 'runtime-common-js',
    title: 'Post-install CMU runtime impact',
    scope: 'runtime',
    safetyImpact: 'None (safe)',
    location: '/jci/gui/common/js/Common.js',
    baselineCost: '1 single line commented (+27 bytes on disk)',
    optimizedCost: 'Already minimal — 0 daemons, 1 fewer .bind(this) closure',
    forksSaved: 0,
    opensslSaved: 0,
    commonReadsSaved: 0,
    summary:
      'After installation and reboot, TouchTune runs zero background processes, hooks, or timers. Commenting out Global.AtSpeed actually removes one bound handler closure and skips speed-lockout UI transitions while driving.',
    beforeSnippet: `// Stock Common.js (98,348 bytes)
"Global.AtSpeed" : this._AtSpeedMsgHandler.bind(this),`,
    afterSnippet: `// TouchTune Common.js (98,375 bytes, +27 bytes comment text)
// MZD_TOUCH_WHILE_DRIVING "Global.AtSpeed" : this._AtSpeedMsgHandler.bind(this),`,
  },
  {
    id: 'cache-helper-entry-digests',
    title: 'Cache verified helper & entry Common.js digests',
    scope: 'installer',
    safetyImpact: 'None (safe)',
    location: 'usb/install-patches.sh · usb/patches/touch-while-driving.sh',
    baselineCost: 'Hashes lib/touchtune-helpers.sh 2× and live Common.js 2× before staging',
    optimizedCost: 'Hashes each once; reuses verified result across bootstrap & entry',
    forksSaved: 2,
    opensslSaved: 2,
    commonReadsSaved: 1,
    summary:
      'bootstrap_verify_helper already verifies lib/touchtune-helpers.sh before sourcing it, and mzd_touchtune_installed already hashes Common.js before sourcing touch-while-driving.sh. Caching both eliminates two full OpenSSL spawns while preserving preflight TOCTOU revalidation.',
    beforeSnippet: `# install-patches.sh hashes helpers, then mzd_verify_payload hashes it again
# install-patches.sh calls mzd_touchtune_installed (hashes Common.js)
# touch-while-driving.sh calls mzd_common_state (hashes Common.js again)`,
    afterSnippet: `# Export verified helper SHA-256 from bootstrap_verify_helper
TOUCHTUNE_VERIFIED_HELPER_SHA="$actual"
# Save entry state during mzd_touchtune_installed and reuse in patch
[ "$rel" = lib/touchtune-helpers.sh ] && [ "$actual" = "$expected" ] && ...`,
  },
  {
    id: 'single-pass-backup-check',
    title: 'Eliminate duplicate backup-v3 & post-publish verification passes',
    scope: 'installer',
    safetyImpact: 'None (safe)',
    location: 'usb/lib/touchtune-helpers.sh · usb/patches/touch-while-driving.sh',
    baselineCost: 'mzd_validate_backup runs 3× on first install; post-publish hashes 2×',
    optimizedCost: 'Keep pending + published checks; drop duplicate stage & post-publish reads',
    forksSaved: 5,
    opensslSaved: 5,
    commonReadsSaved: 4,
    summary:
      'On a clean first install, backup/Common.js is hashed after creation, during pending validation, after atomic rename, and again immediately inside mzd_stage_common. Similarly, line 118 of touch-while-driving.sh re-hashes live Common.js right after mzd_publish_common just validated it.',
    beforeSnippet: `mzd_validate_backup "$pending"
mv "$pending" "$MZD_COMMON_BACKUP_DIR"
mzd_validate_backup               # hashes Common.js + metadata
mzd_stage_common "$WANTED"        # calls mzd_validate_backup a 3rd time!
mzd_publish_common "$WANTED"      # hashes live Common.js
mzd_validate_target_common ...    # hashes live Common.js a 2nd time!`,
    afterSnippet: `mzd_validate_backup "$pending" || return 1
mv "$pending" "$MZD_COMMON_BACKUP_DIR"
mzd_validate_backup || return 1
MZD_BACKUP_VALIDATED=1            # skip redundant read in mzd_stage_common
mzd_publish_common "$WANTED"      # already verified live readback!`,
  },
  {
    id: 'parse-metadata-in-shell',
    title: 'Replace 48 grep forks in mzd_meta_value with one shell loop',
    scope: 'installer',
    safetyImpact: 'None (safe)',
    location: 'usb/lib/touchtune-helpers.sh (mzd_meta_value / mzd_validate_backup)',
    baselineCost: '2 grep processes × 8 keys × 3 calls = 48 forks for a 180-byte file',
    optimizedCost: '1 in-process while IFS="=" read loop = 0 external forks',
    forksSaved: 48,
    opensslSaved: 0,
    commonReadsSaved: 0,
    summary:
      'BusyBox spawns a new process for every grep -c and grep call. Parsing metadata once with shell builtins checks for duplicates, extracts all 8 fields, and cuts CPU spikes and memory allocations dramatically on the i.MX6 CMU.',
    beforeSnippet: `mzd_meta_value() {
  count=$(grep -c "^\${key}=" "$file" 2>/dev/null || true)
  [ "$count" = 1 ] || return 1
  value=$(grep "^\${key}=" "$file") || return 1
  printf '%s\\n' "\${value#*=}"
}`,
    afterSnippet: `mzd_load_backup_meta() {
  local line k v
  while IFS='=' read -r k v; do
    case "$k" in
      format) _m_fmt=$v; _n_fmt=$((_n_fmt + 1)) ;;
      profile) _m_prof=$v; _n_prof=$((_n_prof + 1)) ;;
      # ... remaining 6 fields in one pass, zero forks
    esac
  done < "$1"
}`,
  },
  {
    id: 'single-stat-call',
    title: 'Batch mode, UID, and GID into one stat invocation',
    scope: 'installer',
    safetyImpact: 'None (safe)',
    location: 'usb/lib/touchtune-helpers.sh (mzd_record_common_attrs)',
    baselineCost: '3 stat forks per attribute read/check (15 total per install)',
    optimizedCost: '1 stat -c "%a %u %g" fork per check (5 total per install)',
    forksSaved: 10,
    opensslSaved: 0,
    commonReadsSaved: 0,
    summary:
      'Calling mzd_mode, mzd_uid, and mzd_gid separately spawns three stat processes (and up to six on fallback). Reading all three fields in one formatted stat call reduces fork overhead by 67% with identical validation.',
    beforeSnippet: `mode=$(mzd_mode "$path") && uid=$(mzd_uid "$path") && gid=$(mzd_gid "$path")`,
    afterSnippet: `set -- $(stat -c '%a %u %g' "$path" 2>/dev/null || stat -f '%Lp %u %g' "$path" 2>/dev/null)
mode=$1; uid=$2; gid=$3`,
  },
  {
    id: 'version-ini-builtin',
    title: 'Parse version.ini without spawning grep/cut/tr pipelines',
    scope: 'installer',
    safetyImpact: 'None (safe)',
    location: 'usb/lib/touchtune-helpers.sh (mzd_current_firmware)',
    baselineCost: '8 forked utilities (grep + cut + tr + tr twice)',
    optimizedCost: '0 external forks using BusyBox ash parameter expansion',
    forksSaved: 8,
    opensslSaved: 0,
    commonReadsSaved: 0,
    summary:
      'Reading JCI_SW_VER and JCI_SW_VER_PATCH with IFS="=" read and parameter stripping avoids spawning two multi-stage pipelines before the CMU dialog can even appear.',
    beforeSnippet: `ver=$(grep '^JCI_SW_VER=' "$MZD_VERSION_INI" | cut -d'"' -f2 | tr -d '\\r' | tr '[:lower:]' '[:upper:]')
patch=$(grep '^JCI_SW_VER_PATCH=' "$MZD_VERSION_INI" | cut -d'"' -f2 | tr -d '\\r' | tr '[:lower:]' '[:upper:]')`,
    afterSnippet: `while IFS='=' read -r k v; do
  v=\${v#\\"}; v=\${v%\\"}; v=\${v%$'\\r'}
  case "$k" in
    JCI_SW_VER) ver=\${v##*_} ;;
    JCI_SW_VER_PATCH) patch=$v ;;
  esac
done < "$MZD_VERSION_INI"`,
  },
  {
    id: 'keep-safety-guards',
    title: 'Do NOT remove fsync, atomic rename, or awk transform',
    scope: 'installer',
    safetyImpact: 'Requires bench check',
    location: 'Safety boundaries (SAFETY.md)',
    baselineCost: 'fsync + sync + TOCTOU hash + awk transform (~2,800 lines)',
    optimizedCost: 'Keep as-is — removing these risks bricking or slowing down',
    forksSaved: 0,
    opensslSaved: 0,
    commonReadsSaved: 0,
    summary:
      'Do not replace awk with a BusyBox ash line-by-line loop: ash interprets ~2,800 lines far slower in CPU time than awk. Likewise, keep fsync, atomic rename, preflight TOCTOU checks, and watchdog/ro-remount readback—they are essential on automotive flash storage.',
    beforeSnippet: `# Keep these mandatory guards intact:
mzd_fsync_file "$candidate" && mv -f "$candidate" "$MZD_COMMON_TARGET"
mzd_fsync_dir "$parent" && mzd_validate_target_common "$MZD_COMMON_TARGET" "$wanted"`,
    afterSnippet: `# Never trade brick protection for milliseconds during a one-time USB install.
# Any change to usb/ scripts requires updating PAYLOAD.SHA256 + bench validation.`,
  },
];
