import React, { useEffect, useMemo, useState } from 'react';
import './agent-ops.css';

export interface AgentTimeSegment {
  key: string;
  label: string;
  minutes: number;
  color: string;
}

export interface AgentTimeCardProps {
  title?: string;
  segments?: AgentTimeSegment[];
  /** Number of ticks in the breakdown bar */
  ticks?: number;
  /** Sweeps a highlight across the categories until the user hovers */
  autoAnimate?: boolean;
  onOpen?: () => void;
  className?: string;
}

export const DEFAULT_AGENT_TIME: AgentTimeSegment[] = [
  { key: 'working', label: 'Working', minutes: 25 * 60 + 52, color: '#2b8cf2' },
  { key: 'tools', label: 'Tool calls', minutes: 6 * 60 + 48, color: '#a874f0' },
  { key: 'waiting', label: 'Waiting on you', minutes: 10 * 60 + 59, color: '#f0528e' },
  { key: 'idle', label: 'Idle', minutes: 3 * 60 + 39, color: '#f2b53c' },
];

const fmtDuration = (mins: number) => `${Math.floor(mins / 60)}h ${Math.round(mins % 60)}m`;

export const AgentTimeCard: React.FC<AgentTimeCardProps> = ({
  title = 'Support agent this week',
  segments = DEFAULT_AGENT_TIME,
  ticks = 60,
  autoAnimate = true,
  onOpen,
  className = '',
}) => {
  const total = segments.reduce((s, seg) => s + seg.minutes, 0);
  const [hoverTick, setHoverTick] = useState<number | null>(null);
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const [scan, setScan] = useState<number | null>(null);
  const [built, setBuilt] = useState(false);
  const [settled, setSettled] = useState(false);

  // Largest-remainder allocation of ticks per category
  const tickMap = useMemo(() => {
    const raw = segments.map((s) => (s.minutes / total) * ticks);
    const base = raw.map(Math.floor);
    let left = ticks - base.reduce((a, b) => a + b, 0);
    raw
      .map((r, i) => ({ i, rem: r - Math.floor(r) }))
      .sort((a, b) => b.rem - a.rem)
      .forEach(({ i }) => {
        if (left > 0) {
          base[i] += 1;
          left -= 1;
        }
      });
    const out: number[] = [];
    base.forEach((n, i) => {
      for (let k = 0; k < n; k++) out.push(i);
    });
    return out;
  }, [segments, total, ticks]);

  useEffect(() => {
    const a = window.setTimeout(() => setBuilt(true), 60);
    const b = window.setTimeout(() => setSettled(true), 60 + ticks * 9 + 500);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [ticks]);

  // A white "playhead" tick that walks the bar, like the live cursor in the reference
  useEffect(() => {
    if (!autoAnimate || hoverTick !== null || hoverKey !== null) {
      setScan(null);
      return;
    }
    let i = 0;
    const id = window.setInterval(() => {
      i = (i + 1) % (ticks + 18);
      setScan(i < ticks ? i : null);
    }, 90);
    return () => window.clearInterval(id);
  }, [autoAnimate, hoverTick, hoverKey, ticks]);

  const activeTick = hoverTick ?? scan;
  const activeSeg = hoverKey ?? (hoverTick !== null ? segments[tickMap[hoverTick]].key : null);
  return (
    <section className={`ao-time ${className}`.trim()} aria-label={`${title}: ${fmtDuration(total)} total`}>
      <header className="ao-time__head">
        <span className="ao-time__icon" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="13.5" r="7.5" />
            <path d="M12 13.5V10M9.5 3h5M18.5 6.5l1.2-1.2" />
          </svg>
        </span>
        <h3 className="ao-time__title">{title}</h3>
        <button type="button" className="ao-time__open" onClick={onOpen}>
          Open <span aria-hidden="true">→</span>
        </button>
      </header>

      <div className="ao-time__panel">
        <div className="ao-time__row">
          <div className="ao-time__total">{fmtDuration(total)}</div>
          <ul className="ao-time__legend">
            {segments.map((s) => (
              <li
                key={s.key}
                className={activeSeg && activeSeg !== s.key ? 'is-dim' : ''}
                onMouseEnter={() => setHoverKey(s.key)}
                onMouseLeave={() => setHoverKey(null)}
              >
                <i style={{ background: s.color }} />
                {s.label}
              </li>
            ))}
          </ul>
        </div>

        <div className="ao-time__bar" onMouseLeave={() => setHoverTick(null)}>
          {tickMap.map((segIdx, i) => {
            const seg = segments[segIdx];
            const dim = activeSeg !== null && activeSeg !== seg.key;
            const isActive = activeTick === i;
            return (
              <span
                key={i}
                className={`ao-time__tick ${dim ? 'is-dim' : ''} ${isActive ? 'is-active' : ''}`}
                style={{
                  background: isActive ? '#ffffff' : seg.color,
                  transform: built ? 'scaleY(1)' : 'scaleY(0.2)',
                  opacity: built ? undefined : 0,
                  transitionDelay: built && !settled ? `${i * 9}ms` : '0ms',
                }}
                onMouseEnter={() => setHoverTick(i)}
              />
            );
          })}
          {hoverTick !== null && (
            <div
              className="ao-time__tip"
              style={{ left: `${((hoverTick + 0.5) / ticks) * 100}%` }}
              role="status"
            >
              <span className="ao-time__tip-label">
                <i style={{ background: segments[tickMap[hoverTick]].color }} />
                {segments[tickMap[hoverTick]].label}
              </span>
              <span className="ao-time__tip-time">
                {fmtDuration(segments[tickMap[hoverTick]].minutes)} ·{' '}
                {Math.round((segments[tickMap[hoverTick]].minutes / total) * 100)}% of the week
              </span>
            </div>
          )}
        </div>

        <div className="ao-time__stats">
          {segments.map((s) => (
            <div
              key={s.key}
              className={`ao-time__stat ${activeSeg && activeSeg !== s.key ? 'is-dim' : ''}`}
              style={{ borderColor: s.color }}
              onMouseEnter={() => setHoverKey(s.key)}
              onMouseLeave={() => setHoverKey(null)}
            >
              <div className="ao-time__stat-val">{fmtDuration(s.minutes)}</div>
              <div className="ao-time__stat-pct">{Math.round((s.minutes / total) * 100)}%</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
