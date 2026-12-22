import React, { useEffect, useMemo, useRef, useState } from 'react';
import { fmtInt, seeded, useAnimatedNumber, useElementWidth } from './hooks';
import './agent-ops.css';

type RangeId = 'week' | 'month' | 'quarter';
type MetricId = 'revenue' | 'orders' | 'aov' | 'refund';
type ChartMode = 'line' | 'bar';

export interface SalesDashboardCardProps {
  store?: string;
  initialRange?: RangeId;
  initialMetric?: MetricId;
  /** Scripted demo: walks the KPI tiles, ranges and tooltip until the user clicks */
  autoAnimate?: boolean;
  className?: string;
}

interface RangeDef {
  label: string;
  sub: string;
  points: number;
  /** Date of the last point (UTC) and spacing between points in days */
  end: Date;
  stepDays: number;
  weekly: boolean;
  kpi: Record<MetricId, { value: number; delta: number }>;
}

const END = new Date(Date.UTC(2026, 11, 19));

const RANGES: Record<RangeId, RangeDef> = {
  week: {
    label: 'Week',
    sub: 'Last 7 days',
    points: 7,
    end: END,
    stepDays: 1,
    weekly: false,
    kpi: {
      revenue: { value: 70468, delta: 3.2 },
      orders: { value: 1068, delta: 2 },
      aov: { value: 65.98, delta: 1.2 },
      refund: { value: 2.0, delta: -0.1 },
    },
  },
  month: {
    label: 'Month',
    sub: 'Last 30 days',
    points: 30,
    end: END,
    stepDays: 1,
    weekly: false,
    kpi: {
      revenue: { value: 299359, delta: 11.7 },
      orders: { value: 4541, delta: 10.8 },
      aov: { value: 65.93, delta: 0.82 },
      refund: { value: 2.1, delta: 0.1 },
    },
  },
  quarter: {
    label: 'Quarter',
    sub: 'Last 90 days',
    points: 13,
    end: new Date(Date.UTC(2026, 11, 14)),
    stepDays: 7,
    weekly: true,
    kpi: {
      revenue: { value: 817462, delta: 33.6 },
      orders: { value: 12552, delta: 28.4 },
      aov: { value: 65.13, delta: 4.1 },
      refund: { value: 2.2, delta: -0.3 },
    },
  },
};

const METRICS: Array<{ id: MetricId; label: string }> = [
  { id: 'revenue', label: 'Revenue' },
  { id: 'orders', label: 'Orders' },
  { id: 'aov', label: 'Avg. order' },
  { id: 'refund', label: 'Refund rate' },
];

const PRODUCTS = [
  { name: 'Linen overshirt', share: 0.22 },
  { name: 'Everyday tote', share: 0.16 },
  { name: 'Merino crew', share: 0.13 },
  { name: 'Canvas sneaker', share: 0.09 },
  { name: 'Wool beanie', share: 0.06 },
];

const CHANNELS = [
  { name: 'Online store', share: 0.46 },
  { name: 'Instagram', share: 0.21 },
  { name: 'Marketplace', share: 0.14 },
  { name: 'Wholesale', share: 0.11 },
  { name: 'Pop-up', share: 0.05 },
];

