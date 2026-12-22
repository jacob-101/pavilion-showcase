import React, { useEffect, useRef, useState } from 'react';
import { Brand, BrandName, Icon } from './Marks';
import { ScaledStage } from './ScaledStage';
import { useTimeline } from './hooks';

const W = 416;
const H = 330;

const FeatureShell: React.FC<{
  title: string;
  body: string;
  className?: string;
  children: React.ReactNode;
}> = ({ title, body, className = '', children }) => (
  <article className={`mk-feat ${className}`}>
    <ScaledStage width={W} height={H} maxScale={1.15} className="mk-feat__vis">
      {children}
    </ScaledStage>
    <div className="mk-feat__text">
      <h3>{title}</h3>
      <p>{body}</p>
    </div>
  </article>
);

/* ------------------------------------------------------------------ */
/*  1. Connect in 5 Minutes — rails with packets flowing to the hub    */
/* ------------------------------------------------------------------ */

const TILES: { brand: BrandName; x: number; y: number; s: number; glyph?: number }[] = [
  { brand: 'mastercard', x: 73, y: 38, s: 60 },
  { brand: 'nmi', x: 178, y: 44, s: 48, glyph: 30 },
  { brand: 'visa', x: 330, y: 80, s: 86, glyph: 58 },
  { brand: 'shopify', x: 121, y: 131, s: 86, glyph: 50 },
  { brand: 'mesh', x: 231, y: 144, s: 82, glyph: 44 },
  { brand: 'amex', x: 329, y: 188, s: 56, glyph: 38 },
  { brand: 'paypal', x: 88, y: 232, s: 76, glyph: 44 },
  { brand: 'mastercard', x: 175, y: 268, s: 66, glyph: 40 },
  { brand: 'stripe', x: 263, y: 256, s: 86, glyph: 66 },
];

const RAILS: { d: string; dur: number; begin: number }[] = [
  { d: 'M103 42 H154', dur: 1.3, begin: 0 },
  { d: 'M202 44 H231 V103', dur: 1.6, begin: 0.9 },
  { d: 'M164 148 H190', dur: 1.1, begin: 0.4 },
  { d: 'M178 148 V235', dur: 1.5, begin: 1.6 },
  { d: 'M272 146 H318 V123', dur: 1.4, begin: 1.2 },
  { d: 'M318 146 V160', dur: 0.9, begin: 2.1 },
];

export const ConnectCard: React.FC<{ title?: string; body?: string; className?: string }> = ({
  title = 'Connect in 5 Minutes',
  body = 'One-click Integration with your payment processor. No code, no developers.',
  className,
}) => (
  <FeatureShell title={title} body={body} className={`mk-connect ${className ?? ''}`}>
    <svg className="mk-connect__rails" viewBox={`0 0 ${W} ${H}`} aria-hidden>
      {RAILS.map((r, i) => (
        <g key={i}>
          <path d={r.d} className="mk-connect__rail" />
          <circle r="7" className="mk-connect__halo">
            <animateMotion dur={`${r.dur * 1.8}s`} begin={`${r.begin}s`} repeatCount="indefinite" path={r.d} keyPoints="0;1;1" keyTimes="0;0.55;1" calcMode="linear" />
            <animate attributeName="opacity" values="0;0.35;0.35;0;0" keyTimes="0;0.08;0.5;0.56;1" dur={`${r.dur * 1.8}s`} begin={`${r.begin}s`} repeatCount="indefinite" />
          </circle>
          <circle r="3.6" className="mk-connect__packet">
            <animateMotion dur={`${r.dur * 1.8}s`} begin={`${r.begin}s`} repeatCount="indefinite" path={r.d} keyPoints="0;1;1" keyTimes="0;0.55;1" calcMode="linear" />
            <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.08;0.5;0.56;1" dur={`${r.dur * 1.8}s`} begin={`${r.begin}s`} repeatCount="indefinite" />
          </circle>
        </g>
      ))}
    </svg>
    {TILES.map((t, i) => (
      <div
        key={i}
        className={`mk-connect__tile${t.brand === 'mesh' ? ' mk-connect__tile--hub' : ''}`}
        style={{
          left: t.x - t.s / 2,
          top: t.y - t.s / 2,
          width: t.s,
          height: t.s,
          borderRadius: t.s * 0.27,
          animationDelay: `${i * 70}ms`,
        }}
      >
        <Brand brand={t.brand} size={t.glyph ?? t.s * 0.62} />
      </div>
    ))}
  </FeatureShell>
);

