import React, { useEffect, useRef, useState } from 'react';
import { Brand, BrandName, Icon, IconName, Mascot } from './Marks';
import { ScaledStage } from './ScaledStage';
import { useAnimatedNumber } from './hooks';

export type ProductId = 'checkout' | 'pay' | 'shield';

interface Feature {
  icon: IconName;
  title: string;
  body: string;
}

interface Product {
  id: ProductId;
  name: string;
  title: string[];
  body: string;
  features: Feature[];
}

export const PRODUCTS: Product[] = [
  {
    id: 'checkout',
    name: 'Apptics Checkout',
    title: ['Make More', 'Money From Every', 'Single Order'],
    body: "Every order is worth more than you're capturing. Apptics Checkout is the infrastructure behind higher CVR, increased AOV, and scalable recurring revenue for brands that refuse to leave money on the table.",
    features: [
      { icon: 'chart', title: 'Increase AOV', body: 'Smart offers and upgrades that boost order value.' },
      { icon: 'rocket', title: 'Boost Conversion', body: 'Optimized checkout flows that convert more buyers.' },
      { icon: 'cash', title: 'Scale Revenue', body: 'Infrastructure built to grow with your brand.' },
    ],
  },
  {
    id: 'pay',
    name: 'Apptics Pay',
    title: ['Payment Infrastructure', 'Built For High-Volume', 'eCommerce Brands.'],
    body: 'Stripe and Shopify Payments are built for everyone. Apptics Payments is built for you. Get dedicated merchant accounts, seamless integrations, and white-glove support built for the scale you are operating at.',
    features: [
      { icon: 'plug', title: 'Plug In Anywhere', body: 'Connect to Shopify, WooCommerce, CRMs, and 50+ tools in minutes.' },
      { icon: 'userCheck', title: 'Merchant Accounts That Last', body: 'Pre-underwritten accounts with no surprise shutdowns or holds.' },
      { icon: 'phone', title: 'Apple Pay & Google Pay Ready', body: 'One-tap express checkouts with full Apple Pay and Google Pay support.' },
    ],
  },
  {
    id: 'shield',
    name: 'Apptics Shield',
    title: ['Enterprise Grade', 'Chargeback Protection', 'At The Lowest Rates.'],
    body: "A high chargeback ratio gets your merchant account terminated and your Shopify store shut down. Apptics Shield gives you the same enterprise-grade RDR and Ethoca alert access used by the world's largest ecommerce brands.",
    features: [
      { icon: 'shieldUser', title: 'Protect Processing', body: 'Keep ratios clean before processors flag your account.' },
      { icon: 'card', title: 'Reduce Chargebacks', body: 'Stop disputes early with RDR, Ethoca, and Order Insights.' },
      { icon: 'list', title: 'Trusted Infrastructure', body: 'Proven dispute rails used by high-volume brands.' },
    ],
  },
];

const ProductGlyph: React.FC<{ id: ProductId; size?: number }> = ({ id, size = 26 }) =>
  id === 'checkout' ? (
    <Mascot size={size} color="currentColor" eye="var(--mk-glyph-eye, #fff)" />
  ) : (
    <Icon name={id === 'pay' ? 'wallet' : 'shield'} size={size} stroke={2.2} />
  );

/* ------------------------------------------------------------------ */
/*  Dock: three app icons with hover magnification + autoplay progress */
/* ------------------------------------------------------------------ */