const fmtMetric = (m: MetricId, v: number, compact = false): string => {
  switch (m) {
    case 'revenue':
      if (compact) return v >= 1000 ? `$${+(v / 1000).toFixed(v % 1000 ? 1 : 0)}K` : `$${Math.round(v)}`;
      return `$${fmtInt(v)}`;
    case 'orders':
      if (compact) return v >= 1000 ? `${+(v / 1000).toFixed(1)}K` : `${Math.round(v)}`;
      return fmtInt(v);
    case 'aov':
      return compact ? `$${+v.toFixed(1)}` : `$${v.toFixed(2)}`;
    case 'refund':
      return compact ? `${+v.toFixed(1)}%` : `${v.toFixed(1)}%`;
  }
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const pointDate = (r: RangeDef, i: number) =>
  new Date(r.end.getTime() - (r.points - 1 - i) * r.stepDays * 86400000);
const shortDate = (d: Date) => `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
const tipDate = (r: RangeDef, i: number) => {
  const d = pointDate(r, i);
  return r.weekly ? `Week of ${shortDate(d)}` : `${WEEKDAYS[d.getUTCDay()]}, ${shortDate(d)}`;
};

/** Builds a per-point series whose totals match the KPI tiles. */
function buildSeries(rangeId: RangeId, previous = false) {
  const r = RANGES[rangeId];
  const rand = seeded((rangeId.length * 977 + r.points * 31) ^ (previous ? 0x9e37 : 0));
  const scale = previous ? 1 / (1 + r.kpi.revenue.delta / 100) : 1;
  const ordersTotal = r.kpi.orders.value * (previous ? 1 / (1 + r.kpi.orders.delta / 100) : 1);
  const trend = (i: number) => 0.9 + (i / Math.max(1, r.points - 1)) * 0.18;
  const ordersRaw = Array.from({ length: r.points }, (_, i) => trend(i) * (0.78 + rand() * 0.44));
  const ordersSum = ordersRaw.reduce((a, b) => a + b, 0);
  const orders = ordersRaw.map((v) => (v / ordersSum) * ordersTotal);
  const aovBase = r.kpi.aov.value * (previous ? 0.97 : 1);
  const aov = orders.map(() => aovBase * (0.976 + rand() * 0.048));
  const revRaw = orders.map((o, i) => o * aov[i]);
  const revSum = revRaw.reduce((a, b) => a + b, 0);
  const revenue = revRaw.map((v) => (v / revSum) * r.kpi.revenue.value * scale);
  const refBase = r.kpi.refund.value - (previous ? r.kpi.refund.delta : 0);
  const refund = orders.map(() => Math.max(0.6, refBase + (rand() - 0.5) * (r.points > 20 ? 1.8 : 0.9)));
  return { revenue, orders, aov, refund } as Record<MetricId, number[]>;
}

const NICE = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
const STEPS = [0.1, 0.2, 0.25, 0.4, 0.5, 0.8, 1, 2, 2.5, 4, 5, 8, 10, 20, 25, 40, 50];

function axisFor(metric: MetricId, values: number[]): [number, number, number] {
  const max = Math.max(...values);
  if (metric === 'revenue' || metric === 'orders') {
    const target = max * 1.08;
    const mag = Math.pow(10, Math.floor(Math.log10(target)));
    const top = (NICE.find((n) => n * mag >= target) ?? 10) * mag;
    return [0, top / 2, top];
  }
  const min = Math.min(...values);
  for (const s of STEPS) {
    const lo = Math.floor(min / s) * s;
    const hi = Math.ceil(max / s) * s;
    if (hi - lo <= 2 * s + 1e-9) return [lo, lo + s, lo + 2 * s];
  }
  return [min, (min + max) / 2, max];
}

const AnimatedValue: React.FC<{ metric: MetricId; value: number }> = ({ metric, value }) => {
  const v = useAnimatedNumber(value, 700);
  return <>{fmtMetric(metric, v)}</>;
};

const AnimatedMoney: React.FC<{ value: number }> = ({ value }) => {
  const v = useAnimatedNumber(value, 700);
  return <>${fmtInt(v)}</>;
};

/* -------------------------------------------------------------------------- */

interface ChartProps {
  rangeId: RangeId;
  metric: MetricId;
  mode: ChartMode;
  compare: boolean;
  hover: number | null;
  onHover: (i: number | null) => void;
}

const SalesChart: React.FC<ChartProps> = ({ rangeId, metric, mode, compare, hover, onHover }) => {
  const [wrapRef, width] = useElementWidth<HTMLDivElement>(700);
  const r = RANGES[rangeId];
  const series = useMemo(() => buildSeries(rangeId), [rangeId]);
  const prev = useMemo(() => buildSeries(rangeId, true), [rangeId]);
  const values = series[metric];
  const prevValues = prev[metric];
  const [y0, y1, y2] = axisFor(metric, compare ? [...values, ...prevValues] : values);

  const H = 236;
  const padL = 46;
  const padR = 4;
  const padT = 12;
  const padB = 28;
  const plotW = Math.max(10, width - padL - padR);
  const plotH = H - padT - padB;
  const n = values.length;
  const barSlot = plotW / n;
  const xAt = (i: number) => (mode === 'bar' ? padL + barSlot * (i + 0.5) : padL + (n === 1 ? 0 : (i / (n - 1)) * plotW));
  const yAt = (v: number) => padT + plotH - ((v - y0) / (y2 - y0)) * plotH;

  const line = values.map((v, i) => `${i ? 'L' : 'M'}${xAt(i).toFixed(1)} ${yAt(v).toFixed(1)}`).join(' ');
  const area = `${line} L${xAt(n - 1).toFixed(1)} ${padT + plotH} L${xAt(0).toFixed(1)} ${padT + plotH} Z`;
  const prevLine = prevValues.map((v, i) => `${i ? 'L' : 'M'}${xAt(i).toFixed(1)} ${yAt(v).toFixed(1)}`).join(' ');

  const xTicks = [0, Math.floor((n - 1) / 2), n - 1];
  const label = METRICS.find((m) => m.id === metric)!.label;

  const handleMove = (e: React.MouseEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const i = mode === 'bar' ? Math.floor(x / barSlot) : Math.round((x / plotW) * (n - 1));
    onHover(Math.max(0, Math.min(n - 1, i)));
  };

  const tipLeft = hover !== null ? Math.min(xAt(hover) + 12, width - 168) : 0;
  const tipFlip = hover !== null && xAt(hover) + 12 > width - 168;

  return (
    <div className="ao-sales__chart" ref={wrapRef}>
      <svg width={width} height={H} className="ao-sales__svg" role="img" aria-label={`${label} over the ${r.sub.toLowerCase()}`}>
        <defs>
          <linearGradient id="ao-sales-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3b82f6" stopOpacity="0.32" />
            <stop offset="1" stopColor="#3b82f6" stopOpacity="0.02" />
          </linearGradient>
          <clipPath id={`ao-sales-clip-${rangeId}-${metric}-${mode}`}>
            <rect className="ao-sales__reveal" x={padL - 2} y={0} width={plotW + 8} height={H} />
          </clipPath>
        </defs>

        {[y0, y1, y2].map((t) => (
          <g key={t}>
            <line x1={padL} x2={padL + plotW} y1={yAt(t)} y2={yAt(t)} className="ao-sales__grid" />
            <text x={padL - 10} y={yAt(t) + 3.5} className="ao-sales__ylab" textAnchor="end">
              {fmtMetric(metric, t, true)}
            </text>
          </g>
        ))}
        {xTicks.map((i, k) => (
          <text
            key={k}
            x={k === 0 ? padL : k === 2 ? padL + plotW : xAt(i)}
            y={H - 8}
            className="ao-sales__xlab"
            textAnchor={k === 0 ? 'start' : k === 2 ? 'end' : 'middle'}
          >
            {shortDate(pointDate(r, i))}
          </text>
        ))}

        <g key={`${rangeId}-${metric}-${mode}`} clipPath={`url(#ao-sales-clip-${rangeId}-${metric}-${mode})`}>
          {mode === 'line' ? (
            <>
              <path d={area} fill="url(#ao-sales-area)" />
              <path d={line} className="ao-sales__line" />
            </>
          ) : (
            values.map((v, i) => {
              const w = Math.max(2, barSlot * 0.62);
              return (
                <rect
                  key={i}
                  x={xAt(i) - w / 2}
                  y={yAt(v)}
                  width={w}
                  height={padT + plotH - yAt(v)}
                  rx={Math.min(3, w / 3)}
                  className={`ao-sales__bar ${hover === i ? 'is-hover' : ''}`}
                />
              );
            })
          )}
          {compare && <path d={prevLine} className="ao-sales__prev" />}
        </g>

        {hover !== null && (
          <g className="ao-sales__cursor" pointerEvents="none">
            <line x1={xAt(hover)} x2={xAt(hover)} y1={padT} y2={padT + plotH} />
            {mode === 'line' && <circle cx={xAt(hover)} cy={yAt(values[hover])} r={3.6} />}
          </g>
        )}

        <rect
          x={padL}
          y={padT}
          width={plotW}
          height={plotH}
          fill="transparent"
          onMouseMove={handleMove}
          onMouseLeave={() => onHover(null)}
        />
      </svg>

      {hover !== null && (
        <div
          className={`ao-sales__tip ${tipFlip ? 'is-flip' : ''}`}
          style={{ left: tipFlip ? xAt(hover) - 168 - 12 : tipLeft, top: padT + 6 }}
          role="status"
        >
          <div className="ao-sales__tip-date">{tipDate(r, hover)}</div>
          <div className="ao-sales__tip-row">
            <i />
            <span>{label}</span>
            <b>{fmtMetric(metric, values[hover])}</b>
          </div>
          {compare && (
            <div className="ao-sales__tip-row is-prev">
              <i />
              <span>Previous</span>
              <b>{fmtMetric(metric, prevValues[hover])}</b>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */

const RankList: React.FC<{ title: string; rows: Array<{ name: string; value: number }> }> = ({ title, rows }) => {
  const max = Math.max(...rows.map((r) => r.value));
  return (
    <div className="ao-sales__panel ao-sales__list">
      <div className="ao-sales__list-head">
        <span>{title}</span>
        <span className="ao-sales__caps">Revenue</span>
      </div>
      {rows.map((row) => (
        <div key={row.name} className="ao-sales__rank">
          <span className="ao-sales__rank-bar" style={{ width: `${(row.value / max) * 100}%` }} />
          <span className="ao-sales__rank-name">{row.name}</span>
          <span className="ao-sales__rank-val">
            <AnimatedMoney value={row.value} />
          </span>
        </div>
      ))}
    </div>
  );
};

type DemoStep = { metric?: MetricId; range?: RangeId; sweep?: boolean };
const DEMO: DemoStep[] = [
  { metric: 'revenue', range: 'quarter' },
  { metric: 'orders' },
  { metric: 'aov' },
  { metric: 'refund' },
  { range: 'week' },
  { range: 'month' },
  { range: 'week', sweep: true },
  { range: 'quarter', metric: 'revenue', sweep: true },
];

export const SalesDashboardCard: React.FC<SalesDashboardCardProps> = ({
  store = 'Northwind Store',
  initialRange = 'quarter',
  initialMetric = 'revenue',
  autoAnimate = true,
  className = '',
}) => {
  const [range, setRange] = useState<RangeId>(initialRange);
  const [metric, setMetric] = useState<MetricId>(initialMetric);
  const [mode, setMode] = useState<ChartMode>('line');
  const [compare, setCompare] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [manual, setManual] = useState(false);
  const [paused, setPaused] = useState(false);
  const sweepRef = useRef(0);

  const r = RANGES[range];

  useEffect(() => {
    if (!autoAnimate || manual || paused) return;
    let step = 0;
    const apply = () => {
      const s = DEMO[step % DEMO.length];
      if (s.metric) setMetric(s.metric);
      if (s.range) setRange(s.range);
      window.clearInterval(sweepRef.current);
      setHover(null);
      if (s.sweep) {
        const points = RANGES[s.range ?? 'quarter'].points;
        let i = Math.floor(points * 0.35);
        sweepRef.current = window.setInterval(() => {
          if (i >= points) {
            window.clearInterval(sweepRef.current);
            setHover(null);
            return;
          }
          setHover(i);
          i += 1;
        }, Math.max(90, 1500 / points));
      }
      step += 1;
    };
    apply();
    const id = window.setInterval(apply, 2400);
    return () => {
      window.clearInterval(id);
      window.clearInterval(sweepRef.current);
    };
  }, [autoAnimate, manual, paused]);

  const take = <T,>(fn: (v: T) => void) => (v: T) => {
    setManual(true);
    fn(v);
  };

  const exportCsv = () => {
    setManual(true);
    const s = buildSeries(range);
    const rows = [['date', 'revenue', 'orders', 'avg_order', 'refund_rate']];
    for (let i = 0; i < r.points; i++) {
      rows.push([
        pointDate(r, i).toISOString().slice(0, 10),
        s.revenue[i].toFixed(2),
        Math.round(s.orders[i]).toString(),
        s.aov[i].toFixed(2),
        s.refund[i].toFixed(2),
      ]);
    }
    const blob = new Blob([rows.map((row) => row.join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `sales-${range}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const revenue = r.kpi.revenue.value;

  return (
    <section
      className={`ao-sales ${className}`.trim()}
      aria-label={`Sales for ${store}, ${r.sub}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        setHover(null);
      }}
    >
      <header className="ao-sales__head">
        <div>
          <h3 className="ao-sales__title">Sales</h3>
          <p className="ao-sales__sub">
            {store} · {r.sub}
          </p>
        </div>
        <div className="ao-sales__actions">
          <div className="ao-seg" role="tablist" aria-label="Date range">
            {(Object.keys(RANGES) as RangeId[]).map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={range === id}
                className={`ao-seg__btn ${range === id ? 'is-active' : ''}`}
                onClick={() => take(setRange)(id)}
              >
                {RANGES[id].label}
              </button>
            ))}
          </div>
          <button type="button" className="ao-sales__export" onClick={exportCsv}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
            </svg>
            Export
          </button>
        </div>
      </header>

      <div className="ao-sales__kpis" role="tablist" aria-label="Metric">
        {METRICS.map((m) => {
          const k = r.kpi[m.id];
          // For refund rate, going down is good
          const good = m.id === 'refund' ? k.delta < 0 : k.delta >= 0;
          const up = k.delta >= 0;
          const deltaText = m.id === 'refund' ? `${Math.abs(k.delta).toFixed(1)} pts` : `${Math.abs(k.delta)}%`;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={metric === m.id}
              className={`ao-kpi ${metric === m.id ? 'is-active' : ''}`}
              onClick={() => take(setMetric)(m.id)}
            >
              <span className="ao-kpi__label">{m.label}</span>
              <span className="ao-kpi__value">
                <AnimatedValue metric={m.id} value={k.value} />
              </span>
              <span className={`ao-kpi__delta ${good ? 'is-good' : 'is-bad'}`}>
                <span aria-hidden="true">{up ? '▲' : '▼'}</span> {deltaText}
              </span>
            </button>
          );
        })}
      </div>

      <div className="ao-sales__panel ao-sales__chart-panel">
        <div className="ao-sales__chart-head">
          <span className="ao-sales__series">
            <i aria-hidden="true" />
            {METRICS.find((m) => m.id === metric)!.label}
          </span>
          <div className="ao-sales__chart-tools">
            <div className="ao-mode" role="radiogroup" aria-label="Chart type">
              <button type="button" role="radio" aria-checked={mode === 'line'} aria-label="Line chart" className={mode === 'line' ? 'is-active' : ''} onClick={() => take(setMode)('line')}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 17l6-6 4 4 8-8" />
                </svg>
              </button>
              <button type="button" role="radio" aria-checked={mode === 'bar'} aria-label="Bar chart" className={mode === 'bar' ? 'is-active' : ''} onClick={() => take(setMode)('bar')}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M6 20v-6M12 20V8M18 20v-9" />
                </svg>
              </button>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={compare}
              className={`ao-compare ${compare ? 'is-on' : ''}`}
              onClick={() => take(setCompare)(!compare)}
            >
              <span className="ao-compare__track">
                <span className="ao-compare__knob" />
              </span>
              Compare to previous period
            </button>
          </div>
        </div>
        <SalesChart
          rangeId={range}
          metric={metric}
          mode={mode}
          compare={compare}
          hover={hover}
          onHover={setHover}
        />
      </div>

      <div className="ao-sales__lists">
        <RankList title="Top products" rows={PRODUCTS.map((p) => ({ name: p.name, value: revenue * p.share }))} />
        <RankList title="Channels" rows={CHANNELS.map((c) => ({ name: c.name, value: revenue * c.share }))} />
      </div>
    </section>
  );
};
