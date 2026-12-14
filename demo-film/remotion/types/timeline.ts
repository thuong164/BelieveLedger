export type TimelineEventType =
  | 'scene_start'
  | 'scene_end'
  | 'move'
  | 'click'
  | 'zoom'
  | 'hold'
  | 'whoosh'
  | 'chime';

export interface TimelineEvent {
  frame: number;
  timeMs: number;
  type: TimelineEventType;
  scene?: number;
  label?: string;
  x?: number;
  y?: number;
  fromX?: number;
  fromY?: number;
  zoom?: number;
  clampedZoom?: number;
  durationFrames?: number;
}

export interface TimelineDocument {
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  videoSrc: string;
  events: TimelineEvent[];
  scenes: Array<{
    index: number;
    title: string;
    startFrame: number;
    endFrame: number;
  }>;
}

export const DEMO_FPS = 60;
export const DEMO_WIDTH = 1920;
export const DEMO_HEIGHT = 1080;
export const DEMO_DURATION_FRAMES = 7800;
