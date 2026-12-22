import React, { useState } from 'react';
import { SkyFlyApp } from './SkyFlyApp';
import type { ScreenId } from './shared';
import './skyfly.css';

export interface SkyFlyShowcaseProps {
  autoAnimate?: boolean;
}

const PHONES: Array<{ screen: ScreenId; num: string; title: string; hint: string }> = [
  { screen: 'onboarding', num: '01', title: 'Onboarding', hint: 'Drag the orange handle past 80% to take off' },
  { screen: 'home', num: '02', title: 'Home', hint: 'Tabs, swap, date & passengers, AI bar, mic, search' },
  { screen: 'details', num: '03', title: 'Flight details', hint: 'Live gauge, copy, change date, cancel, vouchers' },
];

const Phone: React.FC<{ spec: (typeof PHONES)[number]; autoAnimate: boolean; mid: boolean }> = ({ spec, autoAnimate, mid }) => {
  const [run, setRun] = useState(0);
  return (
    <div className={`sf-stage__col${mid ? ' sf-stage__col--mid' : ''}`}>
      <SkyFlyApp
        key={run}
        initialScreen={spec.screen}
        autoAnimate={autoAnimate}
        label={`SkyFly — ${spec.title}`}
      />
      <div className="sf-stage__caption">
        <span className="sf-stage__num">{spec.num}</span>
        <div>
          <b>{spec.title}</b>
          {spec.hint}
        </div>
        <button
          type="button"
          className="sf-stage__reset"
          aria-label={`Reset the ${spec.title} phone`}
          title="Reset"
          onClick={() => setRun((n) => n + 1)}
        >
          ↺
        </button>
      </div>
    </div>
  );
};

/** Three live SkyFly phones: onboarding, home and flight details. */
export const SkyFlyShowcase: React.FC<SkyFlyShowcaseProps> = ({ autoAnimate = true }) => (
  <main className="sf-stage" aria-label="SkyFly — flight booking app">
    <div className="sf-stage__row">
      {PHONES.map((p, i) => (
        <Phone key={p.screen} spec={p} autoAnimate={autoAnimate} mid={i === 1} />
      ))}
    </div>
  </main>
);
