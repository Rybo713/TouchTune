import { TOUCHTUNE_CONSTANTS } from '../data/touchtuneData';

export type CommonStateOption = 'stock' | 'patched' | 'legacy-1.1' | 'corrupt';
export type NvramOption = 'enable' | 'disable' | 'absent' | 'garbage';
export type FaultOption =
  | 'none'
  | 'truncate-common-candidate'
  | 'common-write-failure'
  | 'common-fsync-failure'
  | 'backup-write-failure'
  | 'corrupt-common-after-rename'
  | 'nvram-setter-failure'
  | 'nvram-readback-mismatch'
  | 'interrupt-before-common-rename'
  | 'interrupt-after-common-rename'
  | 'corrupt-backup'
  | 'corrupt-payload'
  | 'signal-TERM'
  | 'cleanup-mount-failure'
  | 'cleanup-watchdog-failure';

export type OemAaUsbOption =
  | 'none'
  | 'verified'
  | 'bad-sha'
  | 'non-elf'
  | 'missing-service';

export interface SimConfig {
  firmware: '74.00.324A' | '74.00.324' | '74.00.331' | 'missing';
  commonState: CommonStateOption;
  fileMode: '775' | '664' | '755';
  fileUid: number;
  fileGid: number;
  busNvram: NvramOption;
  lvdsNvram: NvramOption;
  nvramDirPresent: boolean;
  hasBackup: boolean;
  oemAaUsb: OemAaUsbOption;
  suiteConf: 'none' | 'recommended' | 'ghost-conflict';
  smWcpPresent: boolean;
  fault: FaultOption;
}

export interface SimSnapshot {
  commonState: 'stock' | 'patched' | 'corrupt';
  commonBytes: number;
  commonSha256: string;
  fileMode: string;
  fileUid: number;
  fileGid: number;
  busLive: NvramOption;
  lvdsLive: NvramOption;
  busPersisted: NvramOption;
  lvdsPersisted: NvramOption;
  backupState: 'none' | 'valid' | 'corrupt';
  backupBaseline: 'entry' | 'factory-fallback' | null;
  backupBus: 'enable' | 'disable' | null;
  backupLvds: 'enable' | 'disable' | null;
  rootMount: 'ro' | 'rw';
  watchdogDisabled: 0 | 1;
  rebootRequested: boolean;
  guardActive: boolean;
  oemAaShimInstalled: boolean;
  smConfHasPreload: boolean;
  smWcpPresent: boolean;
  smWcpPatched: boolean;
  servicesDisabled: string[];
  cssTransitionsDisabled: boolean;
  verboseLogsDisabled: boolean;
  cameraAlertRemoved: boolean;
  disclaimerMs: 3500 | 100;
  suiteAppliedCount: number;
}

export interface SimResult {
  action: 'install' | 'uninstall' | 'cancel';
  outcome: 'success' | 'refused' | 'rolled_back' | 'failed_incomplete' | 'cancelled';
  dialogTitle: string;
  dialogMessage: string;
  logs: string[];
  snapshot: SimSnapshot;
  opensslSpawns: number;
  exitCode: number;
}

