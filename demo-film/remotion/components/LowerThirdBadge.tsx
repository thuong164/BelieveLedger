import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';

export interface LowerThirdBadgeProps {
  scenes: Array<{ index: number; title: string; startFrame: number; endFrame: number }>;
}

export const LowerThirdBadge: React.FC<LowerThirdBadgeProps> = ({ scenes }) => {
  const frame = useCurrentFrame();
  const current = scenes.find((s) => frame >= s.startFrame && frame < s.endFrame) ?? scenes[scenes.length - 1];
  if (!current) return null;

  const local = frame - current.startFrame;
  const opacity = interpolate(local, [0, 12, current.endFrame - current.startFrame - 18, current.endFrame - current.startFrame], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const label = String(current.index).padStart(2, '0');
  const total = String(scenes.length).padStart(2, '0');

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          left: 48,
          bottom: 42,
          opacity,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '10px 16px',
          borderRadius: 8,
          background: 'rgba(15, 20, 25, 0.72)',
          border: '1px solid rgba(148, 163, 184, 0.28)',
          color: '#e2e8f0',
          fontFamily: 'IBM Plex Sans, Segoe UI, sans-serif',
          backdropFilter: 'blur(8px)',
        }}
      >
        <span
          style={{
            fontFamily: 'IBM Plex Mono, ui-monospace, monospace',
            fontSize: 13,
            fontWeight: 600,
            letterSpacing: '0.04em',
            color: '#34d399',
          }}
        >
          [{label}/{total}]
        </span>
        <span style={{ fontSize: 14, fontWeight: 500, maxWidth: 520 }}>{current.title}</span>
      </div>
    </AbsoluteFill>
  );
};
