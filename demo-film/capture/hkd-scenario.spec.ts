import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { installMockServer } from './helpers/mock-server';
import {
  logEvent,
  moveAndClick,
  waitForPageSettled,
  type TrackerOptions,
} from './helpers/coordinate-tracker';
import {
  DEMO_DURATION_FRAMES,
  DEMO_FPS,
  DEMO_HEIGHT,
  DEMO_WIDTH,
  type TimelineDocument,
} from '../remotion/types/timeline';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../out');

const SCENES = [
  { index: 1, title: 'Hệ sinh thái 3 HKD & đăng nhập', startFrame: 0, endFrame: 900 },
  { index: 2, title: 'Đối soát đa nguồn & XAI HITL', startFrame: 900, endFrame: 2100 },
  { index: 3, title: 'Dashboard Trust & Privacy Shield', startFrame: 2100, endFrame: 3300 },
  { index: 4, title: 'Bước nhảy S1a sang S2a', startFrame: 3300, endFrame: 4500 },
  { index: 5, title: 'Hộ chiếu FHS & Stress Test', startFrame: 4500, endFrame: 6300 },
  { index: 6, title: 'Consent Open Banking', startFrame: 6300, endFrame: 7800 },
] as const;

test.describe.configure({ mode: 'serial' });

test('HKD cinema capture - 6 scenes', async ({ page }) => {
  test.setTimeout(240_000);
  fs.mkdirSync(OUT_DIR, { recursive: true });

  await installMockServer(page);
  await page.addInitScript(() => {
    // Force light theme for the cinema reel (ignore system / prior dark preference).
    try {
      localStorage.setItem('believeledger-theme', 'light');
    } catch {
      // ignore
    }
    document.documentElement.classList.remove('dark');
    document.documentElement.setAttribute('data-theme', 'light');
    // Prevent print dialog from blocking the cinema capture.
    window.print = () => undefined;
  });
  await page.clock.install({ time: new Date('2026-09-25T10:00:00+07:00') });

  const tracker: TrackerOptions = {
    recordingStartedAt: Date.now(),
    events: [],
    cursor: { x: DEMO_WIDTH / 2, y: DEMO_HEIGHT / 2 },
  };

  // Optional native screencast API when present on Playwright build
  const pageWithScreencast = page as typeof page & {
    screencast?: {
      start: (opts: { path: string }) => Promise<void>;
      stop: () => Promise<void>;
    };
  };
  const rawWebm = path.join(OUT_DIR, 'raw-capture.webm');
  let usedNativeScreencast = false;
  if (pageWithScreencast.screencast?.start) {
    await pageWithScreencast.screencast.start({ path: rawWebm });
    usedNativeScreencast = true;
  }

  // ── Scene 01 ──────────────────────────────────────────────────────────────
  logEvent(tracker, 'scene_start', { scene: 1, label: SCENES[0].title });
  await page.goto('/login');
  await waitForPageSettled(page, 1000);
  await page.waitForTimeout(2000);

  await moveAndClick(page, tracker, page.getByRole('button', { name: /tài khoản demo thử nghiệm nhanh/i }), {
    scene: 1,
    label: 'open-demo-menu',
    zoom: 1.15,
    holdMs: 800,
  });
  await expect(page.getByRole('menu')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId('demo-persona-hkd1')).toBeVisible({ timeout: 10_000 });

  for (const id of ['hkd1', 'hkd2', 'hkd3'] as const) {
    const persona = page.getByTestId(`demo-persona-${id}`);
    await expect(persona).toBeVisible();
    const box = await persona.boundingBox();
    if (box) {
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      logEvent(tracker, 'move', {
        scene: 1,
        label: `scan-${id}`,
        x,
        y,
        fromX: tracker.cursor.x,
        fromY: tracker.cursor.y,
        zoom: 1.25,
        clampedZoom: 1.25,
        durationFrames: Math.round(0.4 * DEMO_FPS),
      });
      await page.mouse.move(x, y, { steps: 12 });
      tracker.cursor = { x, y };
      await page.waitForTimeout(700);
    }
  }

  await moveAndClick(page, tracker, page.getByTestId('demo-persona-hkd1'), {
    scene: 1,
    label: 'login-caphe-xanh',
    zoom: 1.3,
    holdMs: 2000,
  });
  await page.waitForURL(/\/(dashboard)?/, { timeout: 15_000 });
  await waitForPageSettled(page, 1200);
  logEvent(tracker, 'scene_end', { scene: 1, label: SCENES[0].title });

  // ── Scene 02 ──────────────────────────────────────────────────────────────
  logEvent(tracker, 'scene_start', { scene: 2, label: SCENES[1].title });
  await page.goto('/transactions');
  await waitForPageSettled(page, 1200);

  const anomaly = page.getByTestId('tx-anomaly-row').first();
  await expect(anomaly).toBeVisible({ timeout: 10_000 });
  await moveAndClick(page, tracker, anomaly, {
    scene: 2,
    label: 'focus-anomaly-row',
    zoom: 1.35,
    holdMs: 1800,
    click: false,
  });

  await moveAndClick(page, tracker, page.getByTestId('tx-xai-open').first(), {
    scene: 2,
    label: 'open-xai',
    zoom: 1.45,
    holdMs: 2200,
  });

  await expect(page.getByTestId('xai-hitl-reclassify-equity')).toBeVisible();
  await moveAndClick(page, tracker, page.getByTestId('xai-hitl-reclassify-equity'), {
    scene: 2,
    label: 'hitl-reclassify-equity',
    zoom: 1.4,
    holdMs: 2000,
  });
  logEvent(tracker, 'chime', { scene: 2, label: 'hitl-success' });
  await page.waitForTimeout(1500);
  logEvent(tracker, 'scene_end', { scene: 2, label: SCENES[1].title });

  // ── Scene 03 ──────────────────────────────────────────────────────────────
  logEvent(tracker, 'scene_start', { scene: 3, label: SCENES[2].title });
  await page.goto('/dashboard');
  await waitForPageSettled(page, 1200);

  // Trust cards live in Pro mode only
  await moveAndClick(page, tracker, page.getByRole('button', { name: /^nâng cao$/i }), {
    scene: 3,
    label: 'switch-pro-mode',
    zoom: 1.2,
    holdMs: 1200,
  });
  await waitForPageSettled(page, 800);

  const trustBtn = page.getByTestId('trust-metric-card-revenue').or(
    page.getByRole('button', { name: /^xem chi tiết$/i }).first(),
  );
  await expect(trustBtn).toBeVisible({ timeout: 10_000 });
  await moveAndClick(page, tracker, trustBtn, {
    scene: 3,
    label: 'open-trust-modal',
    zoom: 1.4,
    holdMs: 2500,
  });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(600);

  await moveAndClick(page, tracker, page.locator('main [data-testid="privacy-shield-toggle"]'), {
    scene: 3,
    label: 'toggle-privacy-shield',
    zoom: 1.55,
    holdMs: 2500,
  });
  logEvent(tracker, 'scene_end', { scene: 3, label: SCENES[2].title });

  // ── Scene 04 ──────────────────────────────────────────────────────────────
  logEvent(tracker, 'scene_start', { scene: 4, label: SCENES[3].title });
  await page.goto('/s1a');
  await waitForPageSettled(page, 1200);

  const alert = page.getByTestId('s1a-threshold-alert');
  await expect(alert).toBeVisible({ timeout: 10_000 });
  await moveAndClick(page, tracker, alert, {
    scene: 4,
    label: 's1a-threshold-alert',
    zoom: 1.35,
    holdMs: 2200,
    click: false,
  });

  await moveAndClick(page, tracker, page.getByRole('link', { name: /chuyển sang sổ s2a-hkd ngay/i }), {
    scene: 4,
    label: 'goto-s2a',
    zoom: 1.35,
    holdMs: 1500,
  });
  await page.waitForURL(/\/s2a/);
  await waitForPageSettled(page, 1000);

  await moveAndClick(page, tracker, page.getByTestId('s2a-tax-total'), {
    scene: 4,
    label: 's2a-tax-total',
    zoom: 1.45,
    holdMs: 2500,
    click: false,
  });
  logEvent(tracker, 'scene_end', { scene: 4, label: SCENES[3].title });

  // ── Scene 05 ──────────────────────────────────────────────────────────────
  logEvent(tracker, 'scene_start', { scene: 5, label: SCENES[4].title });
  await page.goto('/passport');
  await waitForPageSettled(page, 1500);

  await moveAndClick(page, tracker, page.getByTestId('passport-radar'), {
    scene: 5,
    label: 'passport-radar',
    zoom: 1.4,
    holdMs: 2500,
    click: false,
  });

  await moveAndClick(page, tracker, page.getByTestId('stress-chip--25'), {
    scene: 5,
    label: 'stress-minus-25',
    zoom: 1.35,
    holdMs: 2800,
  });

  const loan100 = page.getByRole('button', { name: /100\s*tri[eệ]u/i }).first();
  if (await loan100.isVisible().catch(() => false)) {
    await moveAndClick(page, tracker, loan100, {
      scene: 5,
      label: 'loan-100m',
      zoom: 1.3,
      holdMs: 1500,
    });
  }

  await moveAndClick(page, tracker, page.getByTestId('passport-print'), {
    scene: 5,
    label: 'passport-print',
    zoom: 1.25,
    holdMs: 2000,
  });
  logEvent(tracker, 'scene_end', { scene: 5, label: SCENES[4].title });

  // ── Scene 06 ──────────────────────────────────────────────────────────────
  logEvent(tracker, 'scene_start', { scene: 6, label: SCENES[5].title });
  await page.goto('/consent');
  await waitForPageSettled(page, 1200);

  await moveAndClick(page, tracker, page.getByTestId('consent-partner-vcb'), {
    scene: 6,
    label: 'select-vcb',
    zoom: 1.35,
    holdMs: 2000,
  });

  const days90 = page.getByText(/90\s*ngày/i).first();
  if (await days90.isVisible().catch(() => false)) {
    await moveAndClick(page, tracker, days90, {
      scene: 6,
      label: 'expiry-90d',
      zoom: 1.25,
      holdMs: 1200,
    });
  }

  await moveAndClick(page, tracker, page.getByTestId('consent-sign'), {
    scene: 6,
    label: 'consent-sign',
    zoom: 1.35,
    holdMs: 2200,
  });
  logEvent(tracker, 'chime', { scene: 6, label: 'consent-signed' });
  await waitForPageSettled(page, 1000);

  const revoke = page.getByTestId('consent-revoke').first();
  if (await revoke.isVisible().catch(() => false)) {
    await moveAndClick(page, tracker, revoke, {
      scene: 6,
      label: 'hover-revoke',
      zoom: 1.3,
      holdMs: 2000,
      click: false,
    });
  }

  logEvent(tracker, 'zoom', {
    scene: 6,
    label: 'finale-zoom-out',
    x: DEMO_WIDTH / 2,
    y: DEMO_HEIGHT / 2,
    zoom: 1.0,
    clampedZoom: 1.0,
    durationFrames: Math.round(1.2 * DEMO_FPS),
  });
  await page.waitForTimeout(2000);
  logEvent(tracker, 'scene_end', { scene: 6, label: SCENES[5].title });

  const timeline: TimelineDocument = {
    fps: DEMO_FPS,
    width: DEMO_WIDTH,
    height: DEMO_HEIGHT,
    durationInFrames: DEMO_DURATION_FRAMES,
    videoSrc: 'raw-cfr-60fps.mp4',
    events: tracker.events,
    scenes: SCENES.map((s) => ({ ...s })),
  };
  fs.writeFileSync(path.join(OUT_DIR, 'timeline.json'), JSON.stringify(timeline, null, 2), 'utf8');

  if (usedNativeScreencast && pageWithScreencast.screencast?.stop) {
    await pageWithScreencast.screencast.stop();
  } else {
    const vid = page.video();
    await page.close();
    if (vid) {
      const saved = await vid.path();
      if (saved && fs.existsSync(saved)) {
        fs.copyFileSync(saved, rawWebm);
      }
    }
  }

  expect(fs.existsSync(path.join(OUT_DIR, 'timeline.json'))).toBeTruthy();
  expect(tracker.events.some((e) => e.scene === 6)).toBeTruthy();
});
