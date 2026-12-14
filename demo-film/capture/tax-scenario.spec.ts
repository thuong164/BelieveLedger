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
  DEMO_FPS,
  DEMO_HEIGHT,
  DEMO_WIDTH,
  type TimelineDocument,
} from '../remotion/types/timeline';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../out/tax');

/** 70 giây = 4.200 frames @ 60fps (README.tax.md muc 4). */
const TAX_DURATION_FRAMES = 4200;

const SCENES = [
  { index: 1, title: 'Đăng nhập Chi cục Thuế & Hàng đợi sổ sách', startFrame: 0, endFrame: 720 },
  { index: 2, title: 'Tax Readiness & Nghĩa vụ S2a', startFrame: 720, endFrame: 1920 },
  { index: 3, title: 'Báo cáo sổ S1a/S2a chi tiết', startFrame: 1920, endFrame: 2640 },
  { index: 4, title: 'K-Anonymity bảo vệ dữ liệu cá nhân', startFrame: 2640, endFrame: 3600 },
  { index: 5, title: 'Thống kê vĩ mô & Kết thúc trình diễn', startFrame: 3600, endFrame: 4200 },
] as const;

test.describe.configure({ mode: 'serial' });

test('Tax supervision cinema capture - 5 scenes', async ({ page }) => {
  test.setTimeout(240_000);
  fs.mkdirSync(OUT_DIR, { recursive: true });

  await installMockServer(page);
  await page.addInitScript(() => {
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
  await page.clock.setFixedTime(new Date('2026-09-25T10:00:00+07:00'));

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

  // ── Scene T01 ─────────────────────────────────────────────────────────────
  logEvent(tracker, 'scene_start', { scene: 1, label: SCENES[0].title });
  await page.goto('/login');
  await waitForPageSettled(page, 1000);
  await page.waitForTimeout(1200);

  await moveAndClick(page, tracker, page.getByRole('button', { name: /tài khoản demo thử nghiệm nhanh/i }), {
    scene: 1,
    label: 'open-demo-menu',
    zoom: 1.15,
    holdMs: 800,
  });
  await expect(page.getByRole('menu')).toBeVisible({ timeout: 10_000 });

  await moveAndClick(page, tracker, page.getByRole('button', { name: /^quản lý & thuế/i }).first(), {
    scene: 1,
    label: 'demo-tab-tax',
    zoom: 1.2,
    holdMs: 800,
  });
  await expect(page.getByTestId('demo-persona-tax')).toBeVisible({ timeout: 10_000 });

  await moveAndClick(page, tracker, page.getByTestId('demo-persona-tax'), {
    scene: 1,
    label: 'login-chi-cuc-thue',
    zoom: 1.3,
    holdMs: 1400,
  });
  await page.waitForURL(/\/tax$/, { timeout: 15_000 });
  await waitForPageSettled(page, 1400);

  const dashboardRow = page.getByTestId('tax-hkd-caphe').first();
  await expect(dashboardRow).toBeVisible({ timeout: 15_000 });
  await moveAndClick(page, tracker, dashboardRow, {
    scene: 1,
    label: 'caphe-readiness-row',
    zoom: 1.25,
    holdMs: 1400,
    click: false,
  });
  logEvent(tracker, 'scene_end', { scene: 1, label: SCENES[0].title });

  // ── Scene T02 ─────────────────────────────────────────────────────────────
  logEvent(tracker, 'scene_start', { scene: 2, label: SCENES[1].title });
  await page.goto('/tax/compliance');
  await waitForPageSettled(page, 1500);

  const complianceRow = page.getByTestId('tax-hkd-caphe').first();
  await expect(complianceRow).toBeVisible({ timeout: 15_000 });
  await moveAndClick(page, tracker, complianceRow, {
    scene: 2,
    label: 'select-caphe-compliance',
    zoom: 1.25,
    holdMs: 1200,
  });
  await waitForPageSettled(page, 1200);

  const readinessMeter = page.getByTestId('tax-readiness-meter');
  await expect(readinessMeter).toBeVisible({ timeout: 15_000 });
  await moveAndClick(page, tracker, readinessMeter, {
    scene: 2,
    label: 'tax-readiness-72',
    zoom: 1.4,
    holdMs: 1600,
    click: false,
  });

  const s2aEstimate = page.getByTestId('tax-s2a-estimate');
  await expect(s2aEstimate).toBeVisible({ timeout: 15_000 });
  await moveAndClick(page, tracker, s2aEstimate, {
    scene: 2,
    label: 's2a-estimated-tax',
    zoom: 1.4,
    holdMs: 1800,
    click: false,
  });
  logEvent(tracker, 'scene_end', { scene: 2, label: SCENES[1].title });

  // ── Scene T03 ─────────────────────────────────────────────────────────────
  logEvent(tracker, 'scene_start', { scene: 3, label: SCENES[2].title });
  await page.goto('/tax/reports');
  await waitForPageSettled(page, 1400);

  const thresholdBadge = page.getByText(/mẫu s2a-hkd/i).filter({ visible: true }).first();
  if (await thresholdBadge.isVisible().catch(() => false)) {
    await moveAndClick(page, tracker, thresholdBadge, {
      scene: 3,
      label: 'exceeds-threshold-badge',
      zoom: 1.35,
      holdMs: 1300,
      click: false,
    });
  }

  const expandMonths = page.getByRole('button', { name: /xem chi tiết tháng/i }).first();
  if (await expandMonths.isVisible().catch(() => false)) {
    await moveAndClick(page, tracker, expandMonths, {
      scene: 3,
      label: 'expand-monthly-book',
      zoom: 1.3,
      holdMs: 1500,
    });
  }
  logEvent(tracker, 'scene_end', { scene: 3, label: SCENES[2].title });

  // ── Scene T04 ─────────────────────────────────────────────────────────────
  logEvent(tracker, 'scene_start', { scene: 4, label: SCENES[3].title });
  await page.goto('/tax/anonymous');
  await waitForPageSettled(page, 1400);

  const kBadge = page.getByTestId('tax-k-badge');
  await expect(kBadge).toBeVisible({ timeout: 15_000 });
  await moveAndClick(page, tracker, kBadge, {
    scene: 4,
    label: 'k-anonymity-badge',
    zoom: 1.35,
    holdMs: 1600,
    click: false,
  });

  const suppressedPill = page.getByText(/ẩn \d+ nhóm/i).filter({ visible: true }).first();
  if (await suppressedPill.isVisible().catch(() => false)) {
    await moveAndClick(page, tracker, suppressedPill, {
      scene: 4,
      label: 'suppressed-groups',
      zoom: 1.4,
      holdMs: 1700,
      click: false,
    });
  }
  logEvent(tracker, 'scene_end', { scene: 4, label: SCENES[3].title });

  // ── Scene T05 ─────────────────────────────────────────────────────────────
  logEvent(tracker, 'scene_start', { scene: 5, label: SCENES[4].title });
  await page.goto('/tax/stats');
  await waitForPageSettled(page, 1500);

  const industryChart = page
    .getByText(/phân bố theo nhóm ngành nghề/i)
    .filter({ visible: true })
    .first();
  if (await industryChart.isVisible().catch(() => false)) {
    await moveAndClick(page, tracker, industryChart, {
      scene: 5,
      label: 'macro-industry-chart',
      zoom: 1.25,
      holdMs: 1600,
      click: false,
    });
  }

  logEvent(tracker, 'zoom', {
    scene: 5,
    label: 'finale-zoom-out',
    x: DEMO_WIDTH / 2,
    y: DEMO_HEIGHT / 2,
    zoom: 1.0,
    clampedZoom: 1.0,
    durationFrames: Math.round(1.2 * DEMO_FPS),
  });
  await page.waitForTimeout(1800);
  logEvent(tracker, 'scene_end', { scene: 5, label: SCENES[4].title });

  const timeline: TimelineDocument = {
    fps: DEMO_FPS,
    width: DEMO_WIDTH,
    height: DEMO_HEIGHT,
    durationInFrames: TAX_DURATION_FRAMES,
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
  expect(tracker.events.some((e) => e.scene === 5)).toBeTruthy();
});
