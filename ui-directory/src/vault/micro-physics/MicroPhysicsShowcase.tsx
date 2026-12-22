import React from 'react';
import {
  CourierCard,
  FocusTimerCard,
  ReadingStreakCard,
  StudioMixCard,
  TapAndPayCard,
  VoiceAiCard,
} from './MicroPhysicsFirst';
import {
  FastChargeCard,
  FocusModeCard,
  ReleaseDeployCard,
  RenderingCard,
  SprintChecklistCard,
  StudioTempCard,
} from './MicroPhysicsSecond';

export interface MicroPhysicsShowcaseProps {
  autoAnimate?: boolean;
}

export const MicroPhysicsShowcase: React.FC<MicroPhysicsShowcaseProps> = ({
  autoAnimate = true,
}) => {
  return (
    <section className="mp-stage" aria-label="Micro-physics 12-widget bento grid">
      <div className="mp-grid">
        <FocusTimerCard autoAnimate={autoAnimate} />
        <TapAndPayCard autoAnimate={autoAnimate} />
        <VoiceAiCard autoAnimate={autoAnimate} />

        <ReadingStreakCard autoAnimate={autoAnimate} />
        <StudioMixCard autoAnimate={autoAnimate} />
        <CourierCard autoAnimate={autoAnimate} />

        <StudioTempCard autoAnimate={autoAnimate} />
        <ReleaseDeployCard autoAnimate={autoAnimate} />
        <FastChargeCard autoAnimate={autoAnimate} />

        <SprintChecklistCard autoAnimate={autoAnimate} />
        <RenderingCard autoAnimate={autoAnimate} />
        <FocusModeCard autoAnimate={autoAnimate} />
      </div>
    </section>
  );
};