export const SIM_PRESETS: Array<{ label: string; config: SimConfig }> = [
  {
    label: 'Stock 1.2.1-a (1000:1000)',
    config: {
      firmware: '74.00.324A',
      commonState: 'stock',
      fileMode: '775',
      fileUid: 1000,
      fileGid: 1000,
      busNvram: 'enable',
      lvdsNvram: 'enable',
      nvramDirPresent: true,
      hasBackup: false,
      oemAaUsb: 'none',
      suiteConf: 'none',
      smWcpPresent: false,
      fault: 'none',
    },
  },
  {
    label: 'Paired TouchTune + oem-aa-mod',
    config: {
      firmware: '74.00.324A',
      commonState: 'stock',
      fileMode: '775',
      fileUid: 1000,
      fileGid: 1000,
      busNvram: 'enable',
      lvdsNvram: 'enable',
      nvramDirPresent: true,
      hasBackup: false,
      oemAaUsb: 'verified',
      suiteConf: 'none',
      smWcpPresent: false,
      fault: 'none',
    },
  },
  {
    label: 'Full performance suite',
    config: {
      firmware: '74.00.324A',
      commonState: 'stock',
      fileMode: '775',
      fileUid: 1000,
      fileGid: 1000,
      busNvram: 'enable',
      lvdsNvram: 'enable',
      nvramDirPresent: true,
      hasBackup: false,
      oemAaUsb: 'verified',
      suiteConf: 'recommended',
      smWcpPresent: true,
      fault: 'none',
    },
  },
  {
    label: 'Absent NVRAM keys (#3)',
    config: {
      firmware: '74.00.324A',
      commonState: 'stock',
      fileMode: '775',
      fileUid: 1000,
      fileGid: 1000,
      busNvram: 'absent',
      lvdsNvram: 'absent',
      nvramDirPresent: true,
      hasBackup: false,
      oemAaUsb: 'none',
      suiteConf: 'none',
      smWcpPresent: false,
      fault: 'none',
    },
  },
  {
    label: 'Legacy 1.1 upgrade',
    config: {
      firmware: '74.00.324A',
      commonState: 'legacy-1.1',
      fileMode: '775',
      fileUid: 0,
      fileGid: 0,
      busNvram: 'disable',
      lvdsNvram: 'disable',
      nvramDirPresent: true,
      hasBackup: false,
      oemAaUsb: 'none',
      suiteConf: 'none',
      smWcpPresent: false,
      fault: 'none',
    },
  },
  {
    label: 'Corrupt backup refusal',
    config: {
      firmware: '74.00.324A',
      commonState: 'patched',
      fileMode: '775',
      fileUid: 1000,
      fileGid: 1000,
      busNvram: 'disable',
      lvdsNvram: 'disable',
      nvramDirPresent: true,
      hasBackup: true,
      oemAaUsb: 'none',
      suiteConf: 'none',
      smWcpPresent: false,
      fault: 'corrupt-backup',
    },
  },
  {
    label: 'Post-rename rollback',
    config: {
      firmware: '74.00.324A',
      commonState: 'stock',
      fileMode: '775',
      fileUid: 1000,
      fileGid: 1000,
      busNvram: 'enable',
      lvdsNvram: 'enable',
      nvramDirPresent: true,
      hasBackup: false,
      oemAaUsb: 'none',
      suiteConf: 'none',
      smWcpPresent: false,
      fault: 'corrupt-common-after-rename',
    },
  },
];

export function initialSnapshot(cfg: SimConfig): SimSnapshot {
  const isPatched = cfg.commonState === 'patched' || cfg.commonState === 'legacy-1.1';
  const isCorrupt = cfg.commonState === 'corrupt';
  return {
    commonState: isCorrupt ? 'corrupt' : isPatched ? 'patched' : 'stock',
    commonBytes: isCorrupt ? 98381 : isPatched ? TOUCHTUNE_CONSTANTS.patchedCommonBytes : TOUCHTUNE_CONSTANTS.stockCommonBytes,
    commonSha256: isCorrupt
      ? 'deadbeef00000000000000000000000000000000000000000000000000009999'
      : isPatched
        ? TOUCHTUNE_CONSTANTS.patchedCommonSha256
        : TOUCHTUNE_CONSTANTS.stockCommonSha256,
    fileMode: cfg.fileMode,
    fileUid: cfg.fileUid,
    fileGid: cfg.fileGid,
    busLive: cfg.busNvram,
    lvdsLive: cfg.lvdsNvram,
    busPersisted: cfg.busNvram,
    lvdsPersisted: cfg.lvdsNvram,
    backupState:
      cfg.fault === 'corrupt-backup' ? 'corrupt' : cfg.hasBackup ? 'valid' : 'none',
    backupBaseline: cfg.hasBackup ? 'entry' : null,
    backupBus: cfg.hasBackup ? 'enable' : null,
    backupLvds: cfg.hasBackup ? 'enable' : null,
    rootMount: 'ro',
    watchdogDisabled: 0,
    rebootRequested: false,
    guardActive: false,
    oemAaShimInstalled: false,
    smConfHasPreload: false,
    smWcpPresent: cfg.smWcpPresent,
    smWcpPatched: false,
    servicesDisabled: [],
    cssTransitionsDisabled: false,
    verboseLogsDisabled: false,
    cameraAlertRemoved: false,
    disclaimerMs: 3500,
    suiteAppliedCount: 0,
  };
}

