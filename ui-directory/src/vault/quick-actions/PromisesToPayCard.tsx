import React from 'react';
import './quick-actions.css';

export interface PromisesToPayCardProps {
  amount?: string;
  customersCount?: number;
  kept?: number;
  dueToday?: number;
  upcoming?: number;
  className?: string;
}

export const PromisesToPayCard: React.FC<PromisesToPayCardProps> = ({
  amount = '$96.3k',
  customersCount = 14,
  kept = 9,
  dueToday = 2,
  upcoming = 3,
  className = '',
}) => {
  return (
    <article className={`promises-card ${className}`.trim()} aria-label={`Promises to pay ${amount}`}>
      <header className="promises-card__head">
        <span className="promises-card__title">Promises to pay</span>
        <span className="promises-card__arrow" aria-hidden="true">
          ↗
        </span>
      </header>

      <div className="promises-card__kpi">
        <span className="promises-card__amount">{amount}</span>
        <span className="promises-card__count">{customersCount} customers</span>
      </div>

      <div className="promises-card__dots" aria-hidden="true">
        {Array.from({ length: kept }, (_, i) => (
          <span key={`k-${i}`} className="promises-dot promises-dot--kept" />
        ))}
        {Array.from({ length: dueToday }, (_, i) => (
          <span key={`d-${i}`} className="promises-dot promises-dot--due" />
        ))}
        {Array.from({ length: upcoming }, (_, i) => (
          <span key={`u-${i}`} className="promises-dot promises-dot--upcoming" />
        ))}
      </div>

      <footer className="promises-card__legend">
        <span>{kept} kept</span>
        <span className="promises-card__legend-due">{dueToday} due today</span>
        <span>{upcoming} upcoming</span>
      </footer>
    </article>
  );
};
