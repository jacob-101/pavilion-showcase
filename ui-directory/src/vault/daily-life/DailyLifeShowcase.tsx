import React from 'react';
import {
  AlarmCard,
  NowPlayingCard,
  PourOverCard,
  StepsCard,
  ToWorkCard,
  WeatherCard,
} from './DailyLifeCardsFirst';
import {
  ClimateCard,
  FrontDoorCard,
  HydrationCard,
  MessagesCard,
  RemindersCard,
  WalletCard,
} from './DailyLifeCardsSecond';

export interface DailyLifeShowcaseProps {
  autoAnimate?: boolean;
}

export const DailyLifeShowcase: React.FC<DailyLifeShowcaseProps> = ({ autoAnimate = true }) => {
  return (
    <section className="dl-stage" aria-label="Daily life 12-widget bento grid">
      <div className="dl-grid">
        <AlarmCard autoAnimate={autoAnimate} />
        <WeatherCard autoAnimate={autoAnimate} />
        <PourOverCard autoAnimate={autoAnimate} />

        <ToWorkCard autoAnimate={autoAnimate} />
        <NowPlayingCard autoAnimate={autoAnimate} />
        <StepsCard autoAnimate={autoAnimate} />

        <ClimateCard autoAnimate={autoAnimate} />
        <MessagesCard autoAnimate={autoAnimate} />
        <HydrationCard autoAnimate={autoAnimate} />

        <WalletCard autoAnimate={autoAnimate} />
        <RemindersCard autoAnimate={autoAnimate} />
        <FrontDoorCard autoAnimate={autoAnimate} />
      </div>
    </section>
  );
};
