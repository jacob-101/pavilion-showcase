import React from 'react';
import {
  DrumPadsCard,
  MixerCard,
  SpectrumCard,
  TempoDialCard,
  VinylPlayerCard,
} from './AudioStudioCardsTop';
import {
  KeyboardCard,
  LoopEditorCard,
  OutputCard,
  StereoFieldCard,
} from './AudioStudioCardsBottom';

export interface AudioStudioShowcaseProps {
  autoAnimate?: boolean;
}

export const AudioStudioShowcase: React.FC<AudioStudioShowcaseProps> = ({ autoAnimate = true }) => {
  return (
    <section className="audio-stage" aria-label="Soft Signal dark audio studio bento grid">
      <div className="audio-grid">
        <div className="bento-span-2">
          <VinylPlayerCard autoAnimate={autoAnimate} />
        </div>
        <div className="bento-span-1">
          <SpectrumCard autoAnimate={autoAnimate} />
        </div>

        <div className="bento-span-1">
          <TempoDialCard autoAnimate={autoAnimate} />
        </div>
        <div className="bento-span-1">
          <DrumPadsCard autoAnimate={autoAnimate} />
        </div>
        <div className="bento-span-1">
          <MixerCard autoAnimate={autoAnimate} />
        </div>

        <div className="bento-span-1">
          <StereoFieldCard autoAnimate={autoAnimate} />
        </div>
        <div className="bento-span-2">
          <LoopEditorCard autoAnimate={autoAnimate} />
        </div>

        <div className="bento-span-2">
          <KeyboardCard autoAnimate={autoAnimate} />
        </div>
        <div className="bento-span-1">
          <OutputCard autoAnimate={autoAnimate} />
        </div>
      </div>
    </section>
  );
};
