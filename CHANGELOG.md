# Changelog

## 1.2.1-a (2026-12-19)

- Add optional `oem-aa-mod` companion pairing for native Android Auto
  touchscreen input on Gen 6 Mazda Connect `74.00.324` / `74.00.324A`.
- When `oem-aa-mod/libpatch-blmjciaapa.so` and `oem-aa-mod/SHA256` from the
  upstream `VitaliyKurokhtin/oem-aa-mod` release (AGPL-3.0) are placed on the
  TouchTune USB, verify ELF header and SHA-256 before staging the shim under
  `/data_persist/oem-aa-mod/`, back up `/jci/sm/sm.conf`, and inject
  `<environ_var>LD_PRELOAD=/data_persist/oem-aa-mod/libpatch-blmjciaapa.so</environ_var>`
  into `<service name="jciAAPA">` with full rollback and clean removal support.
- No third-party prebuilt binary is bundled inside the TouchTune ZIP; without
  `oem-aa-mod/` on the USB, behavior matches TouchTune 1.2.1.
- Add optional strictly-parsed `touchtune.conf` (`KEY=0|1`, no shell
  execution) at the USB root to apply reversible, write-once backed up,
  pattern-guarded tweaks across `/jci/sm/sm.conf` and optional `sm_WCP.conf`
  (disable CD, DVD, TV, SiriusXM, Stitcher, Aha, Pandora, legacy traffic, and
  weather/Travel Link; `FAST_BOOT`; `EARLY_CARPLAY`),
  `/jci/gui/common/css/common.css` (fallback `framework.css`,
  `DISABLE_UI_TRANSITIONS` reversible `0ms !important` block),
  `/jci/gui/framework/js/framework.js` and `/jci/scripts/start_logger.sh`
  (`DISABLE_VERBOSE_LOGS` error-only clamp),
  `/jci/gui/apps/system/js/systemApp.js` (`SKIP_DISCLAIMER` `3500 → 100` ms,
  `RELIABILITY_PATCHES`), `/jci/resources/{TranLogo,LoopLogo,ExitLogo}.ivf`
  (`SKIP_BOOT_ANIM` via verified `DKIF` + `boot-anim/SHA256` replacements;
  never deletes/zeroes factory `.ivf`),
  `/jci/gui/common/controls/List2/js/List2Ctrl.js`
  (`FAST_LIST_LOOP`), `/jci/nativegui/images/SafetyText_*.png` (transparent 1×1
  PNG swap) and `/jci/gui/apps/backupparking/js/backupparkingAppDict_en_US.js`
  (`REMOVE_CAMERA_WARNING`), `/jci/scripts/play_beep.sh` / `ButtonCtrl.js`
  (`DISABLE_MENU_BEEPS`), and `TouchCtrl.js` (`GHOST_TOUCH_LOCK`, mutually
  exclusive with `TOUCH_WHILE_MOVING=1`).
- Add optional verified Bring-Your-Own companion slot `meters/meters-app` +
  `meters/SHA256` (ELF + SHA-256 checked, installed under
  `/data_persist/touchtune-meters/`, removed on `--restore`).
- Add 10 automated regression tests in `tests/run.sh` (59 total tests passing).

## 1.2.1 (2026-09-22)

- Keep the mode and ownership of the `Common.js` found on the CMU instead of
  requiring the bench unit's values. Mazda ships the GUI tree as uid/gid 1000;
  1.2.0 refused those units with "Common.js permissions do not match the
  supported profile" before changing anything. Replacements and removals now
  reproduce whatever attributes the live file had.
- Treat a speed-restriction NVRAM key that Mazda has not created yet as its
  factory value. The stock setters create the key. An existing key with an
  unexpected value is still refused. Diagnosis and field test by
  Davide Maieron (dogengineer), GitHub issue #3.
- Always commit the requested NVRAM settings, including on repair. A matching
  live value can outlast a failed save; it must not bypass another commit.
- Log what was found when a check fails: the recognized state, digest, mode,
  and ownership of `Common.js`, and the value of an unreadable NVRAM key.
- Test attribute inheritance, absent and malformed NVRAM keys, and failed
  commits with separate live and saved values.

## 1.2.0 (2026-09-09)

- Replace the in-place edit with one complete, flushed replacement, checked
  against the expected SHA-256 before and after atomic publication.
- Keep verified private backups and restore only TouchTune's file and settings.
  Validate the complete backup before publishing it so failed writes can retry.
- Check NVRAM changes, skip unchanged values, and roll back failed transactions.
- Restore the root mount and watchdog on exit and catchable interruption, and
  use Mazda's managed restart after successful cleanup.
- Verify runtime USB files, select one identified TouchTune volume, and reject
  conflicting scripts or launchers while accepting harmless USB contents.
- Add reproducible packaging, bundled license/source information, and host
  regression tests for failed writes, interruptions, rollback, and USB damage.
- Validate the packaged install and removal across managed reboots on the
  74.00.324A bench CMU, restoring the original file and settings.

## 1.1.0 (2026-08-18)

- Add a reusable USB action dialog with install, repair, and removal choices.
- Add firmware gating for the `74.00.324` / `74.00.324A` family.

## 1.0.0

- Initial public TouchTune release.
