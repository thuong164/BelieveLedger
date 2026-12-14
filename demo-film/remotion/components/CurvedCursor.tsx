import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { getPointAtLength, getTangentAtLength, getLength } from '@remotion/paths';

export interface CurvedCursorProps {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  startFrame: number;
  durationFrames: number;
  visible?: boolean;
}

function buildArcPath(x0: number, y0: number, x1: number, y1: number): string {
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const cx = mx - dy * 0.18;
  const cy = my + dx * 0.18;
  return `M ${x0} ${y0} Q ${cx} ${cy} ${x1} ${y1}`;
}

export const CurvedCursor: React.FC<CurvedCursorProps> = ({
  fromX,
  fromY,
  toX,
  toY,
  startFrame,
  durationFrames,
  visible = true,
}) => {
  const frame = useCurrentFrame();
  if (!visible || frame < startFrame - 2) return null;

  const path = buildArcPath(fromX, fromY, toX, toY);
  const length = getLength(path);
  const t = interpolate(frame, [startFrame, startFrame + durationFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const point = getPointAtLength(path, length * ease);
  const tangent = getTangentAtLength(path, length * ease);
  if (!point || !tangent) return null;
  const angle = (Math.atan2(tangent.y, tangent.x) * 180) / Math.PI + 90;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg
        width={28}
        height={28}
        viewBox="0 0 24 24"
        style={{
          position: 'absolute',
          left: point.x,
          top: point.y,
          transform: `translate(-2px, -2px) rotate(${angle * 0.15}deg)`,
          filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.45))',
        }}
      >
        <path
          d="M4 3l1.5 14.5L10 14l3.5 7 2-1-3.5-7L19 11.5z"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1"
        />
      </svg>
    </AbsoluteFill>
  );
};
