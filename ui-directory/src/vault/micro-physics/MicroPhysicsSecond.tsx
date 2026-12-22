import React, { useEffect, useState } from 'react';
import './micro-physics.css';

/* 7. StudioTempCard */
export const StudioTempCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
  autoAnimate = true,
  className = '',
}) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!autoAnimate) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setElapsed((now - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoAnimate]);

  const temp = autoAnimate ? 21.9 + Math.sin(elapsed * 1.15 - 0.8) * 2.8 : 19.4;
  const warming = temp >= 22.0;
  const activeTick = Math.round(((25.5 - temp) / 7.5) * 14);

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="mp-card mp-card--dark" aria-label={`Studio temp ${temp.toFixed(1)} degrees`}>
        <header className="mp-head">
          <span className="mp-eyebrow">Studio Temp</span>
          <span className="mp-right">AUTO</span>
        </header>

        <div className="mp-temp-body">
          <div>
            <div className="mp-temp-val">{temp.toFixed(1)}°</div>
            <span
              className="mp-temp-badge"
              style={{ background: warming ? '#f94e1b' : '#2a2b30' }}
            >
              {warming ? 'Warming' : 'Cooling'}
            </span>
          </div>

          <svg viewBox="0 0 46 130" style={{ width: '16cqw', height: '48cqw' }} aria-hidden="true">
            {Array.from({ length: 15 }, (_, i) => {
              const dist = Math.abs(i - activeTick);
              const isCenter = dist === 0;
              const len = isCenter ? 36 : dist === 1 ? 24 : dist === 2 ? 16 : 10;
              return (
                <line
                  key={i}
                  x1={42 - len}
                  y1={8 + i * 8}
                  x2="42"
                  y2={8 + i * 8}
                  stroke={isCenter ? '#f94e1b' : dist === 1 ? '#b2b4bc' : '#40424a'}
                  strokeWidth={isCenter ? 3.5 : 2}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
        </div>
      </section>
    </div>
  );
};

/* 8. ReleaseDeployCard */
export const ReleaseDeployCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
  autoAnimate = true,
  className = '',
}) => {
  const [stage, setStage] = useState<'ready' | 'deploying' | 'live'>('ready');
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (!autoAnimate || manual) return;
    const seq: Array<'ready' | 'deploying' | 'live'> = ['ready', 'deploying', 'live', 'live'];
    let i = 0;
    const id = window.setInterval(() => {
      i = (i + 1) % seq.length;
      setStage(seq[i]);
    }, 1500);
    return () => window.clearInterval(id);
  }, [autoAnimate, manual]);

  const handleClick = () => {
    setManual(true);
    setStage((s) => (s === 'ready' ? 'live' : 'ready'));
  };

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="mp-card mp-card--light" aria-label={`Release v2.4 ${stage}`}>
        <header className="mp-head">
          <span className="mp-eyebrow">Release · v2.4</span>
          <span className={`mp-right ${stage === 'live' ? 'mp-right--orange' : ''}`}>
            {stage === 'live' ? 'LIVE' : 'READY'}
          </span>
        </header>

        <div className="mp-rel-box">
          <div className="mp-rel-ci">CI Passed · 42/42</div>
          <div className="mp-rel-q">Deploy build to production?</div>
        </div>

        <button
          type="button"
          className="mp-rel-btn"
          onClick={handleClick}
          style={{
            minWidth: stage === 'deploying' ? '16cqw' : '66%',
            background: stage === 'live' ? '#141416' : '#f94e1b',
          }}
        >
          {stage === 'ready' && 'Ship now'}
          {stage === 'deploying' && '◌'}
          {stage === 'live' && '✓ Live'}
        </button>
      </section>
    </div>
  );
};

/* 9. FastChargeCard */
export const FastChargeCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
  autoAnimate = true,
  className = '',
}) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!autoAnimate) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setElapsed((now - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoAnimate]);

  const pct = autoAnimate ? Math.round(26 + ((elapsed * 22) % 75)) : 28;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="mp-card mp-card--dark" aria-label={`Fast charge 65W ${pct}%`}>
        <header className="mp-head">
          <span className="mp-eyebrow">
            <span className="mp-dot" /> Fast Charge
          </span>
          <span className="mp-right">65W</span>
        </header>

        <div className="mp-charge-val">
          {pct}
          <span>%</span>
        </div>

        <div className="mp-charge-trough" aria-hidden="true">
          <div className="mp-charge-fill" style={{ width: `${pct}%` }} />
        </div>
      </section>
    </div>
  );
};

