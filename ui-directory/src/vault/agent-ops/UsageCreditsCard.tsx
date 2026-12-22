import React, { useEffect, useMemo, useState } from 'react';
import { fmtInt, seeded, useAnimatedNumber } from './hooks';
import './agent-ops.css';

type PeriodId = 'this' | 'last' | 'week';

interface UsageRow {
  key: string;
  label: string;
  value: number;
  color: string;
}

interface PeriodDef {
  label: string;
  rows: UsageRow[];
  /** Daily usage; `null` = day still to come */
  daily: Array<number | null>;
  firstDay: Date;
  seats: number;
  storage: number;
  projects: number;
}

export interface UsageCreditsCardProps {
  workspace?: string;
  plan?: string;
  resetsIn?: string;
  limit?: number;
  seatLimit?: number;
  storageLimitGb?: number;
  autoAnimate?: boolean;
  onUpgrade?: () => void;
  className?: string;
}

const COLORS = { chat: '#3d9bff', search: '#3468d4', image: '#2a4f9c', api: '#22396a' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Spreads `total` over `days` bumpy days (deterministic). */
function spread(total: number, days: number, seed: number, pin?: { index: number; value: number }, trend = 0) {
  const rand = seeded(seed);
  const raw = Array.from(
    { length: days },
    (_, i) => (0.55 + rand() * 0.9 + Math.sin(i * 0.9) * 0.12) * (1 + (trend * i) / Math.max(1, days - 1)),
  );
  if (pin) raw[pin.index] = 0;
  const rest = total - (pin?.value ?? 0);
  const sum = raw.reduce((a, b) => a + b, 0);
  let out = raw.map((v) => Math.round((v / sum) * rest));
  if (pin) out[pin.index] = pin.value;
  const drift = total - out.reduce((a, b) => a + b, 0);
  const fix = out.findIndex((_, i) => i !== pin?.index);
  out[fix] += drift;
  return out;
}

const day = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d));

const PERIODS: Record<PeriodId, PeriodDef> = {
  this: {
    label: 'This month',
    rows: [
      { key: 'chat', label: 'Chat', value: 3980, color: COLORS.chat },
      { key: 'search', label: 'Search', value: 1640, color: COLORS.search },
      { key: 'image', label: 'Image', value: 1120, color: COLORS.image },
      { key: 'api', label: 'API', value: 680, color: COLORS.api },
    ],
    daily: [...spread(7420, 22, 11), ...Array(8).fill(null)],
    firstDay: day(2026, 10, 28),
    seats: 8,
    storage: 3.2,
    projects: 12,
  },
  last: {
    label: 'Last month',
    rows: [
      { key: 'chat', label: 'Chat', value: 5210, color: COLORS.chat },
      { key: 'search', label: 'Search', value: 2140, color: COLORS.search },
      { key: 'image', label: 'Image', value: 1690, color: COLORS.image },
      { key: 'api', label: 'API', value: 960, color: COLORS.api },
    ],
    daily: spread(10000, 30, 29, undefined, 0.5),
    firstDay: day(2026, 9, 29),
    seats: 10,
    storage: 2.9,
    projects: 11,
  },
  week: {
    label: '7 days',
    rows: [
      { key: 'chat', label: 'Chat', value: 1260, color: COLORS.chat },
      { key: 'search', label: 'Search', value: 540, color: COLORS.search },
      { key: 'api', label: 'API', value: 340, color: COLORS.api },
    ],
    daily: spread(2140, 7, 7, { index: 3, value: 331 }),
    firstDay: day(2026, 11, 13),
    seats: 8,
    storage: 3.2,
    projects: 12,
  },
};

const dateAt = (p: PeriodDef, i: number) => {
  const d = new Date(p.firstDay.getTime() + i * 86400000);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
};

const Num: React.FC<{ value: number; decimals?: number }> = ({ value, decimals = 0 }) => {
  const v = useAnimatedNumber(value, 700);
  return <>{decimals ? v.toFixed(decimals) : fmtInt(v)}</>;
};

type Hover = { kind: 'seg'; key: string } | { kind: 'day'; index: number } | null;