const Dock: React.FC<{
  active: ProductId;
  onPick: (id: ProductId) => void;
  autoPlay: boolean;
  intervalMs: number;
  cycleKey: number;
  onAdvance: () => void;
}> = ({ active, onPick, autoPlay, intervalMs, cycleKey, onAdvance }) => {
  const [px, setPx] = useState<number | null>(null);
  const centers = [41, 113, 185];
  return (
    <div
      className="mk-dock"
      role="tablist"
      aria-label="Products"
      onPointerMove={(e) => setPx(e.clientX - e.currentTarget.getBoundingClientRect().left)}
      onPointerLeave={() => setPx(null)}
    >
      {PRODUCTS.map((p, i) => {
        const isActive = p.id === active;
        const near = px == null ? 0 : Math.max(0, 1 - Math.abs(px - centers[i]) / 96);
        const scale = (isActive ? 1.2 : 1) + near * 0.16;
        return (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-label={p.name}
            className={`mk-dock__app mk-dock__app--${p.id}${isActive ? ' is-active' : ''}`}
            style={{ '--mag': scale } as React.CSSProperties}
            onClick={() => onPick(p.id)}
          >
            <span className="mk-dock__tip">{p.name}</span>
            <span className="mk-dock__tile">
              <ProductGlyph id={p.id} />
            </span>
            {isActive && autoPlay && (
              <span className="mk-dock__progress" aria-hidden>
                <span
                  key={cycleKey}
                  style={{ animationDuration: `${intervalMs}ms` }}
                  onAnimationEnd={onAdvance}
                />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  Visual 1 — Shield                                                  */
/* ------------------------------------------------------------------ */

const SHIELD_PATH =
  'M150 8c34 18 78 28 124 30 6 0 10 5 10 11v112c0 92-58 160-134 196C74 321 16 253 16 161V49c0-6 4-11 10-11C72 36 116 26 150 8z';

const ShieldVisual: React.FC<{ active: boolean }> = ({ active }) => {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  return (
    <div
      className="mk-shieldv"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setTilt({ x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 });
      }}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
    >
      <div className="mk-shieldv__dots" />
      <svg className="mk-shieldv__outline mk-shieldv__outline--2" viewBox="0 0 300 360" aria-hidden>
        <path d={SHIELD_PATH} />
      </svg>
      <svg className="mk-shieldv__outline mk-shieldv__outline--1" viewBox="0 0 300 360" aria-hidden>
        <path d={SHIELD_PATH} />
      </svg>
      <svg className="mk-shieldv__burst" viewBox="0 0 300 360" aria-hidden>
        <path d={SHIELD_PATH} />
      </svg>
      <div
        className="mk-shieldv__body"
        style={{ transform: `rotateY(${tilt.x * 16}deg) rotateX(${-tilt.y * 12}deg)` }}
      >
        <svg viewBox="0 0 300 360" className="mk-shieldv__svg" aria-hidden>
          <defs>
            <linearGradient id="mk-sh-rim" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.55" stopColor="#f1f1f3" />
              <stop offset="1" stopColor="#d9d9de" />
            </linearGradient>
            <linearGradient id="mk-sh-face" x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0" stopColor="#fdfdfd" />
              <stop offset="1" stopColor="#ececef" />
            </linearGradient>
            <filter id="mk-sh-inner" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="4" />
            </filter>
          </defs>
          <path d={SHIELD_PATH} fill="url(#mk-sh-rim)" />
          <path
            d={SHIELD_PATH}
            transform="translate(150 182) scale(0.8) translate(-150 -182)"
            fill="#d6d6db"
            filter="url(#mk-sh-inner)"
            opacity="0.7"
          />
          <path d={SHIELD_PATH} transform="translate(150 180) scale(0.8) translate(-150 -180)" fill="url(#mk-sh-face)" />
          <path
            d="M150 26c30 15 70 24 112 27"
            stroke="#fff"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
            opacity="0.9"
          />
        </svg>
        <div className="mk-shieldv__mascot">
          <Mascot size={136} color="#232325" />
        </div>
      </div>

      <div className={`mk-chip mk-chip--alert${active ? ' is-in' : ''}`} style={{ left: 420, top: 34 }}>
        <span className="mk-chip__badge">
          <Icon name="alert" size={14} stroke={2.4} />
        </span>
        Chargeback Detected!
      </div>
      <div className={`mk-chip mk-chip--d2${active ? ' is-in' : ''}`} style={{ left: 478, top: 400 }}>
        <span className="mk-chip__ico">
          <Icon name="shield" size={18} stroke={2.4} />
        </span>
        Shield Active
      </div>
      <div className={`mk-chip mk-chip--d3${active ? ' is-in' : ''}`} style={{ left: -12, top: 444 }}>
        <span className="mk-chip__ico">
          <Icon name="trend" size={18} stroke={2.2} />
        </span>
        RDR Protected
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  Visual 2 — Pay (card + orbiting rails)                             */
/* ------------------------------------------------------------------ */

const ORBIT: BrandName[] = ['mesh', 'hourglass', 'paypal', 'mesh', 'mastercard', 'visa'];
const CARD_NUMBER = '4835 3245 1997 1228';

const PayVisual: React.FC<{ active: boolean }> = ({ active }) => {
  const orbitRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [digits, setDigits] = useState(CARD_NUMBER);

  // Orbit: positions on a tilted ellipse, nearer icons larger + sharper.
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const base = -1.9 + ((now - t0) / 1000) * 0.16;
      orbitRefs.current.forEach((el, i) => {
        if (!el) return;
        const a = base + (i / ORBIT.length) * Math.PI * 2;
        const x = 355 + Math.cos(a) * 288;
        const y = 300 + Math.sin(a) * 232;
        const depth = (Math.sin(a) + 1) / 2; // 0 top → 1 bottom
        const s = 0.92 + (1 - Math.abs(Math.sin(a + 1.1))) * 0.12;
        el.style.transform = `translate(${x - 31}px, ${y - 31}px) scale(${s})`;
        el.style.opacity = String(depth > 0.82 ? 1 - (depth - 0.82) * 2.6 : 1);
        el.style.filter = depth > 0.82 ? `blur(${(depth - 0.82) * 9}px)` : 'none';
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  // Card number scrambles into place on activation.
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const id = window.setInterval(() => {
      frame += 1;
      setDigits(
        CARD_NUMBER.split('')
          .map((ch, i) => (ch === ' ' || i < frame * 1.4 ? ch : String(Math.floor(Math.random() * 10))))
          .join(''),
      );
      if (frame * 1.4 > CARD_NUMBER.length) window.clearInterval(id);
    }, 45);
    return () => window.clearInterval(id);
  }, [active]);

  return (
    <div
      className="mk-payv"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setTilt({ x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 });
      }}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
    >
      <svg className="mk-payv__ring" viewBox="0 0 700 560" aria-hidden>
        <ellipse cx="355" cy="300" rx="288" ry="232" />
        <ellipse cx="355" cy="300" rx="226" ry="182" className="mk-payv__ring-inner" />
      </svg>
      {ORBIT.map((b, i) => (
        <div
          key={i}
          className="mk-payv__rail"
          ref={(el) => {
            orbitRefs.current[i] = el;
          }}
        >
          <Brand brand={b} size={b === 'visa' ? 44 : 34} />
        </div>
      ))}
      <div
        className="mk-payv__cards"
        style={{ transform: `rotateY(${tilt.x * 18}deg) rotateX(${-tilt.y * 14}deg)` }}
      >
        <div className="mk-payv__back" />
        <div className="mk-payv__card">
          <span className="mk-payv__shine" />
          <span className="mk-payv__mark">
            apptics<sup>®</sup>
          </span>
          <span className="mk-payv__nfc">
            <Icon name="contactless" size={30} stroke={2} />
          </span>
          <span className="mk-payv__num">{digits}</span>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  Visual 3 — Checkout (live overview dashboard)                      */
/* ------------------------------------------------------------------ */

const SERIES = [4.6, 8.2, 5.2, 10.6, 6.4, 9.2, 5.6, 10.9, 9.2, 13.4, 9.6, 14.1, 11.3, 13.6, 15.4];
const X0 = 46;
const X1 = 446;
const Y0 = 150; // value 0
const Y1 = 20; // value 20K
const pt = (v: number, i: number) => [X0 + (i / (SERIES.length - 1)) * (X1 - X0), Y0 - (v / 20) * (Y0 - Y1)] as const;

function smoothPath(values: number[]) {
  const p = values.map(pt);
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i += 1) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}
const LINE = smoothPath(SERIES);
const AREA = `${LINE} L${X1} ${Y0} L${X0} ${Y0} Z`;
const LAST = pt(SERIES[SERIES.length - 1], SERIES.length - 1);

const EVENTS = [
  { label: 'New Subscriber', amount: 30 },
  { label: 'Upsell Accepted', amount: 18 },
  { label: 'New Order', amount: 93 },
  { label: 'Bundle Added', amount: 42 },
];

const fmtUsd = (n: number, d = 0) =>
  '$' + n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

const CheckoutVisual: React.FC<{ active: boolean }> = ({ active }) => {
  const [evt, setEvt] = useState(0);
  // Each toast adds its amount to total sales.
  let bonus = 0;
  for (let k = 1; k <= evt; k += 1) bonus += EVENTS[k % EVENTS.length].amount;

  useEffect(() => {
    if (!active) {
      setEvt(0);
      return;
    }
    const id = window.setInterval(() => setEvt((e) => e + 1), 2600);
    return () => window.clearInterval(id);
  }, [active]);

  const sales = useAnimatedNumber(active ? 137000 + bonus : 0, active && bonus ? 600 : 1400);
  const aov = useAnimatedNumber(active ? 93.43 : 0, 1400);
  const cvr = useAnimatedNumber(active ? 3.7 : 0, 1400);
  const rpv = useAnimatedNumber(active ? 4.19 : 0, 1400);
  const e = EVENTS[evt % EVENTS.length];

  return (
    <div className="mk-chkv">
      <span className="mk-chkv__ghost" aria-hidden>
        CVR
      </span>
      <div className="mk-chkv__board">
        <div className="mk-chkv__head">
          <b>Overview</b>
          <span className="mk-chkv__range">
            Last 30 days <Icon name="chevron" size={11} stroke={2.4} style={{ transform: 'rotate(90deg)' }} />
          </span>
        </div>
        <div className="mk-chkv__kpis">
          {[
            ['Total sales', fmtUsd(sales), '1.046%'],
            ['Average order value', fmtUsd(aov, 2), '8.21%'],
            ['Conversion rate', `${cvr.toFixed(2)}%`, '0.71%'],
            ['Revenue per visitor', fmtUsd(rpv, 2), '6.35%'],
          ].map(([k, v, d], i) => (
            <div key={i === 0 ? `k0-${evt}` : k} className={`mk-chkv__kpi${i === 0 && evt ? ' is-bump' : ''}`}>
              <small>{k}</small>
              <strong>{v}</strong>
              <em>↑ {d}</em>
            </div>
          ))}
        </div>
        <div className="mk-chkv__chart">
          <b>Sales over time</b>
          <svg viewBox="0 0 460 184" aria-hidden>
            <defs>
              <linearGradient id="mk-chk-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#3b8cf6" stopOpacity="0.24" />
                <stop offset="1" stopColor="#3b8cf6" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, 5, 10, 15, 20].map((v) => {
              const y = Y0 - (v / 20) * (Y0 - Y1);
              return (
                <g key={v}>
                  <line x1={X0} x2={X1} y1={y} y2={y} className="mk-chkv__grid" />
                  <text x={X0 - 10} y={y + 4} textAnchor="end" className="mk-chkv__axis">
                    {v ? `${v}K` : '0'}
                  </text>
                </g>
              );
            })}
            {['Apr 18', 'Apr 25', 'May 2', 'May 9', 'May 16'].map((l, i) => (
              <text key={l} x={X0 + 14 + i * 92} y={176} textAnchor="middle" className="mk-chkv__axis">
                {l}
              </text>
            ))}
            <path d={AREA} fill="url(#mk-chk-area)" className="mk-chkv__area" />
            <path d={LINE} pathLength={1} className="mk-chkv__line" />
            <circle cx={LAST[0]} cy={LAST[1]} r="11" className="mk-chkv__ping" key={`p${evt}`} />
            <circle cx={LAST[0]} cy={LAST[1]} r="5" className="mk-chkv__dot" />
          </svg>
        </div>
      </div>
      <div className="mk-chkv__cart">
        <Icon name="cart" size={30} stroke={2.2} />
      </div>
      <div className="mk-chkv__toastwrap">
        <div className="mk-chkv__toast" key={evt}>
          <Brand brand="shopify" size={30} />
          <span>
            <b>Shopify</b>
            <small>
              {e.label} - ${e.amount}
            </small>
          </span>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  The section                                                        */
/* ------------------------------------------------------------------ */

export interface ProductSwitcherProps {
  initial?: ProductId;
  /** Cycle products on a timer (pauses while hovered) */
  autoPlay?: boolean;
  intervalMs?: number;
  className?: string;
}

export const ProductSwitcher: React.FC<ProductSwitcherProps> = ({
  initial = 'shield',
  autoPlay = true,
  intervalMs = 6000,
  className = '',
}) => {
  const [active, setActive] = useState<ProductId>(initial);
  const [cycleKey, setCycleKey] = useState(0);
  const pick = (id: ProductId) => {
    setActive(id);
    setCycleKey((k) => k + 1);
  };
  const advance = () => {
    const i = PRODUCTS.findIndex((p) => p.id === active);
    pick(PRODUCTS[(i + 1) % PRODUCTS.length].id);
  };

  return (
    <section className={`mk-hero mk-hero--${active} ${className}`}>
      <div className="mk-hero__sky" aria-hidden />
      <Dock
        active={active}
        onPick={pick}
        autoPlay={autoPlay}
        intervalMs={intervalMs}
        cycleKey={cycleKey}
        onAdvance={advance}
      />
      <div className="mk-hero__card">
        {PRODUCTS.map((p) => (
          <div key={p.id} className={`mk-hero__wash mk-hero__wash--${p.id}${p.id === active ? ' is-active' : ''}`} />
        ))}
        <div className="mk-hero__main">
          <div className="mk-hero__copystack">
            {PRODUCTS.map((p) => (
              <div
                key={p.id}
                className={`mk-hero__copy mk-tone--${p.id}${p.id === active ? ' is-active' : ''}`}
                aria-hidden={p.id !== active}
              >
                <span className="mk-hero__eyebrow">
                  <ProductGlyph id={p.id} size={18} />
                  {p.name.toUpperCase()}
                </span>
                <h2>
                  {p.title.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </h2>
                <p>{p.body}</p>
                <button type="button" className="mk-hero__cta" tabIndex={p.id === active ? 0 : -1}>
                  Learn More <Icon name="chevron" size={16} stroke={2.4} />
                </button>
              </div>
            ))}
          </div>
          <ScaledStage width={700} height={556} maxScale={1} className="mk-hero__visual" overflow="visible">
            <div className={`mk-hero__vis${active === 'checkout' ? ' is-active' : ''}`}>
              <CheckoutVisual active={active === 'checkout'} />
            </div>
            <div className={`mk-hero__vis${active === 'pay' ? ' is-active' : ''}`}>
              <PayVisual active={active === 'pay'} />
            </div>
            <div className={`mk-hero__vis${active === 'shield' ? ' is-active' : ''}`}>
              <ShieldVisual active={active === 'shield'} />
            </div>
          </ScaledStage>
        </div>
        <div className="mk-hero__featstack">
          {PRODUCTS.map((p) => (
            <ul
              key={p.id}
              className={`mk-hero__features mk-tone--${p.id}${p.id === active ? ' is-active' : ''}`}
              aria-hidden={p.id !== active}
            >
              {p.features.map((f) => (
                <li key={f.title}>
                  <Icon name={f.icon} size={24} stroke={1.7} />
                  <span>
                    <b>{f.title}</b>
                    {f.body}
                  </span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
};