export function simulateTouchTune(
  cfg: SimConfig,
  action: 'install' | 'uninstall' | 'cancel',
  optimizedMode: boolean,
): SimResult {
  const logs: string[] = [];
  const snap = initialSnapshot(cfg);
  let opensslSpawns = 0;

  const log = (msg: string) => logs.push(`[touchtune] ${msg}`);
  const hash = (count = 1) => {
    opensslSpawns += count;
  };

  log('=== TouchTune installer started ===');
  hash(1); // bootstrap_verify_helper

  if (cfg.fault === 'corrupt-payload') {
    if (!optimizedMode) hash(8);
    else hash(7);
    log('ERROR: payload digest mismatch: patches/touch-while-driving.sh');
    return {
      action,
      outcome: 'refused',
      dialogTitle: 'TouchTune',
      dialogMessage: 'TouchTune USB validation failed.\n\nNothing was changed.\nKeep the USB and review touchtune.log.',
      logs,
      snapshot: snap,
      opensslSpawns,
      exitCode: 1,
    };
  }

  hash(optimizedMode ? 7 : 8);
  log('verified the complete TouchTune USB payload');
  log(`TouchTune ${TOUCHTUNE_CONSTANTS.version}`);

  if (cfg.firmware === 'missing') {
    log('ERROR: cannot read firmware version from /jci/version.ini; refusing to run');
    return {
      action,
      outcome: 'refused',
      dialogTitle: 'TouchTune',
      dialogMessage: 'Could not read the firmware version.\n\nTouchTune supports 74.00.324A only.\nNothing was changed.\n\nKeep the USB for touchtune.log.',
      logs,
      snapshot: snap,
      opensslSpawns,
      exitCode: 1,
    };
  }

  if (cfg.firmware !== '74.00.324' && cfg.firmware !== '74.00.324A') {
    log(`ERROR: firmware ${cfg.firmware} is unsupported; TouchTune targets 74.00.324A only`);
    return {
      action,
      outcome: 'refused',
      dialogTitle: 'TouchTune',
      dialogMessage: `Unsupported firmware: ${cfg.firmware}.\n\nTouchTune supports 74.00.324A only.\nNothing was changed.\n\nKeep the USB for touchtune.log.`,
      logs,
      snapshot: snap,
      opensslSpawns,
      exitCode: 1,
    };
  }

  log(`firmware ${cfg.firmware}; selected profile ${TOUCHTUNE_CONSTANTS.profileId}`);

  // mzd_touchtune_installed check before action dialog
  hash(1);

  if (action === 'cancel') {
    log('cancelled before system changes');
    return {
      action,
      outcome: 'cancelled',
      dialogTitle: 'TOUCHTUNE',
      dialogMessage: 'No changes were made. You can safely remove the USB.',
      logs,
      snapshot: snap,
      opensslSpawns,
      exitCode: 0,
    };
  }

  if (!optimizedMode) hash(1); // redundant entry hash in touch-while-driving.sh

  if (cfg.suiteConf === 'ghost-conflict') {
    log('ERROR: GHOST_TOUCH_LOCK=1 conflicts with TOUCH_WHILE_MOVING=1; disable one in touchtune.conf');
    log('nothing was changed');
    return {
      action,
      outcome: 'refused',
      dialogTitle: 'TouchTune',
      dialogMessage:
        'TouchTune could not complete the requested change.\n\nTouchTune will not restart the CMU.\nKeep the USB and review touchtune.log.',
      logs,
      snapshot: snap,
      opensslSpawns,
      exitCode: 1,
    };
  }
  if (cfg.suiteConf === 'recommended') {
    log(
      'loaded touchtune.conf (touch=1 aa=1 fast_boot=1 early_cp=0 traffic_off=1 weather_off=1 no_css_anim=1 quiet_logs=1 disclaimer=1 cam_warn=1 beeps=0 list_loop=1 ghost_lock=0)',
    );
  }

  if (cfg.oemAaUsb === 'bad-sha') {
    hash(1);
    log('ERROR: oem-aa-mod SHA-256 mismatch (expected=0000... actual=91fa...)');
    log('nothing was changed');
    return {
      action,
      outcome: 'refused',
      dialogTitle: 'TouchTune',
      dialogMessage:
        'TouchTune could not complete the requested change.\n\nTouchTune will not restart the CMU.\nKeep the USB and review touchtune.log.',
      logs,
      snapshot: snap,
      opensslSpawns,
      exitCode: 1,
    };
  }
  if (cfg.oemAaUsb === 'non-elf') {
    hash(1);
    log('ERROR: oem-aa-mod/libpatch-blmjciaapa.so is not a valid ELF shared library');
    log('nothing was changed');
    return {
      action,
      outcome: 'refused',
      dialogTitle: 'TouchTune',
      dialogMessage:
        'TouchTune could not complete the requested change.\n\nTouchTune will not restart the CMU.\nKeep the USB and review touchtune.log.',
      logs,
      snapshot: snap,
      opensslSpawns,
      exitCode: 1,
    };
  }
  if (cfg.oemAaUsb === 'verified' || cfg.oemAaUsb === 'missing-service') {
    hash(1);
    log('verified optional oem-aa-mod companion binary (sha256=91fa...verified)');
  }

  if (snap.commonState === 'corrupt') {
    log(
      `ERROR: Common.js is neither the stock nor the TouchTune file for 74.00.324 (sha256=${snap.commonSha256}); TouchTune only replaces files it recognizes`,
    );
    log('nothing was changed');
    return {
      action,
      outcome: 'refused',
      dialogTitle: 'TouchTune',
      dialogMessage:
        'TouchTune could not complete the requested change.\n\nTouchTune will not restart the CMU.\nKeep the USB and review touchtune.log.',
      logs,
      snapshot: snap,
      opensslSpawns,
      exitCode: 1,
    };
  }

  const entryCommon = snap.commonState;
  log(
    `Common.js is the exact ${entryCommon} file with mode=${snap.fileMode} uid=${snap.fileUid} gid=${snap.fileGid}; replacements will keep these attributes`,
  );

  // Read entry NVRAM keys
  if (!cfg.nvramDirPresent) {
    log('ERROR: NVRAM key directory /sys/class/nvram/nv-config/keys is unavailable; nothing was changed');
    return {
      action,
      outcome: 'refused',
      dialogTitle: 'TouchTune',
      dialogMessage:
        'TouchTune could not complete the requested change.\n\nTouchTune will not restart the CMU.\nKeep the USB and review touchtune.log.',
      logs,
      snapshot: snap,
      opensslSpawns,
      exitCode: 1,
    };
  }

  const resolveEntryNvram = (key: string, val: NvramOption): 'enable' | 'disable' | null => {
    if (val === 'enable' || val === 'disable') return val;
    if (val === 'absent') {
      log(`NVRAM key ${key} does not exist yet; Mazda's setter creates it. Using the factory value enable as the entry state`);
      return 'enable';
    }
    log(`ERROR: NVRAM key ${key} exists but did not read as enable or disable (got 'maybe'); nothing was changed`);
    return null;
  };

  const entryBus = resolveEntryNvram('bus_bcm_speed_restriction', snap.busLive);
  if (!entryBus) {
    return {
      action,
      outcome: 'refused',
      dialogTitle: 'TouchTune',
      dialogMessage:
        'TouchTune could not complete the requested change.\n\nTouchTune will not restart the CMU.\nKeep the USB and review touchtune.log.',
      logs,
      snapshot: snap,
      opensslSpawns,
      exitCode: 1,
    };
  }

  const entryLvds = resolveEntryNvram('lvds_speed_restriction', snap.lvdsLive);
  if (!entryLvds) {
    return {
      action,
      outcome: 'refused',
      dialogTitle: 'TouchTune',
      dialogMessage:
        'TouchTune could not complete the requested change.\n\nTouchTune will not restart the CMU.\nKeep the USB and review touchtune.log.',
      logs,
      snapshot: snap,
      opensslSpawns,
      exitCode: 1,
    };
  }

  // Backup validation or creation
  if (snap.backupState === 'corrupt') {
    hash(1);
    log('ERROR: TouchTune backup is incomplete, corrupt, or belongs to another profile; refusing to continue');
    log('ERROR: a trustworthy TouchTune backup is unavailable; nothing was changed');
    return {
      action,
      outcome: 'refused',
      dialogTitle: 'TouchTune',
      dialogMessage:
        'TouchTune could not complete the requested change.\n\nTouchTune will not restart the CMU.\nKeep the USB and review touchtune.log.',
      logs,
      snapshot: snap,
      opensslSpawns,
      exitCode: 1,
    };
  }

  if (snap.backupState === 'none') {
    if (cfg.fault === 'backup-write-failure') {
      log('ERROR: could not build the private backup');
      log('ERROR: a trustworthy TouchTune backup is unavailable; nothing was changed');
      return {
        action,
        outcome: 'refused',
        dialogTitle: 'TouchTune',
        dialogMessage:
          'TouchTune could not complete the requested change.\n\nTouchTune will not restart the CMU.\nKeep the USB and review touchtune.log.',
        logs,
        snapshot: snap,
        opensslSpawns,
        exitCode: 1,
      };
    }

    hash(optimizedMode ? 2 : 6); // populate + pending validate + published validate
    snap.backupState = 'valid';
    if (entryCommon === 'patched') {
      snap.backupBaseline = 'factory-fallback';
      snap.backupBus = 'enable';
      snap.backupLvds = 'enable';
    } else {
      snap.backupBaseline = 'entry';
      snap.backupBus = entryBus;
      snap.backupLvds = entryLvds;
    }
    log(`created write-once TouchTune backup for profile ${TOUCHTUNE_CONSTANTS.profileId}`);
  } else {
    hash(2);
    log('validated existing write-once TouchTune backup');
  }

  const wantedCommon: 'stock' | 'patched' = action === 'install' ? 'patched' : 'stock';
  const wantedBus: 'enable' | 'disable' = action === 'install' ? 'disable' : (snap.backupBus ?? 'enable');
  const wantedLvds: 'enable' | 'disable' = action === 'install' ? 'disable' : (snap.backupLvds ?? 'enable');

  // Prepare mutation
  log('remounting root read-write');
  snap.rootMount = 'rw';
  snap.watchdogDisabled = 1;

  // Stage candidate if needed
  if (entryCommon !== wantedCommon) {
    if (!optimizedMode) hash(2); // redundant mzd_validate_backup inside mzd_stage_common

    if (cfg.fault === 'common-write-failure') {
      log('ERROR: could not prepare a complete Common.js replacement; managed state was not changed');
      log('remounting root read-only');
      snap.rootMount = 'ro';
      log('re-enabling watchdog');
      snap.watchdogDisabled = 0;
      return {
        action,
        outcome: 'refused',
        dialogTitle: 'TouchTune',
        dialogMessage:
          'TouchTune could not complete the requested change.\n\nTouchTune will not restart the CMU.\nKeep the USB and review touchtune.log.',
        logs,
        snapshot: snap,
        opensslSpawns,
        exitCode: 1,
      };
    }

    hash(1); // validate staged candidate
    if (cfg.fault === 'truncate-common-candidate') {
      log(
        `ERROR: staged Common.js failed validation; wanted exact ${wantedCommon} content with mode=${snap.fileMode} uid=${snap.fileUid} gid=${snap.fileGid}, got bytes=20`,
      );
      log('remounting root read-only');
      snap.rootMount = 'ro';
      log('re-enabling watchdog');
      snap.watchdogDisabled = 0;
      return {
        action,
        outcome: 'refused',
        dialogTitle: 'TouchTune',
        dialogMessage:
          'TouchTune could not complete the requested change.\n\nTouchTune will not restart the CMU.\nKeep the USB and review touchtune.log.',
        logs,
        snapshot: snap,
        opensslSpawns,
        exitCode: 1,
      };
    }

    if (cfg.fault === 'common-fsync-failure') {
      log('ERROR: could not prepare a complete Common.js replacement; managed state was not changed');
      log('remounting root read-only');
      snap.rootMount = 'ro';
      log('re-enabling watchdog');
      snap.watchdogDisabled = 0;
      return {
        action,
        outcome: 'refused',
        dialogTitle: 'TouchTune',
        dialogMessage:
          'TouchTune could not complete the requested change.\n\nTouchTune will not restart the CMU.\nKeep the USB and review touchtune.log.',
        logs,
        snapshot: snap,
        opensslSpawns,
        exitCode: 1,
      };
    }
  }

  // Preflight TOCTOU check
  if (action === 'install' && cfg.oemAaUsb === 'missing-service') {
    log('ERROR: could not safely update <service name="jciAAPA"> in /jci/sm/sm.conf');
    log('ERROR: could not stage updated sm.conf for oem-aa-mod; managed state was not changed');
    log('remounting root read-only');
    snap.rootMount = 'ro';
    log('re-enabling watchdog');
    snap.watchdogDisabled = 0;
    return {
      action,
      outcome: 'refused',
      dialogTitle: 'TouchTune',
      dialogMessage:
        'TouchTune could not complete the requested change.\n\nTouchTune will not restart the CMU.\nKeep the USB and review touchtune.log.',
      logs,
      snapshot: snap,
      opensslSpawns,
      exitCode: 1,
    };
  }
  if (action === 'install' && cfg.oemAaUsb === 'verified') {
    hash(2);
    log('created write-once TouchTune sm.conf backup');
  }

  hash(1);

  // Transaction active: commit NVRAM first
  let txFailed = false;
  let exitCode = 0;

  if (cfg.fault === 'nvram-setter-failure') {
    snap.busLive = wantedBus;
    snap.busPersisted = wantedBus;
    log(`verified NVRAM bus_bcm_speed_restriction=${wantedBus}`);
    log(`ERROR: NVRAM setter failed for lvds_speed_restriction=${wantedLvds}`);
    txFailed = true;
  } else if (cfg.fault === 'nvram-readback-mismatch') {
    snap.busLive = wantedBus;
    snap.busPersisted = wantedBus;
    log(`verified NVRAM bus_bcm_speed_restriction=${wantedBus}`);
    log(
      `ERROR: NVRAM readback mismatch for lvds_speed_restriction (wanted ${wantedLvds}, got ${entryLvds})`,
    );
    txFailed = true;
  } else {
    snap.busLive = wantedBus;
    snap.busPersisted = wantedBus;
    snap.lvdsLive = wantedLvds;
    snap.lvdsPersisted = wantedLvds;
    log(`verified NVRAM bus_bcm_speed_restriction=${wantedBus}`);
    log(`verified NVRAM lvds_speed_restriction=${wantedLvds}`);
  }

  if (!txFailed && entryCommon !== wantedCommon) {
    if (cfg.fault === 'interrupt-before-common-rename') {
      log('TEST: simulated interruption at interrupt-before-common-rename');
      txFailed = true;
      exitCode = 97;
    } else if (cfg.fault === 'signal-TERM') {
      log('received SIGTERM; rolling back active transaction');
      txFailed = true;
      exitCode = 143;
    } else {
      // Publish atomically
      snap.commonState = wantedCommon;
      snap.commonBytes =
        wantedCommon === 'patched'
          ? TOUCHTUNE_CONSTANTS.patchedCommonBytes
          : TOUCHTUNE_CONSTANTS.stockCommonBytes;
      snap.commonSha256 =
        wantedCommon === 'patched'
          ? TOUCHTUNE_CONSTANTS.patchedCommonSha256
          : TOUCHTUNE_CONSTANTS.stockCommonSha256;

      if (cfg.fault === 'interrupt-after-common-rename') {
        log('TEST: simulated interruption at interrupt-after-common-rename');
        txFailed = true;
        exitCode = 97;
      } else if (cfg.fault === 'corrupt-common-after-rename') {
        hash(1);
        log(
          `ERROR: published Common.js failed readback validation; wanted exact ${wantedCommon} content with mode=${snap.fileMode} uid=${snap.fileUid} gid=${snap.fileGid}, got corrupt readback`,
        );
        txFailed = true;
      } else {
        hash(1);
        log(`published and read back exact ${wantedCommon} Common.js`);
        if (!optimizedMode) hash(1); // redundant check in touch-while-driving.sh:118
      }
    }
  }

  if (txFailed) {
    log('ERROR: transaction verification failed');
    log('rolling back to the verified entry state');
    snap.commonState = entryCommon;
    snap.commonBytes =
      entryCommon === 'patched'
        ? TOUCHTUNE_CONSTANTS.patchedCommonBytes
        : TOUCHTUNE_CONSTANTS.stockCommonBytes;
    snap.commonSha256 =
      entryCommon === 'patched'
        ? TOUCHTUNE_CONSTANTS.patchedCommonSha256
        : TOUCHTUNE_CONSTANTS.stockCommonSha256;
    snap.busLive = entryBus;
    snap.busPersisted = entryBus;
    snap.lvdsLive = entryLvds;
    snap.lvdsPersisted = entryLvds;
    hash(2);
    log(`published and read back exact ${entryCommon} Common.js`);
    log(`verified NVRAM bus_bcm_speed_restriction=${entryBus}`);
    log(`verified NVRAM lvds_speed_restriction=${entryLvds}`);
    log('rollback verified');
    log('remounting root read-only');
    snap.rootMount = 'ro';
    log('re-enabling watchdog');
    snap.watchdogDisabled = 0;
    log('installation transaction failed; not restarting');
    return {
      action,
      outcome: 'rolled_back',
      dialogTitle: 'TouchTune',
      dialogMessage:
        'TouchTune could not complete the requested change.\n\nTouchTune will not restart the CMU.\nKeep the USB and review touchtune.log.',
      logs,
      snapshot: snap,
      opensslSpawns,
      exitCode: exitCode || 1,
    };
  }

  if (!txFailed && action === 'install' && cfg.oemAaUsb === 'verified') {
    hash(1);
    snap.oemAaShimInstalled = true;
    snap.smConfHasPreload = true;
    log('published and verified oem-aa-mod shim at /data_persist/oem-aa-mod/libpatch-blmjciaapa.so');
    log('published updated /jci/sm/sm.conf');
  }
  if (!txFailed && action === 'uninstall' && cfg.oemAaUsb === 'verified') {
    snap.smConfHasPreload = false;
    snap.oemAaShimInstalled = false;
    log('published updated /jci/sm/sm.conf');
    log('removed oem-aa-mod shim /data_persist/oem-aa-mod/libpatch-blmjciaapa.so');
  }

  const disabledServiceList = [
    'CD',
    'DVD',
    'TV',
    'SiriusXM',
    'Stitcher',
    'Aha',
    'Pandora',
    'Traffic',
    'Weather',
  ];
  const appliedList: string[] = [];

  if (!txFailed && action === 'install' && cfg.suiteConf === 'recommended') {
    hash(cfg.smWcpPresent ? 16 : 14);
    snap.servicesDisabled = disabledServiceList;
    snap.cssTransitionsDisabled = true;
    snap.verboseLogsDisabled = true;
    snap.cameraAlertRemoved = true;
    snap.disclaimerMs = 100;
    appliedList.push(
      'sm_conf_suite',
      'systemApp',
      'list2',
      'camera_warning',
      'camera_png_SafetyText_US_English.png',
    );
    log('created write-once TouchTune backup for /jci/gui/apps/system/js/systemApp.js');
    log('created write-once TouchTune backup for /jci/gui/common/controls/List2/js/List2Ctrl.js');
    log('created write-once TouchTune backup for /jci/gui/apps/backupparking/js/backupparkingAppDict_en_US.js');
    log('created write-once TouchTune backup for /jci/nativegui/images/SafetyText_US_English.png');
    if (cfg.smWcpPresent) {
      snap.smWcpPatched = true;
      appliedList.push('sm_wcp_conf_suite');
      log('created write-once TouchTune backup for /jci/sm/sm_WCP.conf');
    }
    log('created write-once TouchTune backup for /jci/gui/common/css/common.css');
    log('created write-once TouchTune backup for /jci/gui/framework/js/framework.js');
    log('created write-once TouchTune backup for /jci/scripts/start_logger.sh');
    appliedList.push('ui_transitions_common_css', 'verbose_logs_framework', 'verbose_logs_script');
    log('published updated /jci/gui/apps/system/js/systemApp.js (disclaimer 3500 -> 100 ms)');
    log('published updated /jci/gui/common/controls/List2/js/List2Ctrl.js');
    log('published updated /jci/gui/apps/backupparking/js/backupparkingAppDict_en_US.js');
    log('replaced backup camera safety overlay with transparent PNG: /jci/nativegui/images/SafetyText_US_English.png');
    if (cfg.smWcpPresent) {
      log('published updated /jci/sm/sm_WCP.conf (disabled CD, DVD, TV, SiriusXM, Stitcher, Aha, Pandora, Traffic, Weather)');
    }
    log('published updated /jci/gui/common/css/common.css (CSS transitions zeroed to 0ms !important)');
    log('published updated /jci/gui/framework/js/framework.js (logLevel="error", debugMode=false)');
    log('published updated /jci/scripts/start_logger.sh (LOG_LEVEL=ERROR, VERBOSE=0)');
    snap.suiteAppliedCount = appliedList.length;
  }
  if (!txFailed && action === 'uninstall' && cfg.suiteConf === 'recommended') {
    snap.suiteAppliedCount = 0;
    snap.smWcpPatched = false;
    snap.servicesDisabled = [];
    snap.cssTransitionsDisabled = false;
    snap.verboseLogsDisabled = false;
    snap.cameraAlertRemoved = false;
    snap.disclaimerMs = 3500;
    log('restored verified backup for /jci/gui/apps/system/js/systemApp.js');
    log('restored verified backup for /jci/gui/common/controls/List2/js/List2Ctrl.js');
    log('restored verified backup for /jci/gui/apps/backupparking/js/backupparkingAppDict_en_US.js');
    log('restored verified backup for /jci/nativegui/images/SafetyText_US_English.png');
    if (cfg.smWcpPresent) {
      log('restored verified backup for /jci/sm/sm_WCP.conf');
    }
    log('restored verified backup for /jci/gui/common/css/common.css');
    log('restored verified backup for /jci/gui/framework/js/framework.js');
    log('restored verified backup for /jci/scripts/start_logger.sh');
  }

  log(
    `transaction complete: Common.js=${wantedCommon}, NVRAM=${wantedBus}/${wantedLvds}, oem-aa-mod=${cfg.oemAaUsb === 'verified' ? action : 'none'}, suite_applied=${appliedList.length > 0 ? appliedList.join(',') : 'none'}, suite_skipped=none`,
  );

  // Finalize
  let finalizeFailed = false;
  if (cfg.fault === 'cleanup-mount-failure') {
    log('remounting root read-only');
    log('ERROR: could not remount root read-only');
    finalizeFailed = true;
  } else {
    log('remounting root read-only');
    snap.rootMount = 'ro';
  }

  if (cfg.fault === 'cleanup-watchdog-failure') {
    log('re-enabling watchdog');
    log('ERROR: could not verify watchdog re-enable');
    finalizeFailed = true;
  } else {
    log('re-enabling watchdog');
    snap.watchdogDisabled = 0;
  }

  if (finalizeFailed) {
    log('final safety checks failed; not restarting');
    return {
      action,
      outcome: 'failed_incomplete',
      dialogTitle: 'TouchTune',
      dialogMessage:
        'TouchTune could not verify the final CMU state.\n\nTouchTune will not restart the CMU.\nKeep the USB and review touchtune.log.',
      logs,
      snapshot: snap,
      opensslSpawns,
      exitCode: 1,
    };
  }

  snap.rebootRequested = true;
  if (action === 'uninstall') {
    log('TouchTune removal verified; requesting Mazda SafeReboot');
    log('Mazda SafeReboot accepted');
    return {
      action,
      outcome: 'success',
      dialogTitle: 'TouchTune',
      dialogMessage: 'TouchTune was removed and verified.\n\nRemove the USB. Restarting...',
      logs,
      snapshot: snap,
      opensslSpawns,
      exitCode: 0,
    };
  }

  log('TouchTune installation verified; requesting Mazda SafeReboot');
  log('Mazda SafeReboot accepted');
  return {
    action,
    outcome: 'success',
    dialogTitle: 'TouchTune',
    dialogMessage: 'TouchTune was installed and verified.\n\nRemove the USB. Restarting...',
    logs,
    snapshot: snap,
    opensslSpawns,
    exitCode: 0,
  };
}
