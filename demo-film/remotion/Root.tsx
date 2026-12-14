import React from 'react';
import { Composition } from 'remotion';
import fs from 'node:fs';
import path from 'node:path';
import { HkdComposition, type HkdCompositionProps } from './HkdComposition';
import {
  DEMO_DURATION_FRAMES,
  DEMO_FPS,
  DEMO_HEIGHT,
  DEMO_WIDTH,
  type TimelineDocument,
} from './types/timeline';

const FALLBACK_TIMELINE: TimelineDocument = {
  fps: DEMO_FPS,
  width: DEMO_WIDTH,
  height: DEMO_HEIGHT,
  durationInFrames: DEMO_DURATION_FRAMES,
  videoSrc: 'raw-cfr-60fps.mp4',
  events: [
    { frame: 0, timeMs: 0, type: 'scene_start', scene: 1, label: 'boot', x: 960, y: 540, zoom: 1 },
    {
      frame: 120,
      timeMs: 2000,
      type: 'zoom',
      scene: 1,
      x: 960,
      y: 420,
      zoom: 1.2,
      clampedZoom: 1.2,
    },
  ],
  scenes: [
    { index: 1, title: 'Hệ sinh thái 3 HKD & đăng nhập', startFrame: 0, endFrame: 900 },
    { index: 2, title: 'Đối soát đa nguồn & XAI HITL', startFrame: 900, endFrame: 2100 },
    { index: 3, title: 'Dashboard Trust & Privacy Shield', startFrame: 2100, endFrame: 3300 },
    { index: 4, title: 'Bước nhảy S1a sang S2a', startFrame: 3300, endFrame: 4500 },
    { index: 5, title: 'Hộ chiếu FHS & Stress Test', startFrame: 4500, endFrame: 6300 },
    { index: 6, title: 'Consent Open Banking', startFrame: 6300, endFrame: 7800 },
  ],
};

function loadTimeline(): TimelineDocument {
  const candidates = [
    path.join(process.cwd(), 'out', 'timeline.json'),
    path.join(process.cwd(), 'public', 'timeline.json'),
  ];
  for (const file of candidates) {
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, 'utf8')) as TimelineDocument;
    }
  }
  return FALLBACK_TIMELINE;
}

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="HkdCinemaDemo"
        component={HkdComposition as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={DEMO_DURATION_FRAMES}
        fps={DEMO_FPS}
        width={DEMO_WIDTH}
        height={DEMO_HEIGHT}
        defaultProps={
          {
            timeline: FALLBACK_TIMELINE,
            enableAudio: false,
          } satisfies HkdCompositionProps as unknown as Record<string, unknown>
        }
        calculateMetadata={async ({ props }) => {
          const incoming = props as Partial<HkdCompositionProps>;
          const timeline =
            incoming.timeline && incoming.timeline.events?.length
              ? incoming.timeline
              : loadTimeline();
          return {
            durationInFrames: timeline.durationInFrames || DEMO_DURATION_FRAMES,
            props: { ...incoming, timeline } as unknown as Record<string, unknown>,
          };
        }}
      />
    </>
  );
};
