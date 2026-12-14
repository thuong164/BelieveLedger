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
const OUT_DIR = path.resolve(__dirname, '../out/bank');

/** 100 giây = 6.000 frames @ 60fps (README.bank.md muc 4). */
const BANK_DURATION_FRAMES = 6000;

const SCENES = [
  { index: 1, title: 'Đăng nhập Vietcombank & Danh mục ủy quyền', startFrame: 0, endFrame: 900 },
  { index: 2, title: 'Scoped Consent & Mở hồ sơ chi tiết', startFrame: 900, endFrame: 2100 },
  { index: 3, title: 'Hộ chiếu FHS & Memo thẩm định', startFrame: 2100, endFrame: 3300 },
  { index: 4, title: 'Stress Test Basel III & DSCR', startFrame: 3300, endFrame: 4500 },
  { index: 5, title: 'Kiểm toán Merkle & Cross-Reference', startFrame: 4500, endFrame: 5280 },
  { index: 6, title: 'Phê duyệt 4-Eyes & Handoff Thuế', startFrame: 5280, endFrame: 6000 },
] as const;

test.describe.configure({ mode: 'serial' });

test('Bank underwriting cinema capture - 6 scenes', async ({ page }) => {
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

  // ── Scene B01 ─────────────────────────────────────────────────────────────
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

  await moveAndClick(page, tracker, page.getByRole('button', { name: /^ngân hàng/i }).first(), {
    scene: 1,
    label: 'demo-tab-bank',
    zoom: 1.2,
    holdMs: 800,
  });
  await expect(page.getByTestId('demo-persona-vcb')).toBeVisible({ timeout: 10_000 });

  await moveAndClick(page, tracker, page.getByTestId('demo-persona-vcb'), {
    scene: 1,
    label: 'login-vietcombank',
    zoom: 1.3,
    holdMs: 1500,
  });
  await page.waitForURL(/\/bank$/, { timeout: 15_000 });
  await waitForPageSettled(page, 1400);

  const queueBanner = page
    .getByText(/hộ kinh doanh đang chia sẻ dữ liệu/i)
    .filter({ visible: true })
    .first();
  if (await queueBanner.isVisible().catch(() => false)) {
    await moveAndClick(page, tracker, queueBanner, {
      scene: 1,
      label: 'consent-queue-kpi',
      zoom: 1.2,
      holdMs: 1200,
      click: false,
    });
  }

  const capheRow = page.getByTestId('bank-profile-caphe');
  await expect(capheRow).toBeVisible({ timeout: 15_000 });
  await moveAndClick(page, tracker, capheRow, {
    scene: 1,
    label: 'focus-caphe-card',
    zoom: 1.3,
    holdMs: 1200,
    click: false,
  });
  logEvent(tracker, 'scene_end', { scene: 1, label: SCENES[0].title });

  // ── Scene B02 ─────────────────────────────────────────────────────────────
  logEvent(tracker, 'scene_start', { scene: 2, label: SCENES[1].title });
  await moveAndClick(page, tracker, capheRow, {
    scene: 2,
    label: 'open-caphe-profile',
    zoom: 1.25,
    holdMs: 1200,
  });
  await page.waitForURL(/\/bank\/profiles\/\d+/, { timeout: 15_000 });
  await waitForPageSettled(page, 1500);

  const consentExpiry = page
    .getByText(/ủy quyền dữ liệu #\d+ hết hạn/i)
    .filter({ visible: true })
    .first();
  if (await consentExpiry.isVisible().catch(() => false)) {
    await moveAndClick(page, tracker, consentExpiry, {
      scene: 2,
      label: 'consent-expiry-line',
      zoom: 1.35,
      holdMs: 1400,
      click: false,
    });
  }

  // Scope Creep Defense: sổ thuế S1a/S2a nằm ngoài phạm vi ủy quyền.
  const scopeHeading = page
    .getByRole('heading', { name: /phạm vi đã chia sẻ/i })
    .or(page.getByText(/chia sẻ|ủy quyền|passport/i))
    .filter({ visible: true })
    .first();
  await moveAndClick(page, tracker, scopeHeading, {
    scene: 2,
    label: 'consent-scope-chips',
    zoom: 1.4,
    holdMs: 1500,
    click: false,
  });

  const maskedBooks = page
    .getByText(/chưa được cấp quyền xem sổ sách/i)
    .filter({ visible: true })
    .first();
  if (await maskedBooks.isVisible().catch(() => false)) {
    await moveAndClick(page, tracker, maskedBooks, {
      scene: 2,
      label: 'masked-tax-books',
      zoom: 1.4,
      holdMs: 1400,
      click: false,
    });
  }
  logEvent(tracker, 'scene_end', { scene: 2, label: SCENES[1].title });

  // ── Scene B03 ─────────────────────────────────────────────────────────────
  logEvent(tracker, 'scene_start', { scene: 3, label: SCENES[2].title });
  const fhsScore = page.getByText(/sức khỏe fhs/i).filter({ visible: true }).first();
  await moveAndClick(page, tracker, fhsScore, {
    scene: 3,
    label: 'fhs-score-30',
    zoom: 1.35,
    holdMs: 1500,
    click: false,
  });

  const seasonalReason = page
    .getByText(/nhập trữ hạt cà phê|cần cải thiện/i)
    .filter({ visible: true })
    .first();
  if (await seasonalReason.isVisible().catch(() => false)) {
    await moveAndClick(page, tracker, seasonalReason, {
      scene: 3,
      label: 'reason-code-seasonal',
      zoom: 1.35,
      holdMs: 1400,
      click: false,
    });
  }

  const memoExport = page.getByTestId('bank-memo-export');
  await expect(memoExport).toBeVisible({ timeout: 10_000 });
  await moveAndClick(page, tracker, memoExport, {
    scene: 3,
    label: 'memo-export-pdf',
    zoom: 1.3,
    holdMs: 1500,
  });
  logEvent(tracker, 'scene_end', { scene: 3, label: SCENES[2].title });

  // ── Scene B04 ─────────────────────────────────────────────────────────────
  logEvent(tracker, 'scene_start', { scene: 4, label: SCENES[3].title });
  const passportTab = page.getByRole('button', { name: /hộ chiếu tín dụng/i }).first();
  if (await passportTab.isVisible().catch(() => false)) {
    await moveAndClick(page, tracker, passportTab, {
      scene: 4,
      label: 'open-passport-tab',
      zoom: 1.2,
      holdMs: 1200,
    });
    await waitForPageSettled(page, 1000);
  }

  const stressChip = page.getByTestId('stress-chip--25');
  if (await stressChip.isVisible().catch(() => false)) {
    await moveAndClick(page, tracker, stressChip, {
      scene: 4,
      label: 'stress-minus-25',
      zoom: 1.35,
      holdMs: 1500,
    });

    const dscrValue = page
      .getByText(/hệ số phục vụ nợ \(dscr\)/i)
      .filter({ visible: true })
      .first();
    if (await dscrValue.isVisible().catch(() => false)) {
      await moveAndClick(page, tracker, dscrValue, {
        scene: 4,
        label: 'dscr-below-one',
        zoom: 1.45,
        holdMs: 1800,
        click: false,
      });
    }
  } else {
    logEvent(tracker, 'hold', {
      scene: 4,
      label: 'stress-chip-unavailable',
      durationFrames: Math.round(1.0 * DEMO_FPS),
    });
    await page.waitForTimeout(1000);
  }
  logEvent(tracker, 'scene_end', { scene: 4, label: SCENES[3].title });

  // ── Scene B05 ─────────────────────────────────────────────────────────────
  logEvent(tracker, 'scene_start', { scene: 5, label: SCENES[4].title });
  const merkleOpen = page.getByTestId('bank-merkle-open');
  if (await merkleOpen.isVisible().catch(() => false)) {
    await moveAndClick(page, tracker, merkleOpen, {
      scene: 5,
      label: 'open-merkle-drawer',
      zoom: 1.25,
      holdMs: 1400,
    });
    await waitForPageSettled(page, 1200);

    const merkleRoot = page
      .getByText(/đỉnh cây \(merkle root\)/i)
      .filter({ visible: true })
      .first();
    if (await merkleRoot.isVisible().catch(() => false)) {
      await moveAndClick(page, tracker, merkleRoot, {
        scene: 5,
        label: 'merkle-root-hash',
        zoom: 1.4,
        holdMs: 1500,
        click: false,
      });
    }

    const matrixTab = page.getByRole('button', { name: /ma trận 3 nguồn/i }).first();
    if (await matrixTab.isVisible().catch(() => false)) {
      await moveAndClick(page, tracker, matrixTab, {
        scene: 5,
        label: 'cross-reference-matrix',
        zoom: 1.3,
        holdMs: 1500,
      });
    }

    await page.keyboard.press('Escape');
    await waitForPageSettled(page, 1000);
  } else {
    logEvent(tracker, 'hold', {
      scene: 5,
      label: 'merkle-drawer-unavailable',
      durationFrames: Math.round(1.0 * DEMO_FPS),
    });
    await page.waitForTimeout(1000);
  }
  logEvent(tracker, 'scene_end', { scene: 5, label: SCENES[4].title });

  // ── Scene B06 ─────────────────────────────────────────────────────────────
  logEvent(tracker, 'scene_start', { scene: 6, label: SCENES[5].title });
  const approveButton = page.getByTestId('bank-approve');
  await expect(approveButton).toBeVisible({ timeout: 10_000 });
  await moveAndClick(page, tracker, approveButton, {
    scene: 6,
    label: 'open-approve-dialog',
    zoom: 1.3,
    holdMs: 1200,
  });

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible({ timeout: 10_000 });
  await moveAndClick(page, tracker, dialog.getByRole('button', { name: /^phê duyệt/i }), {
    scene: 6,
    label: 'confirm-4-eyes',
    zoom: 1.35,
    holdMs: 1500,
  });
  logEvent(tracker, 'chime', { scene: 6, label: 'approval-recorded' });
  await waitForPageSettled(page, 1200);

  const dualPendingPill = page
    .getByText(/chờ phê duyệt kép/i)
    .filter({ visible: true })
    .first();
  if (await dualPendingPill.isVisible().catch(() => false)) {
    await moveAndClick(page, tracker, dualPendingPill, {
      scene: 6,
      label: 'dual-approval-pending',
      zoom: 1.35,
      holdMs: 1500,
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
  await page.waitForTimeout(1800);
  logEvent(tracker, 'scene_end', { scene: 6, label: SCENES[5].title });

  const timeline: TimelineDocument = {
    fps: DEMO_FPS,
    width: DEMO_WIDTH,
    height: DEMO_HEIGHT,
    durationInFrames: BANK_DURATION_FRAMES,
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
