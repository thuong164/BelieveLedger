import type { Locator, Page } from '@playwright/test';
import type { TimelineEvent, TimelineEventType } from '../../remotion/types/timeline';
import { DEMO_FPS } from '../../remotion/types/timeline';

export interface TrackerOptions {
  recordingStartedAt: number;
  events: TimelineEvent[];
  cursor: { x: number; y: number };
}

function nowFrame(startedAt: number): { frame: number; timeMs: number } {
  const timeMs = Math.max(0, Date.now() - startedAt);
  return { timeMs, frame: Math.round((timeMs / 1000) * DEMO_FPS) };
}

export async function waitForStableBoundingBox(
  locator: Locator,
  opts: { samples?: number; intervalMs?: number; epsilon?: number } = {},
): Promise<{ x: number; y: number; width: number; height: number }> {
  const samples = opts.samples ?? 3;
  const intervalMs = opts.intervalMs ?? 50;
  const epsilon = opts.epsilon ?? 0.5;
  let last: { x: number; y: number; width: number; height: number } | null = null;
  let stable = 0;

  for (let i = 0; i < 60; i += 1) {
    const box = await locator.boundingBox();
    if (!box) {
      await new Promise((r) => setTimeout(r, intervalMs));
      continue;
    }
    if (
      last &&
      Math.abs(box.x - last.x) <= epsilon &&
      Math.abs(box.y - last.y) <= epsilon &&
      Math.abs(box.width - last.width) <= epsilon &&
      Math.abs(box.height - last.height) <= epsilon
    ) {
      stable += 1;
      if (stable >= samples) return box;
    } else {
      stable = 0;
    }
    last = box;
    await new Promise((r) => setTimeout(r, intervalMs));
  }

  const fallback = await locator.boundingBox();
  if (!fallback) throw new Error('waitForStableBoundingBox: element has no bounding box');
  return fallback;
}

export async function waitForPageSettled(page: Page, timeoutMs = 1200): Promise<void> {
  const buffer = Math.min(500, timeoutMs);
  await page.waitForLoadState('domcontentloaded').catch(() => undefined);
  await page.waitForTimeout(buffer);
  await page
    .waitForFunction(
      () => {
        const animating = document.getAnimations?.() ?? [];
        return animating.every((a) => a.playState === 'finished' || a.playState === 'idle');
      },
      { timeout: timeoutMs },
    )
    .catch(() => undefined);
}

export function logEvent(
  tracker: TrackerOptions,
  type: TimelineEventType,
  payload: Partial<TimelineEvent> = {},
): TimelineEvent {
  const stamp = nowFrame(tracker.recordingStartedAt);
  const event: TimelineEvent = {
    frame: stamp.frame,
    timeMs: stamp.timeMs,
    type,
    ...payload,
  };
  tracker.events.push(event);
  return event;
}

export async function moveAndClick(
  page: Page,
  tracker: TrackerOptions,
  locator: Locator,
  opts: {
    scene: number;
    label: string;
    zoom?: number;
    holdMs?: number;
    click?: boolean;
  },
): Promise<{ x: number; y: number }> {
  // When multiple matches exist (responsive duplicates), prefer a visible node.
  let target = locator;
  const count = await locator.count().catch(() => 0);
  if (count > 1) {
    for (let i = 0; i < count; i += 1) {
      const candidate = locator.nth(i);
      if (await candidate.isVisible().catch(() => false)) {
        target = candidate;
        break;
      }
    }
  }
  await target.scrollIntoViewIfNeeded().catch(() => undefined);
  await waitForPageSettled(page, 900);
  const box = await waitForStableBoundingBox(target);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const fromX = tracker.cursor.x;
  const fromY = tracker.cursor.y;

  logEvent(tracker, 'move', {
    scene: opts.scene,
    label: opts.label,
    x,
    y,
    fromX,
    fromY,
    durationFrames: Math.round(0.45 * DEMO_FPS),
  });

  await page.mouse.move(x, y, { steps: 18 });
  tracker.cursor = { x, y };

  if (opts.zoom) {
    logEvent(tracker, 'zoom', {
      scene: opts.scene,
      label: opts.label,
      x,
      y,
      zoom: opts.zoom,
      clampedZoom: opts.zoom,
      durationFrames: Math.round(0.6 * DEMO_FPS),
    });
    logEvent(tracker, 'whoosh', { scene: opts.scene, label: opts.label, x, y });
  }

  if (opts.click !== false) {
    logEvent(tracker, 'click', {
      scene: opts.scene,
      label: opts.label,
      x,
      y,
      durationFrames: Math.round(0.25 * DEMO_FPS),
    });
    await page.mouse.click(x, y);
  }

  const holdMs = opts.holdMs ?? 2500;
  logEvent(tracker, 'hold', {
    scene: opts.scene,
    label: `${opts.label}:hold`,
    x,
    y,
    durationFrames: Math.round((holdMs / 1000) * DEMO_FPS),
  });
  await page.waitForTimeout(holdMs);

  return { x, y };
}
