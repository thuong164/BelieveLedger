#!/usr/bin/env node
/**
 * Orchestrates: Playwright capture -> FFmpeg CFR 60fps.
 * Usage (from repo root): pnpm --filter demo-film exec tsx scripts/record.ts
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'out');
const publicDir = path.join(root, 'public');

fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(publicDir, { recursive: true });

console.log('[demo-film] Running Playwright HKD 6-scene capture...');
const capture = spawnSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['playwright', 'test', 'capture/hkd-scenario.spec.ts', '--config=playwright.config.ts'],
  { cwd: root, stdio: 'inherit', env: process.env, shell: true },
);
if (capture.status !== 0) {
  process.exit(capture.status ?? 1);
}

const rawWebm = path.join(outDir, 'raw-capture.webm');
const cfrMp4 = path.join(outDir, 'raw-cfr-60fps.mp4');
const timelineSrc = path.join(outDir, 'timeline.json');
const timelinePublic = path.join(publicDir, 'timeline.json');

if (!fs.existsSync(rawWebm)) {
  // Playwright may wrap video as .webm under out/*.webm
  const candidates = fs
    .readdirSync(outDir)
    .filter((f) => f.endsWith('.webm'))
    .map((f) => path.join(outDir, f));
  if (candidates[0]) {
    fs.copyFileSync(candidates[0], rawWebm);
  }
}

if (!fs.existsSync(rawWebm)) {
  console.error('[demo-film] Missing raw-capture.webm - capture did not produce video.');
  process.exit(1);
}

console.log('[demo-film] FFmpeg CFR transcode -> raw-cfr-60fps.mp4');
const ff = spawnSync(
  'ffmpeg',
  ['-y', '-i', rawWebm, '-r', '60', '-vsync', 'cfr', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', cfrMp4],
  { stdio: 'inherit', shell: true },
);
if (ff.status !== 0) {
  process.exit(ff.status ?? 1);
}

fs.copyFileSync(cfrMp4, path.join(publicDir, 'raw-cfr-60fps.mp4'));
if (fs.existsSync(timelineSrc)) {
  fs.copyFileSync(timelineSrc, timelinePublic);
}

console.log('[demo-film] Capture pipeline complete.');
console.log(`  video: ${cfrMp4}`);
console.log(`  timeline: ${timelineSrc}`);
