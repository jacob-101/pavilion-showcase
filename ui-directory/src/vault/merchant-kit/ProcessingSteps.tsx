import React, { useState } from 'react';
import { Brand, Icon, IconName, Mascot } from './Marks';
import { useInView, useTimeline } from './hooks';

type SPhase = 'wait' | 's1' | 'c1' | 's2' | 'c2' | 's3' | 'done' | 'rest';
const STEPS: ReadonlyArray<readonly [number, SPhase]> = [
  [0, 'wait'],
  [300, 's1'],
  [1900, 'c1'],
  [2600, 's2'],
  [4300, 'c2'],
  [5000, 's3'],
  [6600, 'done'],
  [11200, 'rest'],
];
const ORDER = STEPS.map(([, p]) => p);

const Check: React.FC<{ className?: string; size?: number }> = ({ className = '', size = 30 }) => (
  <span className={`mk-check ${className}`} style={{ width: size, height: size }}>
    <Icon name="check" size={size * 0.52} stroke={3.2} />
  </span>
);

/* Step 1 — application documents fan out, lines type in, check pops. */
const Paper: React.FC<{ className: string; children?: React.ReactNode }> = ({ className, children }) => (
  <div className={`mk-paper ${className}`}>
    <svg viewBox="0 0 116 150" width="116" height="150" aria-hidden>
      <defs>
        <linearGradient id="mk-paper-g" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#f1f1f3" />
        </linearGradient>
      </defs>
      <path d="M10 0H90L116 26V140A10 10 0 0 1 106 150H10A10 10 0 0 1 0 140V10A10 10 0 0 1 10 0Z" fill="url(#mk-paper-g)" />
      <path d="M90 0V18A8 8 0 0 0 98 26H116Z" fill="#e4e4e8" />
    </svg>
    {children}
  </div>
);

const DocsArt: React.FC = () => (
  <div className="mk-art mk-art--docs">
    <Paper className="mk-paper--l" />
    <Paper className="mk-paper--r" />
    <Paper className="mk-paper--front">
      <span className="mk-paper__line" style={{ width: 50, top: 30 }} />
      <span className="mk-paper__line" style={{ width: 78, top: 46 }} />
      <span className="mk-paper__logo">
        <Mascot size={26} color="#cfd0d4" eye="#f4f4f5" />
      </span>
    </Paper>
    <Check className="mk-art__check" />
  </div>
);

/* Step 2 — platform cards fan, puzzle pieces slide together, check pops. */
const PIECES: IconName[] = ['card', 'link', 'lock'];
const ConnectArt: React.FC = () => (
  <div className="mk-art mk-art--connect">
    <div className="mk-pcard mk-pcard--l">
      <Brand brand="wordpress" size={30} />
      <i />
    </div>
    <div className="mk-pcard mk-pcard--r">
      <span className="mk-pcard__pp">
        <Brand brand="paypal" size={28} />
      </span>
      <i />
    </div>
    <div className="mk-pcard mk-pcard--c">
      <span className="mk-pcard__shop">
        <Brand brand="shopify" size={40} />
      </span>
      <i />
      <i />
    </div>
    <div className="mk-pieces">
      {PIECES.map((p, i) => (
        <span key={p} className={`mk-piece mk-piece--${i}`}>
          <Icon name={p} size={18} stroke={1.8} />
        </span>
      ))}
    </div>
    <Check className="mk-art__check" />
  </div>
);

/* Step 3 — storefront goes live, card slides in, payment lands. */
const LiveArt: React.FC = () => (
  <div className="mk-art mk-art--live">
    <div className="mk-window">
      <span className="mk-window__lights">
        <i />
        <i />
        <i />
      </span>
      <span className="mk-window__line" style={{ width: 78 }} />
      <span className="mk-window__line" style={{ width: 54 }} />
      <Check className="mk-window__check" size={44} />
    </div>
    <div className="mk-ccard">
      <span className="mk-ccard__chip" />
      <span className="mk-ccard__num">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className="mk-ccard__mc">
        <Brand brand="mastercard" size={22} />
      </span>
    </div>
  </div>
);

const ITEMS = [
  {
    art: <DocsArt />,
    title: 'Fill Out Merchant Application',
    body: 'We review your business upfront and match you with the right merchant account.',
  },
  {
    art: <ConnectArt />,
    title: 'Get Approved & Connect',
    body: 'Connect Shopify, WooCommerce, or your custom checkout through NMI or Authorize.net.',
  },
  {
    art: <LiveArt />,
    title: 'Start Processing',
    body: 'Go live, accept payments, and keep your revenue moving through a processor you can rely on.',
  },
];

export interface ProcessingStepsProps {
  title?: [string, string];
  subtitle?: string;
  /** Replay the sequence after it finishes */
  loop?: boolean;
  className?: string;
}

export const ProcessingSteps: React.FC<ProcessingStepsProps> = ({
  title = ['Start Processing Again', 'In 48-72 Hours.'],
  subtitle = "Stripe, Shopify Payments, & PayPal weren't built for high risk, Apptics Pay is.",
  loop = true,
  className = '',
}) => {
  const [ref, inView] = useInView<HTMLElement>(0.3);
  const [replay, setReplay] = useState<Record<number, number>>({});
  const { phase } = useTimeline(STEPS, 11800, { playing: inView, loop });
  const p = ORDER.indexOf(phase);
  const stepOn = (i: number) => p >= ORDER.indexOf((['s1', 's2', 's3'] as const)[i]);
  const linkOn = (i: number) => p >= ORDER.indexOf((['c1', 'c2'] as const)[i]);

  return (
    <section ref={ref} className={`mk-steps${phase === 'rest' ? ' is-resting' : ''} ${className}`}>
      <h2 className="mk-steps__title">
        <span>{title[0]}</span>
        <span>{title[1]}</span>
      </h2>
      <p className="mk-steps__sub">{subtitle}</p>
      <ol className="mk-steps__row">
        {ITEMS.map((it, i) => (
          <React.Fragment key={it.title}>
            <li
              className={`mk-step${stepOn(i) ? ' is-on' : ''}`}
              onPointerEnter={() => stepOn(i) && setReplay((r) => ({ ...r, [i]: (r[i] ?? 0) + 1 }))}
            >
              <div className="mk-step__art" key={replay[i] ?? 0}>
                {it.art}
              </div>
              <h3>
                {i + 1}. {it.title}
              </h3>
              <p>{it.body}</p>
            </li>
            {i < 2 && (
              <li className={`mk-steps__link${linkOn(i) ? ' is-on' : ''}`} aria-hidden>
                <span />
              </li>
            )}
          </React.Fragment>
        ))}
      </ol>
      <button type="button" className="mk-btn mk-btn--green mk-steps__cta">
        <Icon name="video" size={18} stroke={2} /> Book a Call
      </button>
    </section>
  );
};