/* ------------------------------------------------------------------ */
/*  2. AI Monitors 24/7 — radar sweep finds blips, alerts tick upward  */
/* ------------------------------------------------------------------ */

const RCX = 208;
const RCY = 346;
const RINGS = [232, 180, 122, 64];
const SPOKES = [-78, -40, 0, 40, 78];
const polar = (deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [RCX + Math.cos(a) * r, RCY + Math.sin(a) * r] as const;
};
const ROW = 54;

interface Blip {
  id: number;
  x: number;
  y: number;
}

export const MonitorCard: React.FC<{
  title?: string;
  body?: string;
  alert?: string;
  intervalMs?: number;
  className?: string;
}> = ({
  title = 'AI Monitors 24/7',
  body = 'Our AI watches every transaction in real time and detects potential chargebacks.',
  alert = 'Chargeback Detected!',
  intervalMs = 2400,
  className,
}) => {
  const [n, setN] = useState(0);
  const [blips, setBlips] = useState<Blip[]>([]);
  const idRef = useRef(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      const deg = -62 + Math.random() * 124;
      const r = 70 + Math.random() * 130;
      const [x, y] = polar(deg, r);
      const blip = { id: (idRef.current += 1), x, y };
      setBlips((b) => [...b.slice(-3), blip]);
      window.setTimeout(() => setN((v) => v + 1), 380);
      window.setTimeout(() => setBlips((b) => b.filter((q) => q.id !== blip.id)), 2300);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  const wedgeA = polar(-16, 240);
  const wedgeB = polar(16, 240);

  return (
    <FeatureShell title={title} body={body} className={`mk-monitor ${className ?? ''}`}>
      <svg className="mk-monitor__radar" viewBox={`0 0 ${W} ${H}`} aria-hidden>
        <defs>
          {RINGS.map((r, i) => (
            <radialGradient key={r} id={`mk-rad-${i}`} cx={RCX} cy={RCY} r={r} gradientUnits="userSpaceOnUse">
              <stop offset="0.55" stopColor="#d8efff" stopOpacity={0.15 + i * 0.12} />
              <stop offset="1" stopColor="#b9e0ff" stopOpacity={0.35 + i * 0.14} />
            </radialGradient>
          ))}
          <linearGradient id="mk-rad-sweep" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#5fb2ff" stopOpacity="0.5" />
            <stop offset="1" stopColor="#5fb2ff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="mk-rad-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.72" stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id="mk-rad-mask">
            <rect width={W} height={H} fill="url(#mk-rad-fade)" />
          </mask>
        </defs>
        <g mask="url(#mk-rad-mask)">
          {RINGS.map((r, i) => (
            <circle key={r} cx={RCX} cy={RCY} r={r} fill={`url(#mk-rad-${i})`} className="mk-monitor__ring" />
          ))}
          <circle cx={RCX} cy={RCY} r={28} className="mk-monitor__core" />
          <g className="mk-monitor__sweep">
            <path d={`M${RCX} ${RCY} L${wedgeA[0]} ${wedgeA[1]} A240 240 0 0 1 ${wedgeB[0]} ${wedgeB[1]} Z`} fill="url(#mk-rad-sweep)" />
          </g>
          {SPOKES.map((deg) => {
            const [x, y] = polar(deg, RINGS[0]);
            return <line key={deg} x1={RCX} y1={RCY} x2={x} y2={y} className="mk-monitor__spoke" />;
          })}
          {SPOKES.flatMap((deg) =>
            [RINGS[1], RINGS[2]].map((r) => {
              const [x, y] = polar(deg, r);
              return <circle key={`${deg}-${r}`} cx={x} cy={y} r={3.2} className="mk-monitor__node" />;
            }),
          )}
          {blips.map((b) => (
            <g key={b.id} className="mk-monitor__blip">
              <circle cx={b.x} cy={b.y} r={12} className="mk-monitor__blip-ping" />
              <circle cx={b.x} cy={b.y} r={4.2} className="mk-monitor__blip-dot" />
            </g>
          ))}
        </g>
      </svg>
      <div className="mk-monitor__ticker">
        {[-1, 0, 1, 2].map((slot) => {
          const k = n + slot;
          return (
            <div
              key={k}
              className={`mk-monitor__alert mk-monitor__alert--s${slot}`}
              style={{ transform: `translate(-50%, ${48 + slot * ROW - 22}px)` }}
            >
              <span className="mk-monitor__alert-ico">
                <Icon name="siren" size={14} stroke={2.2} />
              </span>
              {alert}
            </div>
          );
        })}
      </div>
    </FeatureShell>
  );
};

/* ------------------------------------------------------------------ */
/*  3. Automatic Prevention — alert → refund → prevented               */
/* ------------------------------------------------------------------ */

type PPhase = 'idle' | 'alert' | 'processing' | 'prevented' | 'fade';
const P_STEPS: ReadonlyArray<readonly [number, PPhase]> = [
  [0, 'idle'],
  [700, 'alert'],
  [1600, 'processing'],
  [4200, 'prevented'],
  [6800, 'fade'],
];

export const PreventionCard: React.FC<{
  title?: string;
  body?: string;
  amount?: string;
  playing?: boolean;
  className?: string;
}> = ({
  title = 'Automatic Prevention',
  body = 'Automatically handle evidence, refunds, and dispute prevention before chargebacks hit.',
  amount = '$50.00',
  playing = true,
  className,
}) => {
  const { phase } = useTimeline(P_STEPS, 7500, { playing });
  const done = phase === 'prevented';
  return (
    <FeatureShell title={title} body={body} className={`mk-prevent ${className ?? ''}`}>
      <div className={`mk-prevent__box is-${phase}`}>
        <div className="mk-prevent__tx">
          <div className="mk-prevent__row">
            <span className="mk-prevent__sq mk-prevent__sq--visa">
              <Brand brand="visa" size={24} />
            </span>
            <span>Transaction amount</span>
            <b>{amount}</b>
          </div>
          <div className="mk-prevent__row">
            <span className="mk-prevent__sq mk-prevent__sq--ok">
              <span>
                <Icon name="check" size={11} stroke={3.2} />
              </span>
            </span>
            <span>Status</span>
            <b className="mk-prevent__ok">Successful</b>
          </div>
        </div>
        <div className="mk-prevent__panel">
          <span className="mk-prevent__dash mk-prevent__dash--l" />
          <span className="mk-prevent__dash mk-prevent__dash--r" />
          <div className="mk-prevent__icon">
            <span className="mk-prevent__pulse" />
            <span className="mk-prevent__glyph mk-prevent__glyph--alert">
              <Icon name="shieldAlert" size={30} stroke={2} />
            </span>
            <span className="mk-prevent__glyph mk-prevent__glyph--done">
              <Icon name="check" size={20} stroke={3} />
            </span>
          </div>
          <div className="mk-prevent__title">
            <span className="mk-prevent__t mk-prevent__t--alert">Dispute Alert Detected</span>
            <span className="mk-prevent__t mk-prevent__t--done">Chargeback Prevented</span>
          </div>
          <div className="mk-prevent__bar">
            <span />
          </div>
          <div className="mk-prevent__sub">
            <span className="mk-prevent__s mk-prevent__s--proc">
              <i className="mk-prevent__spin" /> Processing Refund...
            </span>
            <span className="mk-prevent__s mk-prevent__s--done">Refunded</span>
          </div>
        </div>
      </div>
      <span className="mk-prevent__sr" aria-live="polite">
        {done ? 'Chargeback prevented, refunded' : ''}
      </span>
    </FeatureShell>
  );
};

/* Convenience row with all three. */
export const ProtectionFeatures: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`mk-feats ${className}`}>
    <ConnectCard />
    <MonitorCard />
    <PreventionCard />
  </div>
);
