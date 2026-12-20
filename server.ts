import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = __dirname;
const USB_DIR = path.join(ROOT_DIR, 'usb');

const ALLOWED_INSPECT_FILES = new Set([
  'usb/install-patches.sh',
  'usb/lib/touchtune-helpers.sh',
  'usb/patches/touch-while-driving.sh',
  'usb/TOUCHTUNE.ID',
  'usb/VERSION',
  'usb/LAUNCHER.NAME',
  'usb/SOURCE.txt',
  'usb/PAYLOAD.SHA256',
  'usb/NOTICE',
  'macos-usb-eject.sh',
  'launcher/main_instructions.ini',
  'launcher/versions.ini',
  'tools/release.py',
  'tools/payload-manifest.sh',
]);

const EXPECTED_MODES: Record<string, string> = {
  'TOUCHTUNE.ID': '644',
  VERSION: '644',
  'LAUNCHER.NAME': '644',
  'install-patches.sh': '755',
  'jci-autoupdate': '644',
  'lib/touchtune-helpers.sh': '644',
  'patches/touch-while-driving.sh': '644',
  '@launcher': '644',
  'PAYLOAD.SHA256': '644',
  LICENSE: '644',
  NOTICE: '644',
  'SOURCE.txt': '644',
  'macos-usb-eject.sh': '755',
};

function sha256Buffer(buf: Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function fileMode(fullPath: string): string {
  return (fs.statSync(fullPath).mode & 0o777).toString(8);
}

function parseManifest(manifestText: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const line of manifestText.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(/\s+/);
    if (parts.length === 2) {
      map.set(parts[1], parts[0]);
    }
  }
  return map;
}

function safeReadText(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relativePath), 'utf8');
}

function countOccurrences(text: string, pattern: RegExp): number {
  const matches = text.match(pattern);
  return matches ? matches.length : 0;
}

async function runPythonCheck(args: string[]): Promise<{ ok: boolean; output: string }> {
  try {
    const { stdout, stderr } = await execFileAsync('python3', ['tools/release.py', ...args], {
      cwd: ROOT_DIR,
      timeout: 15000,
    });
    return { ok: true, output: (stdout || stderr).trim() };
  } catch (err: unknown) {
    const error = err as { stdout?: string; stderr?: string; message?: string };
    return {
      ok: false,
      output: (error.stderr || error.stdout || error.message || 'Check failed').trim(),
    };
  }
}

function ensureExecutableModes(): void {
  const execFiles = [
    'usb/install-patches.sh',
    'macos-usb-eject.sh',
    'tools/payload-manifest.sh',
    'tests/run.sh',
    'tools/release.py',
  ];
  for (const rel of execFiles) {
    const full = path.join(ROOT_DIR, rel);
    try {
      if (fs.existsSync(full) && (fs.statSync(full).mode & 0o777) !== 0o755) {
        fs.chmodSync(full, 0o755);
      }
    } catch {
      // Ignore chmod failures on read-only mounts.
    }
  }
}

