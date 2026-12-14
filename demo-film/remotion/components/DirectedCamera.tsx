import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';

export interface DirectedCameraProps {
  width: number;
  height: number;
  targetX: number;
  targetY: number;
  scale: number;
  children: React.ReactNode;
}

/**
 * Clamped pan/zoom: keep transform origin math so edges never letterbox.
 */
export const DirectedCamera: React.FC<DirectedCameraProps> = ({
  width,
  height,
  targetX,
  targetY,
  scale,
  children,
}) => {
  const safeScale = Math.max(1, Math.min(scale, 1.6));
  const halfW = width / 2 / safeScale;
  const halfH = height / 2 / safeScale;
  const clampedOriginX = Math.max(halfW, Math.min(width - halfW, targetX));
  const clampedOriginY = Math.max(halfH, Math.min(height - halfH, targetY));
  const translateX = (width / 2 - clampedOriginX) * safeScale;
  const translateY = (height / 2 - clampedOriginY) * safeScale;

  return (
    <AbsoluteFill
      style={{
        overflow: 'hidden',
        backgroundColor: '#0f1419',
      }}
    >
      <div
        style={{
          width,
          height,
          transform: `translate(${translateX}px, ${translateY}px) scale(${safeScale})`,
          transformOrigin: '0 0',
          willChange: 'transform',
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

export function useSmoothCamera(
  events: Array<{ frame: number; x?: number; y?: number; zoom?: number; durationFrames?: number }>,
  width: number,
  height: number,
): { x: number; y: number; scale: number } {
  const frame = useCurrentFrame();
  let x = width / 2;
  let y = height / 2;
  let scale = 1;

  const zoomEvents = events.filter((e) => e.zoom != null || e.x != null);
  for (let i = 0; i < zoomEvents.length; i += 1) {
    const ev = zoomEvents[i];
    const next = zoomEvents[i + 1];
    const dur = ev.durationFrames ?? 36;
    const end = next ? next.frame : ev.frame + dur;
    if (frame >= ev.frame && frame < end) {
      const t = interpolate(frame, [ev.frame, Math.min(ev.frame + dur, end)], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      const ease = 1 - Math.pow(1 - t, 3);
      x = ev.x ?? x;
      y = ev.y ?? y;
      scale = 1 + ((ev.zoom ?? 1) - 1) * ease;
    } else if (frame >= end && (!next || frame < next.frame)) {
      x = ev.x ?? x;
      y = ev.y ?? y;
      scale = ev.zoom ?? scale;
    }
  }

  // Hold last known
  const last = [...zoomEvents].reverse().find((e) => e.frame <= frame);
  if (last) {
    x = last.x ?? x;
    y = last.y ?? y;
    if (frame > (last.frame + (last.durationFrames ?? 36))) {
      scale = last.zoom ?? scale;
    }
  }

  return { x, y, scale };
}
