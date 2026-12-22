import React from 'react';
import { CookiePreferencesCard } from './CookiePreferencesCard';
import { FmTunerDial } from './FmTunerDial';

export interface PipAndTunerShowcaseProps {
  autoAnimate?: boolean;
}

export const PipAndTunerShowcase: React.FC<PipAndTunerShowcaseProps> = ({
  autoAnimate = true,
}) => {
  return (
    <main className="pt-showcase" aria-label="Pip Cookie Preferences and FM Radio Tuner showcase">
      <CookiePreferencesCard autoAnimate={autoAnimate} />
      <FmTunerDial autoAnimate={autoAnimate} />
    </main>
  );
};
