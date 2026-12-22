import React, { useEffect, useState } from 'react';
import { PromisesToPayCard } from './PromisesToPayCard';
import { DEFAULT_QUICK_ACTIONS, QuickActionsOverlay } from './QuickActionsOverlay';

export interface QuickActionsShowcaseProps {
  autoAnimate?: boolean;
}

const PERIODS = ['7D', '30D', '90D', 'YTD'] as const;

export const QuickActionsShowcase: React.FC<QuickActionsShowcaseProps> = ({
  autoAnimate = true,
}) => {
  const [open, setOpen] = useState(false);
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('30D');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [manual, setManual] = useState(false);

  // Faithful demo cycle matching the 6.7s reference video: open -> sweep hover 4 cards -> close
  useEffect(() => {
    if (!autoAnimate || manual) return;
    let step = 0;
    const sequence = [
      () => {
        setOpen(true);
        setHighlightedId('invoice');
      },
      () => setHighlightedId('plan'),
      () => setHighlightedId('agent'),
      () => setHighlightedId('chase'),
      () => {
        setOpen(false);
        setHighlightedId(null);
      },
      () => {
        setOpen(false);
        setHighlightedId(null);
      },
    ];
    const timer = window.setInterval(() => {
      sequence[step % sequence.length]();
      step += 1;
    }, 1100);
    return () => window.clearInterval(timer);
  }, [autoAnimate, manual]);

  const handleToggle = (next: boolean) => {
    setManual(true);
    setHighlightedId(null);
    setOpen(next);
  };

  return (
    <section className="qa-stage" aria-label="Quick actions morphing overlay showcase">
      <div className="qa-window">
        <div className={`qa-dashboard ${open ? 'is-blurred' : ''}`}>
          {/* Top bar */}
          <div className="qa-topbar">
            <span className="qa-nav-pill">Customers</span>

            <div className="qa-topbar__right">
              <button
                type="button"
                className="qa-plus-trigger"
                aria-label="Open quick actions"
                onClick={() => handleToggle(true)}
              >
                +
              </button>

              <div className="qa-search">
                <span>Search</span>
                <kbd>⌘K</kbd>
              </div>

              <div className="qa-avatars" aria-hidden="true">
                <span className="qa-avatar" style={{ background: '#bdb4e8' }}>
                  MO
                </span>
                <span className="qa-avatar" style={{ background: '#f5cbb8' }}>
                  AK
                </span>
                <span className="qa-avatar" style={{ background: '#e0ddd3' }}>
                  JS
                </span>
              </div>

              <span className="qa-bell" aria-hidden="true">
                <span className="qa-bell__dot" />
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                  <path
                    d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM13.73 21a2 2 0 0 1-3.46 0"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </div>
          </div>

          {/* Filter controls */}
          <div className="qa-filterbar">
            <div className="qa-period-group" role="tablist">
              {PERIODS.map((p) => (
                <button
                  key={p}
                  type="button"
                  role="tab"
                  aria-selected={period === p}
                  className={`qa-period-btn ${period === p ? 'is-active' : ''}`}
                  onClick={() => setPeriod(p)}
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="qa-date-pill">Nov 1 – Nov 30</div>
            <button type="button" className="qa-export-btn">
              ↓ Export
            </button>
          </div>

          {/* Metric cards row */}
          <div className="qa-cards-row">
            <div className="qa-side-peek" aria-hidden="true">
              <span className="promises-card__arrow">↗</span>
              <div className="qa-dot-grid">
                {Array.from({ length: 30 }, (_, i) => (
                  <span key={i} />
                ))}
              </div>
            </div>

            <PromisesToPayCard />
          </div>

          {/* Lower visual cards */}
          <div className="qa-bottom-row" aria-hidden="true">
            <div className="qa-sky-tile" />
            <div className="qa-field-tile">
              <span>Settlement field</span>
              <div className="qa-field-stars">
                {`. .   .   .     .\n   . .       *    .\n          * * *\n     + *  * * * * *\n       .   .  . .`}
              </div>
            </div>
          </div>
        </div>

        {/* Morphing frosted quick-actions overlay */}
        <QuickActionsOverlay
          open={open}
          onClose={() => handleToggle(false)}
          highlightedId={highlightedId}
          actions={DEFAULT_QUICK_ACTIONS}
        />
      </div>
    </section>
  );
};