/* 10. SprintChecklistCard */
const SPRINT_TASKS = ['Polish spring curve', 'Sync click audio', 'Export 60fps master'];

export const SprintChecklistCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
  autoAnimate = true,
  className = '',
}) => {
  const [done, setDone] = useState<boolean[]>([false, false, false]);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (!autoAnimate || manual) return;
    let count = 0;
    const id = window.setInterval(() => {
      count = (count + 1) % 4;
      setDone([count >= 1, count >= 2, count >= 3]);
    }, 1500);
    return () => window.clearInterval(id);
  }, [autoAnimate, manual]);

  const n = done.filter(Boolean).length;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="mp-card mp-card--dark" aria-label={`Sprint checklist ${n} of 3`}>
        <header className="mp-head">
          <span className="mp-eyebrow">Sprint</span>
          <span className="mp-right" style={{ color: '#ffffff' }}>
            {n} / {SPRINT_TASKS.length}
          </span>
        </header>

        <div className="mp-sprint-list">
          {SPRINT_TASKS.map((t, idx) => (
            <button
              key={t}
              type="button"
              className={`mp-sprint-item ${done[idx] ? 'is-done' : ''}`}
              onClick={() => {
                setManual(true);
                setDone((prev) => prev.map((v, i) => (i === idx ? !v : v)));
              }}
            >
              <span className="mp-sprint-circle">{done[idx] ? '✓' : ''}</span>
              <span>{t}</span>
            </button>
          ))}
        </div>

        <div className="mp-sprint-track" aria-hidden="true">
          <div className="mp-sprint-fill" style={{ width: `${(n / 3) * 100}%` }} />
        </div>
      </section>
    </div>
  );
};

/* 11. RenderingCard */
export const RenderingCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
  autoAnimate = true,
  className = '',
}) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!autoAnimate) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setElapsed((now - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoAnimate]);

  const pct = autoAnimate ? Math.round((elapsed * 26) % 101) : 64;
  const activeBlocks = Math.ceil((pct / 100) * 10);

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="mp-card mp-card--light" aria-label={`Rendering Cut_04.mp4 ${pct}%`}>
        <header className="mp-head">
          <span className="mp-eyebrow">Rendering</span>
          <span className="mp-right mp-right--orange">{pct}%</span>
        </header>

        <div>
          <div className="mp-ren-file">Cut_04.mp4</div>
          <div className="mp-ren-spec">1440×1800 · 60 fps</div>
        </div>

        <div className="mp-ren-blocks" aria-hidden="true">
          {Array.from({ length: 10 }, (_, i) => {
            const isLit = i < activeBlocks;
            const isHead = i === activeBlocks - 1;
            return (
              <span
                key={i}
                className="mp-ren-block"
                style={{
                  height: isHead ? '100%' : isLit ? '66%' : '46%',
                  background: isHead ? '#f94e1b' : isLit ? '#151517' : '#e4e4e0',
                }}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
};

/* 12. FocusModeCard */
export const FocusModeCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
  autoAnimate = true,
  className = '',
}) => {
  const [on, setOn] = useState(false);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (!autoAnimate || manual) return;
    const id = window.setInterval(() => setOn((v) => !v), 2500);
    return () => window.clearInterval(id);
  }, [autoAnimate, manual]);

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="mp-card mp-card--dark" aria-label={`Focus Mode Do Not Disturb ${on ? 'ON' : 'OFF'}`}>
        <header className="mp-head">
          <span className="mp-eyebrow">Focus Mode</span>
          <span className={`mp-right ${on ? 'mp-right--orange' : ''}`}>{on ? 'ON' : 'OFF'}</span>
        </header>

        <div className="mp-dnd-title">
          Do Not
          <br />
          Disturb
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label="Toggle Do Not Disturb"
          className={`mp-dnd-switch ${on ? 'is-on' : ''}`}
          onClick={() => {
            setManual(true);
            setOn((v) => !v);
          }}
        >
          <span className="mp-dnd-knob" />
        </button>
      </section>
    </div>
  );
};
