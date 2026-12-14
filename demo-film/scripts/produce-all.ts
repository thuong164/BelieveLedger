#!/usr/bin/env node
/**
 * Full light-theme master: HKD + Bank + Tax -> demo-film/public/
 *
 * Usage:
 *   DEMO_BASE_URL=http://127.0.0.1:5173 pnpm --filter demo-film produce:all
 *
 * Set FORCE_RECAPTURE=1 (default) to re-shot all reels.
 * Set FORCE_RECAPTURE=0 to reuse existing CFR files when present.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'out');
const publicDir = path.join(root, 'public');

const HKD_CFR = path.join(outDir, 'raw-cfr-60fps.mp4');
const HKD_FINAL = path.join(outDir, 'believeledger-hkd-demo-1080p60.mp4');
const BANK_FINAL = path.join(outDir, 'believeledger-bank-demo-1080p60.mp4');
const TAX_FINAL = path.join(outDir, 'believeledger-tax-demo-1080p60.mp4');
const MASTER_OUT = path.join(outDir, 'believeledger-final-hkd-bank-tax-1080p60.mp4');
const MASTER_PUBLIC = path.join(publicDir, 'believeledger-final-hkd-bank-tax-1080p60.mp4');

const forceRecapture = (process.env.FORCE_RECAPTURE ?? '1') !== '0';

function fail(message: string, code = 1): never {
  console.error(`[produce-all] ${message}`);
  process.exit(code);
}

function runCapture(spec: string): void {
  console.log(`[produce-all] Playwright capture (light theme): ${spec}`);
  const res = spawnSync(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['playwright', 'test', spec, '--config=playwright.config.ts'],
    { cwd: root, stdio: 'inherit', env: process.env, shell: true },
  );
  if (res.status !== 0) {
    fail(`capture failed: ${spec}`, res.status ?? 1);
  }
}

function resolveRawWebm(dir: string): string {
  const named = path.join(dir, 'raw-capture.webm');
  if (fs.existsSync(named)) return named;
  if (!fs.existsSync(dir)) fail(`missing capture directory ${dir}`);
  const fallback = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.webm'))
    .map((f) => path.join(dir, f))
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
  if (!fallback) fail(`no .webm produced in ${dir}`);
  fs.copyFileSync(fallback, named);
  return named;
}

function transcodeCfr(rawWebm: string, cfrMp4: string): void {
  console.log(`[produce-all] FFmpeg CFR 60fps -> ${path.relative(root, cfrMp4)}`);
  const res = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      rawWebm,
      '-r',
      '60',
      '-vsync',
      'cfr',
      '-c:v',
      'libx264',
      '-preset',
      'slow',
      '-crf',
      '17',
      '-pix_fmt',
      'yuv420p',
      cfrMp4,
    ],
    { stdio: 'inherit', shell: true },
  );
  if (res.status !== 0) {
    fail('ffmpeg CFR transcode failed', res.status ?? 1);
  }
}

function produceReel(
  spec: string,
  reelDir: string,
  cfrName: string,
  finalMp4: string,
  force: boolean,
): void {
  const cfrMp4 = path.join(reelDir, cfrName);
  if (!force && fs.existsSync(cfrMp4)) {
    console.log(`[produce-all] reuse ${path.relative(root, cfrMp4)}`);
    fs.copyFileSync(cfrMp4, finalMp4);
    return;
  }
  runCapture(spec);
  transcodeCfr(resolveRawWebm(reelDir), cfrMp4);
  fs.copyFileSync(cfrMp4, finalMp4);
  console.log(`[produce-all] reel ready: ${path.relative(root, finalMp4)}`);
}

function concatMaster(parts: string[]): void {
  const listFile = path.join(outDir, 'concat-master.txt');
  const lines = parts.map((p) => `file '${p.replaceAll('\\', '/').replaceAll("'", "'\\''")}'`);
  fs.writeFileSync(listFile, `${lines.join('\n')}\n`, 'utf8');

  console.log('[produce-all] FFmpeg concat -> final master');
  const copyRes = spawnSync(
    'ffmpeg',
    ['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', MASTER_OUT],
    { stdio: 'inherit', shell: true },
  );
  if (copyRes.status !== 0) {
    console.warn('[produce-all] stream copy concat failed, re-encoding');
    const encodeRes = spawnSync(
      'ffmpeg',
      [
        '-y',
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        listFile,
        '-r',
        '60',
        '-c:v',
        'libx264',
        '-preset',
        'slow',
        '-crf',
        '17',
        '-pix_fmt',
        'yuv420p',
        MASTER_OUT,
      ],
      { stdio: 'inherit', shell: true },
    );
    if (encodeRes.status !== 0) {
      fail('ffmpeg concat failed', encodeRes.status ?? 1);
    }
  }

  fs.copyFileSync(MASTER_OUT, MASTER_PUBLIC);
  console.log(`[produce-all] public deliverable: ${path.relative(root, MASTER_PUBLIC)}`);
}

fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(publicDir, { recursive: true });
fs.mkdirSync(path.join(outDir, 'bank'), { recursive: true });
fs.mkdirSync(path.join(outDir, 'tax'), { recursive: true });

console.log(`[produce-all] theme=light forceRecapture=${forceRecapture ? 'yes' : 'no'}`);

produceReel(
  'capture/hkd-scenario.spec.ts',
  outDir,
  'raw-cfr-60fps.mp4',
  HKD_FINAL,
  forceRecapture,
);
produceReel(
  'capture/bank-scenario.spec.ts',
  path.join(outDir, 'bank'),
  'raw-cfr-60fps.mp4',
  BANK_FINAL,
  forceRecapture,
);
produceReel(
  'capture/tax-scenario.spec.ts',
  path.join(outDir, 'tax'),
  'raw-cfr-60fps.mp4',
  TAX_FINAL,
  forceRecapture,
);

concatMaster([HKD_FINAL, BANK_FINAL, TAX_FINAL]);

console.log('[produce-all] Master pipeline complete.');
for (const file of [HKD_FINAL, BANK_FINAL, TAX_FINAL, MASTER_OUT, MASTER_PUBLIC]) {
  const size = fs.existsSync(file) ? `${(fs.statSync(file).size / 1_048_576).toFixed(1)} MB` : 'missing';
  console.log(`  ${path.relative(root, file)} (${size})`);
}