const DEMO: Array<{ period: PeriodId; hover: Hover }> = [
  { period: 'this', hover: null },
  { period: 'this', hover: { kind: 'seg', key: 'image' } },
  { period: 'this', hover: { kind: 'seg', key: 'api' } },
  { period: 'last', hover: { kind: 'seg', key: 'api' } },
  { period: 'last', hover: null },
  { period: 'week', hover: null },
  { period: 'week', hover: { kind: 'day', index: 3 } },
];

export const UsageCreditsCard: React.FC<UsageCreditsCardProps> = ({
  workspace = 'Acme AI',
  plan = 'Pro plan',
  resetsIn = 'Resets in 9 days',
  limit = 10000,
  seatLimit = 10,
  storageLimitGb = 5,
  autoAnimate = true,
  onUpgrade,
  className = '',
}) => {
  const [period, setPeriod] = useState<PeriodId>('this');
  const [hover, setHover] = useState<Hover>(null);
  const [manual, setManual] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!autoAnimate || manual || paused) return;
    let i = 0;
    const apply = () => {
      const s = DEMO[i % DEMO.length];
      setPeriod(s.period);
      setHover(s.hover);
      i += 1;
    };
    apply();
    const id = window.setInterval(apply, 1900);
    return () => window.clearInterval(id);
  }, [autoAnimate, manual, paused]);

  const p = PERIODS[period];
  const used = p.rows.reduce((s, r) => s + r.value, 0);
  const pct = Math.round((used / limit) * 100);
  const atLimit = used >= limit;
  const hot = pct >= 95;
  const filled = p.daily.filter((d): d is number => d !== null);
  const avg = Math.round(filled.reduce((a, b) => a + b, 0) / filled.length);
  const maxDay = Math.max(...filled);

  const segHover = hover?.kind === 'seg' ? hover.key : null;
  const dayHover = hover?.kind === 'day' ? hover.index : null;

  // Left offset (% of track) of each segment, for the tooltip anchor
  const segments = useMemo(() => {
    let x = 0;
    return p.rows.map((r) => {
      const w = (r.value / limit) * 100;
      const seg = { ...r, x, w };
      x += w;
      return seg;
    });
  }, [p, limit]);
  const hovered = segments.find((s) => s.key === segHover);

  const seatState = p.seats >= seatLimit ? 'is-full' : p.seats / seatLimit >= 0.8 ? 'is-warn' : '';

  return (
    <section
      className={`ao-usage ${className}`.trim()}
      aria-label={`${workspace} usage: ${fmtInt(used)} of ${fmtInt(limit)} credits`}
      onMouseEnter={() => {
        setPaused(true);
        setHover(null);
      }}
      onMouseLeave={() => {
        setPaused(false);
        setHover(null);
      }}
    >
      <header className="ao-usage__head">
        <div>
          <h3 className="ao-usage__title">{workspace}</h3>
          <p className="ao-usage__sub">
            {plan} <span aria-hidden="true">·</span> {resetsIn}
          </p>
        </div>
        <div className="ao-usage__tabs" role="tablist" aria-label="Period">
          {(Object.keys(PERIODS) as PeriodId[]).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={period === id}
              className={period === id ? 'is-active' : ''}
              onClick={() => {
                setManual(true);
                setPeriod(id);
              }}
            >
              {PERIODS[id].label}
            </button>
          ))}
        </div>
      </header>

      <div className="ao-usage__total">
        <span className="ao-usage__big">
          <Num value={used} />
        </span>
        <span className="ao-usage__of">of {fmtInt(limit)} credits</span>
        <span className={`ao-usage__badge ${hot ? 'is-hot' : ''}`}>
          {hot && <i aria-hidden="true" />}
          <Num value={pct} />%
        </span>
      </div>

      <div className="ao-usage__meter" onMouseLeave={() => setHover(null)}>
        {segments.map((s) => (
          <span
            key={s.key}
            className={`ao-usage__seg ${segHover && segHover !== s.key ? 'is-dim' : ''}`}
            style={{ width: `${s.w}%`, background: s.color }}
            onMouseEnter={() => setHover({ kind: 'seg', key: s.key })}
          />
        ))}
        <span className="ao-usage__rest" />
        {hovered && (
          <div className="ao-usage__tip" style={{ left: `${Math.min(78, Math.max(14, hovered.x + hovered.w / 2))}%` }} role="status">
            <span className="ao-usage__tip-label">
              <i style={{ background: hovered.color }} />
              {hovered.label}
            </span>
            <span className="ao-usage__tip-val">
              {fmtInt(hovered.value)} credits <em>· {Math.round((hovered.value / used) * 100)}%</em>
            </span>
          </div>
        )}
      </div>

      <ul className="ao-usage__rows">
        {p.rows.map((r) => (
          <li
            key={r.key}
            className={segHover && segHover !== r.key ? 'is-dim' : segHover === r.key ? 'is-hover' : ''}
            onMouseEnter={() => setHover({ kind: 'seg', key: r.key })}
            onMouseLeave={() => setHover(null)}
          >
            <i style={{ background: r.color }} />
            <span className="ao-usage__row-label">{r.label}</span>
            <span className="ao-usage__row-val">
              <Num value={r.value} />
            </span>
            <span className="ao-usage__row-pct">
              <Num value={Math.round((r.value / used) * 100)} />%
            </span>
          </li>
        ))}
      </ul>

      <div className="ao-usage__daily">
        <div className="ao-usage__daily-head">
          <span className="ao-usage__caps">Per day</span>
          <span className="ao-usage__daily-stat">
            {dayHover !== null && p.daily[dayHover] !== null ? (
              <>
                {dateAt(p, dayHover)} · <b>{fmtInt(p.daily[dayHover] as number)}</b> credits
              </>
            ) : (
              <>
                Avg <b>{avg}</b> / day
              </>
            )}
          </span>
        </div>
        <div className={`ao-usage__days ${p.daily.length <= 7 ? 'is-wide' : ''}`} onMouseLeave={() => setHover(null)}>
          {p.daily.map((d, i) => (
            <span
              key={`${period}-${i}`}
              className={`ao-usage__day ${d === null ? 'is-future' : ''} ${dayHover === i ? 'is-hover' : ''}`}
              style={{ height: d === null ? 2 : `${Math.max(12, (d / maxDay) * 100)}%`, animationDelay: `${i * 14}ms` }}
              onMouseEnter={() => d !== null && setHover({ kind: 'day', index: i })}
            />
          ))}
        </div>
      </div>

      <div className="ao-usage__limits">
        <div className="ao-usage__limit">
          <span className="ao-usage__limit-label">
            Seats {seatState && <i className={seatState} aria-label={seatState === 'is-full' ? 'at limit' : 'nearly full'} />}
          </span>
          <span className="ao-usage__limit-val">
            <b>{p.seats}</b> of {seatLimit}
          </span>
          <span className="ao-usage__limit-track">
            <span className={`ao-usage__limit-fill ${seatState}`} style={{ width: `${(p.seats / seatLimit) * 100}%` }} />
          </span>
        </div>
        <div className="ao-usage__limit">
          <span className="ao-usage__limit-label">Storage</span>
          <span className="ao-usage__limit-val">
            <b>
              <Num value={p.storage} decimals={1} />
            </b>{' '}
            of {storageLimitGb} GB
          </span>
          <span className="ao-usage__limit-track">
            <span className="ao-usage__limit-fill is-blue" style={{ width: `${(p.storage / storageLimitGb) * 100}%` }} />
          </span>
        </div>
        <div className="ao-usage__limit">
          <span className="ao-usage__limit-label">Projects</span>
          <span className="ao-usage__limit-val">
            <b>{p.projects}</b> of ∞
          </span>
          <span className="ao-usage__limit-track is-unlimited" />
        </div>
      </div>

      <footer className="ao-usage__foot">
        {atLimit ? (
          <>
            <span className="ao-usage__left is-hot">
              <i aria-hidden="true" />
              Limit reached
            </span>
            <button type="button" className="ao-usage__cta is-primary" onClick={onUpgrade}>
              Add credits
            </button>
          </>
        ) : (
          <>
            <span className="ao-usage__left">
              <Num value={limit - used} /> credits left
            </span>
            <button type="button" className="ao-usage__cta" onClick={onUpgrade}>
              Upgrade
            </button>
          </>
        )}
      </footer>
    </section>
  );
};
