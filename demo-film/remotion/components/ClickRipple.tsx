import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';

export interface ClickRippleProps {
  x: number;
  y: number;
  startFrame: number;
  color?: string;
}

export const ClickRipple: React.FC<ClickRippleProps> = ({
  x,
  y,
  startFrame,
  color = '#059669',
}) => {
  const frame = useCurrentFrame();
  if (frame < startFrame || frame > startFrame + 36) return null;

  const progress = interpolate(frame, [startFrame, startFrame + 36], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const size = 12 + progress * 72;
  const opacity = 1 - progress;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: size,
          height: size,
          marginLeft: -size / 2,
          marginTop: -size / 2,
          borderRadius: '50%',
          border: `2px solid ${color}`,
          opacity,
          boxShadow: `0 0 0 1px ${color}33`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: 8,
          height: 8,
          marginLeft: -4,
          marginTop: -4,
          borderRadius: '50%',
          backgroundColor: color,
          opacity: opacity * 0.85,
        }}
      />
    </AbsoluteFill>
  );
};