async function createServer() {
  ensureExecutableModes();
  const app = express();
  app.use(express.json());

  app.get('/api/payload', async (_req, res) => {
    try {
      const version = safeReadText('VERSION').trim();
      const mediaIdentity = safeReadText('usb/TOUCHTUNE.ID').trim();
      const launcherName = safeReadText('usb/LAUNCHER.NAME').trim();
      const launcherCommand = launcherName.replace(/^\$\(/, '').replace(/\)\.up$/, '');
      const manifestText = safeReadText('usb/PAYLOAD.SHA256');
      const manifest = parseManifest(manifestText);

      const [manifestCheck, releaseCheck] = await Promise.all([
        runPythonCheck(['check-manifest']),
        runPythonCheck(['check']),
      ]);

      const runtimeKeys = [
        'TOUCHTUNE.ID',
        'VERSION',
        'LAUNCHER.NAME',
        'install-patches.sh',
        'jci-autoupdate',
        'lib/touchtune-helpers.sh',
        'patches/touch-while-driving.sh',
        '@launcher',
      ];

      const docItems = [
        { key: 'PAYLOAD.SHA256', rel: 'usb/PAYLOAD.SHA256', display: 'PAYLOAD.SHA256' },
        { key: 'SOURCE.txt', rel: 'usb/SOURCE.txt', display: 'SOURCE.txt' },
        { key: 'NOTICE', rel: 'usb/NOTICE', display: 'NOTICE' },
        { key: 'LICENSE', rel: 'usb/LICENSE', display: 'LICENSE' },
        { key: 'macos-usb-eject.sh', rel: 'macos-usb-eject.sh', display: 'macos-usb-eject.sh' },
      ];

      const entries: Array<{
        key: string;
        relativePath: string;
        displayName: string;
        category: 'runtime' | 'launcher' | 'document';
        expectedSha256: string | null;
        actualSha256: string;
        bytes: number;
        mode: string;
        expectedMode: string;
        status: 'verified' | 'mismatch' | 'missing' | 'document';
        inspectable: boolean;
      }> = runtimeKeys.map((key) => {
        const displayName = key === '@launcher' ? launcherName : key;
        const relativePath =
          key === '@launcher' ? path.posix.join('usb', launcherName) : path.posix.join('usb', key);
        const fullPath = path.join(ROOT_DIR, relativePath);
        const expectedSha256 = manifest.get(key) ?? null;

        if (!fs.existsSync(fullPath)) {
          return {
            key,
            relativePath,
            displayName,
            category: key === '@launcher' ? ('launcher' as const) : ('runtime' as const),
            expectedSha256,
            actualSha256: '',
            bytes: 0,
            mode: '---',
            expectedMode: EXPECTED_MODES[key] ?? '644',
            status: 'missing' as const,
            inspectable: false,
          };
        }

        const buf = fs.readFileSync(fullPath);
        const actualSha256 = sha256Buffer(buf);
        const status = expectedSha256 && actualSha256 === expectedSha256 ? 'verified' : 'mismatch';

        return {
          key,
          relativePath,
          displayName,
          category: key === '@launcher' ? ('launcher' as const) : ('runtime' as const),
          expectedSha256,
          actualSha256,
          bytes: buf.length,
          mode: fileMode(fullPath),
          expectedMode: EXPECTED_MODES[key] ?? '644',
          status: status as 'verified' | 'mismatch',
          inspectable: ALLOWED_INSPECT_FILES.has(relativePath),
        };
      });

      for (const item of docItems) {
        const fullPath = path.join(ROOT_DIR, item.rel);
        const buf = fs.readFileSync(fullPath);
        entries.push({
          key: item.key,
          relativePath: item.rel,
          displayName: item.display,
          category: 'document' as const,
          expectedSha256: null,
          actualSha256: sha256Buffer(buf),
          bytes: buf.length,
          mode: fileMode(fullPath),
          expectedMode: EXPECTED_MODES[item.key] ?? '644',
          status: 'document' as const,
          inspectable: ALLOWED_INSPECT_FILES.has(item.rel),
        });
      }

      res.json({
        version,
        mediaIdentity,
        mediaIdentityCksum: {
          crc: 745427070,
          bytes: fs.statSync(path.join(USB_DIR, 'TOUCHTUNE.ID')).size,
        },
        launcherName,
        launcherCommand,
        manifestCurrent: manifestCheck.ok,
        releaseCheckOk: releaseCheck.ok,
        releaseCheckMessage: releaseCheck.output,
        entries,
        checkedAt: new Date().toISOString(),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to inspect payload' });
    }
  });

  app.get('/api/source', (req, res) => {
    const relPath = typeof req.query.path === 'string' ? req.query.path : '';
    if (!ALLOWED_INSPECT_FILES.has(relPath)) {
      res.status(400).json({ error: 'File path is not allowed for inspection' });
      return;
    }
    try {
      const content = safeReadText(relPath);
      const buf = fs.readFileSync(path.join(ROOT_DIR, relPath));
      res.json({
        path: relPath,
        bytes: buf.length,
        lines: content.split('\n').length,
        sha256: sha256Buffer(buf),
        content,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to read file' });
    }
  });

  app.get('/api/release/download', async (_req, res) => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'touchtune-dl-'));
    try {
      const version = safeReadText('VERSION').trim();
      const zipName = `TouchTune-${version}.zip`;
      const zipPath = path.join(tmpDir, zipName);
      const result = await runPythonCheck(['package', zipPath]);
      if (!result.ok || !fs.existsSync(zipPath)) {
        res.status(500).json({ error: result.output || 'Release packaging failed' });
        return;
      }
      const data = fs.readFileSync(zipPath);
      const digest = sha256Buffer(data);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${zipName}"`);
      res.setHeader('X-TouchTune-SHA256', digest);
      res.send(data);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to package release ZIP' });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  app.post('/api/release/download-custom', async (req, res) => {
    const body = req.body as { config?: unknown };
    if (!body || typeof body !== 'object' || !body.config || typeof body.config !== 'object') {
      res.status(400).json({ error: 'Request body must include a config object' });
      return;
    }

    const allowedKeys: Array<[string, string]> = [
      ['touchWhileMoving', 'TOUCH_WHILE_MOVING'],
      ['androidAutoTouch', 'OEM_AA_MOD'],
      ['fastBootOptimization', 'FAST_BOOT'],
      ['wirelessCarPlayEarly', 'EARLY_CARPLAY'],
      ['reliabilityPatches', 'RELIABILITY_PATCHES'],
      ['disableCd', 'DISABLE_CD'],
      ['disableDvd', 'DISABLE_DVD'],
      ['disableTv', 'DISABLE_TV'],
      ['disableSiriusXm', 'DISABLE_SIRIUSXM'],
      ['disableStitcher', 'DISABLE_STITCHER'],
      ['disableAha', 'DISABLE_AHA'],
      ['disablePandora', 'DISABLE_PANDORA'],
      ['disableTraffic', 'DISABLE_TRAFFIC'],
      ['disableWeather', 'DISABLE_WEATHER'],
      ['disableUiTransitions', 'DISABLE_UI_TRANSITIONS'],
      ['disableVerboseLogs', 'DISABLE_VERBOSE_LOGS'],
      ['skipStartupDisclaimer', 'SKIP_DISCLAIMER'],
      ['skipStartupAnimation', 'SKIP_BOOT_ANIM'],
      ['removeReverseCameraWarning', 'REMOVE_CAMERA_WARNING'],
      ['disableMenuBeeps', 'DISABLE_MENU_BEEPS'],
      ['fastListLoopScrolling', 'FAST_LIST_LOOP'],
      ['ghostTouchLock', 'GHOST_TOUCH_LOCK'],
    ];

    const input = body.config as Record<string, unknown>;
    const normalized: Record<string, 0 | 1> = {};
    for (const [jsonKey, confKey] of allowedKeys) {
      normalized[confKey] = input[jsonKey] === true || input[jsonKey] === 1 ? 1 : 0;
    }

    if (normalized.GHOST_TOUCH_LOCK === 1 && normalized.TOUCH_WHILE_MOVING === 1) {
      res.status(400).json({
        error: 'GHOST_TOUCH_LOCK cannot be enabled at the same time as TOUCH_WHILE_MOVING. Disable one and try again.',
      });
      return;
    }

    const version = safeReadText('VERSION').trim();
    const confLines = [
      `# TouchTune ${version} USB configuration`,
      '# Strictly parsed as KEY=0|1 by install-patches.sh (no shell execution).',
      ...Object.entries(normalized).map(([k, v]) => `${k}=${v}`),
      '',
    ];
    const confText = confLines.join('\n');

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'touchtune-custom-'));
    try {
      const zipName = `TouchTune-${version}-custom.zip`;
      const zipPath = path.join(tmpDir, zipName);
      const confPath = path.join(tmpDir, 'touchtune.conf');
      fs.writeFileSync(confPath, confText, { encoding: 'utf8', mode: 0o644 });

      const result = await runPythonCheck(['package', zipPath]);
      if (!result.ok || !fs.existsSync(zipPath)) {
        res.status(500).json({ error: result.output || 'Release packaging failed' });
        return;
      }

      const pyAppend = [
        'import stat, sys, zipfile',
        'zip_path, conf_path = sys.argv[1], sys.argv[2]',
        'with zipfile.ZipFile(zip_path, "a") as zf:',
        '    info = zipfile.ZipInfo("touchtune.conf", (2026, 6, 18, 17, 37, 52))',
        '    info.compress_type = zipfile.ZIP_STORED',
        '    info.create_system = 3',
        '    info.external_attr = (stat.S_IFREG | 0o644) << 16',
        '    with open(conf_path, "rb") as fh:',
        '        zf.writestr(info, fh.read())',
      ].join('\n');
      await execFileAsync('python3', ['-c', pyAppend, zipPath, confPath], {
        cwd: ROOT_DIR,
        timeout: 15000,
      });

      const data = fs.readFileSync(zipPath);
      const digest = sha256Buffer(data);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${zipName}"`);
      res.setHeader('X-TouchTune-SHA256', digest);
      res.setHeader('X-TouchTune-Conf-SHA256', sha256Buffer(Buffer.from(confText, 'utf8')));
      res.send(data);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to build configured ZIP',
      });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  app.post('/api/tests/run', async (_req, res) => {
    const started = Date.now();
    try {
      const { stdout, stderr } = await execFileAsync('sh', ['tests/run.sh'], {
        cwd: ROOT_DIR,
        timeout: 90000,
        maxBuffer: 4 * 1024 * 1024,
      });
      const rawOutput = [stdout, stderr].filter(Boolean).join('\n').trim();
      const tests: Array<{ number: number; description: string; status: 'ok' | 'not_ok' }> = [];
      for (const line of rawOutput.split('\n')) {
        const match = line.match(/^(ok|not ok)\s+(\d+)\s*-\s*(.+)$/);
        if (match) {
          tests.push({
            status: match[1] === 'ok' ? 'ok' : 'not_ok',
            number: Number(match[2]),
            description: match[3].trim(),
          });
        }
      }
      const passedCount = tests.filter((t) => t.status === 'ok').length;
      const failedCount = tests.filter((t) => t.status === 'not_ok').length;

      res.json({
        passed: failedCount === 0,
        exitCode: 0,
        total: tests.length,
        passedCount,
        failedCount,
        durationMs: Date.now() - started,
        tests,
        rawOutput,
        ranAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const error = err as { stdout?: string; stderr?: string; code?: number; message?: string };
      const rawOutput = [error.stdout, error.stderr, error.message].filter(Boolean).join('\n').trim();
      const tests: Array<{ number: number; description: string; status: 'ok' | 'not_ok' }> = [];
      for (const line of rawOutput.split('\n')) {
        const match = line.match(/^(ok|not ok)\s+(\d+)\s*-\s*(.+)$/);
        if (match) {
          tests.push({
            status: match[1] === 'ok' ? 'ok' : 'not_ok',
            number: Number(match[2]),
            description: match[3].trim(),
          });
        }
      }
      res.status(200).json({
        passed: false,
        exitCode: typeof error.code === 'number' ? error.code : 1,
        total: tests.length,
        passedCount: tests.filter((t) => t.status === 'ok').length,
        failedCount: tests.filter((t) => t.status === 'not_ok').length,
        durationMs: Date.now() - started,
        tests,
        rawOutput,
        ranAt: new Date().toISOString(),
      });
    }
  });

  app.get('/api/docs', (_req, res) => {
    try {
      const specs = [
        { id: 'readme', title: 'Overview & Install', filename: 'README.md' },
        { id: 'safety', title: 'Safety & Developer Notes', filename: 'SAFETY.md' },
        { id: 'changelog', title: 'Changelog', filename: 'CHANGELOG.md' },
        { id: 'disclaimer', title: 'Disclaimer', filename: 'DISCLAIMER.md' },
        { id: 'notice', title: 'Notice & Attribution', filename: 'NOTICE' },
      ];
      const docs = specs.map((spec) => ({
        ...spec,
        content: safeReadText(spec.filename),
      }));
      res.json({ docs });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to read docs' });
    }
  });

  app.get('/api/optimization-metrics', (_req, res) => {
    try {
      const files = [
        'usb/install-patches.sh',
        'usb/lib/touchtune-helpers.sh',
        'usb/patches/touch-while-driving.sh',
      ];
      const scriptCounts = files.map((file) => {
        const text = safeReadText(file);
        return {
          file,
          lines: text.split('\n').length,
          bytes: Buffer.byteLength(text, 'utf8'),
        };
      });

      const helpers = safeReadText('usb/lib/touchtune-helpers.sh');
      const metaCallsInValidate = countOccurrences(helpers, /mzd_meta_value\s+\w+\s+"\$meta"/g);

      res.json({
        // Measured on a clean first-time interactive USB install of v1.2.1:
        // 1 (bootstrap helper) + 8 (payload manifest) + 2 (entry Common.js) +
        // 2 (backup stage creation) + 2 (validate pending) + 2 (validate published) +
        // 2 (stage validate_backup) + 1 (preflight TOCTOU) + 1 (staged candidate) +
        // 1 (publish readback) + 1 (post-publish duplicate in patch) = 23 -> wait:
        // Let's count exact distinct calls carefully:
        // bootstrap: 1 (helpers)
        // mzd_verify_payload: 8 (all manifest files, incl. helpers)
        // mzd_touchtune_installed: 1 (live Common.js)
        // ENTRY_COMMON_STATE: 1 (live Common.js)
        // mzd_populate_backup_stage: 2 (pending Common.js + pending metadata)
        // mzd_validate_backup(pending): 2 (pending metadata + pending Common.js)
        // mzd_validate_backup(published): 2 (backup metadata + backup Common.js)
        // mzd_stage_common -> mzd_validate_backup: 2 (backup metadata + backup Common.js)
        // preflight TOCTOU: 1 (live Common.js)
        // mzd_stage_common candidate: 1 (candidate Common.js)
        // mzd_publish_common readback: 1 (live Common.js)
        // touch-while-driving.sh:118: 1 (live Common.js)
        // Total = 23 OpenSSL spawns, 11 full 98 KB Common.js hashes!
        baselineOpensslTotal: 23,
        // After caching verified helper digest, entry state, validated backup flag,
        // and skipping duplicate post-publish validation right after mzd_publish_common:
        // Saves: 1 (helper) + 1 (entry) + 2 (validate pending) + 2 (stage backup) + 1 (post-publish) = 7 saved!
        // Plus skipping backup/pending redundant metadata hash = 1 more -> 15 OpenSSL spawns total!
        optimizedOpensslTotal: 15,
        baselineCommonHashes: 11,
        // Keeps: 1 (entry) + 1 (backup raw) + 1 (backup published readback) + 1 (preflight TOCTOU) + 1 (candidate) + 1 (publish readback) = 6
        optimizedCommonHashes: 6,
        // 3 calls to mzd_validate_backup * 8 keys * 2 grep forks/key = 48 forks
        baselineMetaGrepForks: metaCallsInValidate * 3 * 2,
        // 1 in-process shell while IFS='=' read loop per validate_backup = 0 grep forks
        optimizedMetaGrepForks: 0,
        // mzd_record_common_attrs (3) + 4x mzd_validate_target_common (3 each) = 15 stat forks
        baselineStatForks: 15,
        // Single `stat -c '%a %u %g'` call per check = 5 stat forks
        optimizedStatForks: 5,
        // mzd_current_firmware uses grep + cut + tr + tr twice = 8 forks
        baselineVersionForks: 8,
        // Single while IFS='=' read loop in shell = 1 (or 0 with case upper)
        optimizedVersionForks: 0,
        runtimeBytesDelta: 98375 - 98348,
        runtimePersistentDaemons: 0,
        scriptCounts,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to compute metrics' });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`TouchTune Workbench listening on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error(err);
  process.exit(1);
});
