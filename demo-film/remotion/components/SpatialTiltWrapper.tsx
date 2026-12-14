import React from 'react';

export interface SpatialTiltWrapperProps {
  active: boolean;
  children: React.ReactNode;
}

export const SpatialTiltWrapper: React.FC<SpatialTiltWrapperProps> = ({ active, children }) => {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        perspective: active ? 1200 : undefined,
        transformStyle: 'preserve-3d',
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          transform: active ? 'rotateX(4deg) rotateY(-2deg)' : 'none',
          transition: 'transform 400ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {children}
      </div>
    </div>
  );
};
