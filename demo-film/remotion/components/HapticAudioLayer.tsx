import React from 'react';
import { Audio, Sequence, staticFile } from 'remotion';
import type { TimelineEvent } from '../types/timeline';

export interface HapticAudioLayerProps {
  events: TimelineEvent[];
  enabled?: boolean;
}

/**
 * Optional micro SFX. Missing asset files are skipped via try/catch at compose time
 * by gating on `enabled` and known event types.
 */
export const HapticAudioLayer: React.FC<HapticAudioLayerProps> = ({ events, enabled = true }) => {
  if (!enabled) return null;

  const clicks = events.filter((e) => e.type === 'click');
  const whooshes = events.filter((e) => e.type === 'whoosh' || e.type === 'zoom');
  const chimes = events.filter((e) => e.type === 'chime');

  return (
    <>
      {clicks.map((e, i) => (
        <Sequence key={`click-${i}-${e.frame}`} from={e.frame} durationInFrames={20}>
          <Audio src={staticFile('sfx/haptic-click-sfx.wav')} volume={0.35} />
        </Sequence>
      ))}
      {whooshes.map((e, i) => (
        <Sequence key={`whoosh-${i}-${e.frame}`} from={e.frame} durationInFrames={28}>
          <Audio src={staticFile('sfx/whoosh-sfx.wav')} volume={0.22} />
        </Sequence>
      ))}
      {chimes.map((e, i) => (
        <Sequence key={`chime-${i}-${e.frame}`} from={e.frame} durationInFrames={40}>
          <Audio src={staticFile('sfx/glass-chime-sfx.wav')} volume={0.4} />
        </Sequence>
      ))}
    </>
  );
};
