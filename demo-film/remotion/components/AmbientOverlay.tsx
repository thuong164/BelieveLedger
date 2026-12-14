import React from 'react';
import { AbsoluteFill } from 'remotion';

export interface AmbientOverlayProps {
  focusX?: number;
  focusY?: number;
  intensity?: number;
}

export const AmbientOverlay: React.FC<AmbientOverlayProps> = ({
  focusX = 960,
  focusY = 540,
  intensity = 0.45,
}) => {
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle at ${focusX}px ${focusY}px, transparent 18%, rgba(2, 6, 12, ${intensity}) 72%)`,
          mixBlendMode: 'multiply',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          boxShadow: 'inset 0 0 120px rgba(0,0,0,0.55)',
        }}
      />
    </AbsoluteFill>
  );
};
