import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  OffthreadVideo,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { TimelineDocument, TimelineEvent } from './types/timeline';
import { DirectedCamera } from './components/DirectedCamera';
import { CurvedCursor } from './components/CurvedCursor';
import { ClickRipple } from './components/ClickRipple';
import { LowerThirdBadge } from './components/LowerThirdBadge';
import { AmbientOverlay } from './components/AmbientOverlay';
import { SpatialTiltWrapper } from './components/SpatialTiltWrapper';

export interface HkdCompositionProps {
  timeline: TimelineDocument;
  enableAudio?: boolean;
}

function pickCamera(events: TimelineEvent[], frame: number, width: number, height: number) {
  let x = width / 2;
  let y = height / 2;
  let scale = 1;
  const relevant = events.filter(
    (e) => (e.type === 'zoom' || e.type === 'click' || e.type === 'move' || e.type === 'hold') && e.frame <= frame,
  );
  const last = relevant[relevant.length - 1];
  if (last) {
    x = last.x ?? x;
    y = last.y ?? y;
    scale = last.clampedZoom ?? last.zoom ?? scale;
  }
  return { x, y, scale };
}

function activeMove(events: TimelineEvent[], frame: number): TimelineEvent | null {
  const moves = events.filter((e) => e.type === 'move');
  for (const m of moves) {
    const dur = m.durationFrames ?? 27;
    if (frame >= m.frame && frame <= m.frame + dur) return m;
  }
  return null;
}

export const HkdComposition: React.FC<HkdCompositionProps> = ({ timeline }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { x, y, scale } = pickCamera(timeline.events, frame, width, height);
  const move = activeMove(timeline.events, frame);
  const clicks = useMemo(
    () => timeline.events.filter((e) => e.type === 'click'),
    [timeline.events],
  );

  const tiltActive =
    scale >= 1.35 &&
    Boolean(
      timeline.scenes.find(
        (s) =>
          (s.index === 4 || s.index === 5) &&
          frame >= s.startFrame &&
          frame < s.endFrame,
      ),
    );

  const videoSrc = staticFile(timeline.videoSrc || 'raw-cfr-60fps.mp4');

  return (
    <AbsoluteFill style={{ backgroundColor: '#0f1419' }}>
      <DirectedCamera width={width} height={height} targetX={x} targetY={y} scale={scale}>
        <SpatialTiltWrapper active={tiltActive}>
          <AbsoluteFill>
            <OffthreadVideo
              src={videoSrc}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            {clicks.map((c, i) =>
              c.x != null && c.y != null ? (
                <ClickRipple key={`r-${i}-${c.frame}`} x={c.x} y={c.y} startFrame={c.frame} />
              ) : null,
            )}
            {move && move.x != null && move.y != null ? (
              <CurvedCursor
                fromX={move.fromX ?? width / 2}
                fromY={move.fromY ?? height / 2}
                toX={move.x}
                toY={move.y}
                startFrame={move.frame}
                durationFrames={move.durationFrames ?? 27}
              />
            ) : null}
          </AbsoluteFill>
        </SpatialTiltWrapper>
      </DirectedCamera>
      <AmbientOverlay focusX={x} focusY={y} intensity={0.38 + Math.min(0.2, (scale - 1) * 0.35)} />
      <LowerThirdBadge scenes={timeline.scenes} />
    </AbsoluteFill>
  );
};
