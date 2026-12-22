import React, { useEffect, useState } from 'react';
import './daily-life.css';

/* 1. AlarmCard */
export const AlarmCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
  autoAnimate = true,
  className = '',
}) => {
  const [stopped, setStopped] = useState(false);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (!autoAnimate || manual) return;
    const id = window.setInterval(() => setStopped((s) => !s), 2600);
    return () => window.clearInterval(id);
  }, [autoAnimate, manual]);

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="dl-card dl-card--dark" aria-label="Alarm 07:30">
        <header className="dl-head">
          <span className="dl-eyebrow">
            <span className="dl-dot-orange" /> Alarm
          </span>
          <span className="dl-meta-right">MON</span>
        </header>

        <div>
          <div className="dl-alarm-time">07:30</div>
          <div className="dl-alarm-sub">Good morning</div>
        </div>

        <button
          type="button"
          className="dl-slide-track"
          onClick={() => {
            setManual(true);
            setStopped((s) => !s);
          }}
        >
          <span
            className="dl-slide-pill"
            style={{
              width: stopped ? '100%' : '46%',
            }}
          >
            {stopped ? 'Stopped ✓' : '→'}
          </span>
          {!stopped && <span className="dl-slide-label">Slide to stop</span>}
        </button>
      </section>
    </div>
  );
};

/* 2. WeatherCard */
export const WeatherCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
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

  const t = autoAnimate ? 0.34 + 0.14 * Math.sin(elapsed * 0.9) : 0.36;
  const x0 = 26, y0 = 238, cx = 148, cy = 108, x1 = 274, y1 = 238;
  const u = 1 - t;
  const sx = u * u * x0 + 2 * u * t * cx + t * t * x1;
  const sy = u * u * y0 + 2 * u * t * cy + t * t * y1;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="dl-card dl-card--light" aria-label="Weather 23 degrees Clear">
        <header className="dl-head">
          <span className="dl-eyebrow">Weather</span>
          <span className="dl-meta-right">Clear</span>
        </header>

        <div className="dl-weather-row">
          <span className="dl-weather-temp">23°</span>
          <span className="dl-weather-hl">H 26° L 18°</span>
        </div>

        <svg viewBox="0 0 300 300" className="dl-weather-svg" aria-hidden="true">
          <defs>
            <linearGradient id="dl-sun-band" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ff7644" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#ff7644" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="dl-sun-halo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ff6530" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#ff6530" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="0" y="138" width="300" height="98" fill="url(#dl-sun-band)" />
          <line x1="0" y1="236" x2="300" y2="236" stroke="#e5e4e1" strokeWidth="1.5" />
          <path
            d={`M${x0},${y0} Q${cx},${cy} ${x1},${y1}`}
            fill="none"
            stroke="#c4c3be"
            strokeWidth="2.4"
            strokeDasharray="3 7"
            strokeLinecap="round"
          />
          <path
            d={`M${x0},${y0} Q${x0 + (cx - x0) * t},${y0 + (cy - y0) * t} ${sx.toFixed(1)},${sy.toFixed(1)}`}
            fill="none"
            stroke="#ff561f"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx={sx} cy={sy} r="36" fill="url(#dl-sun-halo)" />
          <g transform={`translate(${sx.toFixed(1)} ${sy.toFixed(1)})`}>
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i * 45 * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1={15 * Math.cos(a)}
                  y1={15 * Math.sin(a)}
                  x2={21 * Math.cos(a)}
                  y2={21 * Math.sin(a)}
                  stroke="#ff561f"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              );
            })}
            <circle cx="0" cy="0" r="10.5" fill="#ff561f" />
          </g>
        </svg>

        <footer className="dl-weather-foot">
          <span>06:48</span>
          <span>17:52</span>
        </footer>
      </section>
    </div>
  );
};

/* 3. PourOverCard */
export const PourOverCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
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

  const fillFrac = autoAnimate ? 0.62 + 0.25 * Math.sin(elapsed * 1.1) : 0.82;
  const ml = Math.round(fillFrac * 250);
  const liquidTop = 148 - fillFrac * 86;
  const waveShift = Math.sin(elapsed * 3.4) * 5;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="dl-card dl-card--dark" aria-label={`Pour over coffee ${ml} of 250 ml`}>
        <header className="dl-head">
          <span className="dl-eyebrow">Pour over</span>
          <span className="dl-meta-right dl-meta-right--orange">01:24</span>
        </header>

        <svg viewBox="0 0 220 170" className="dl-pourover-svg" aria-hidden="true">
          <defs>
            <clipPath id="dl-cup-clip">
              <path d="M44,58 L166,58 L162,118 C160,142 138,154 105,154 C72,154 50,142 48,118 Z" />
            </clipPath>
          </defs>

          {/* Rising wavy steam */}
          {[78, 105, 132].map((x, idx) => (
            <path
              key={x}
              d={`M${x},48 Q${x + 6 + Math.sin(elapsed * 2.5 + idx) * 3},34 ${x},22 Q${x - 6},12 ${x + 2},4`}
              fill="none"
              stroke="#b8babf"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeOpacity={0.55 + 0.35 * Math.sin(elapsed * 2 + idx)}
            />
          ))}

          {/* Coffee fill */}
          <g clipPath="url(#dl-cup-clip)">
            <path
              d={`M36,${liquidTop.toFixed(1)} Q75,${(liquidTop - 7 + waveShift).toFixed(1)} 105,${liquidTop.toFixed(1)} T174,${liquidTop.toFixed(1)} L174,162 L36,162 Z`}
              fill="#ff561f"
            />
          </g>

          {/* Cup handle & silhouette */}
          <path
            d="M164,70 L180,70 C196,70 198,114 176,114 L162,114"
            fill="none"
            stroke="#e8e9ec"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M44,58 L166,58 L162,118 C160,142 138,154 105,154 C72,154 50,142 48,118 Z"
            fill="none"
            stroke="#f4f5f7"
            strokeWidth="7"
            strokeLinejoin="round"
          />
        </svg>

        <div className="dl-pourover-foot">{ml} / 250 ml</div>
      </section>
    </div>
  );
};

/* 4. ToWorkCard */
export const ToWorkCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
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

  const progress = autoAnimate ? (0.72 + elapsed * 0.16) % 1 : 0.72;
  const mins = Math.max(1, Math.round((1 - progress) * 14));
  const tx = 54 + progress * 192;
  const ty = progress < 0.35 ? 88 : progress > 0.65 ? 42 : 88 - ((progress - 0.35) / 0.3) * 46;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="dl-card dl-card--light" aria-label={`To work Line 3 ${mins} min`}>
        <header className="dl-head">
          <span className="dl-eyebrow">To work</span>
          <span className="dl-meta-right dl-meta-right--orange">{mins} min</span>
        </header>

        <div className="dl-line-title">Line 3</div>

        <svg viewBox="0 0 300 120" className="dl-towork-svg" aria-hidden="true">
          <path
            d="M0,88 L88,88 C134,88 144,42 192,42 L300,42"
            fill="none"
            stroke="#e8e8e5"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="M0,88 L88,88 C134,88 144,42 192,42 L300,42"
            fill="none"
            stroke="#ff561f"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray="340"
            strokeDashoffset={(340 * (1 - progress)).toFixed(1)}
          />
          <circle cx="54" cy="88" r="10" fill="#ffffff" stroke="#ff561f" strokeWidth="5" />
          <circle cx="246" cy="42" r="10" fill="#ffffff" stroke="#18181b" strokeWidth="5" />

          {/* Metro train capsule */}
          <g transform={`translate(${(tx - 26).toFixed(1)}, ${(ty - 16).toFixed(1)})`}>
            <rect x="0" y="0" width="54" height="32" rx="11" fill="#17171a" stroke="#ffffff" strokeWidth="3.5" />
            <rect x="9" y="8" width="11" height="9" rx="2.5" fill="#ffffff" />
            <rect x="24" y="8" width="11" height="9" rx="2.5" fill="#ffffff" />
            <rect x="39" y="8" width="7" height="9" rx="2.5" fill="#ffffff" />
            <line x1="8" y1="23" x2="46" y2="23" stroke="#ff561f" strokeWidth="3" strokeLinecap="round" />
          </g>
        </svg>

        <footer className="dl-towork-foot">
          <span style={{ color: '#7c7e83' }}>Home</span>
          <span style={{ fontWeight: 700 }}>Studio</span>
        </footer>
      </section>
    </div>
  );
};

/* 5. NowPlayingCard */
export const NowPlayingCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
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

  const rot = (elapsed * 48) % 360;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="dl-card dl-card--dark" aria-label="Now playing Day Trip">
        <header className="dl-head">
          <span className="dl-eyebrow">
            <span className="dl-dot-orange" /> Now playing
          </span>
          <div className="dl-eq-mini" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <span
                key={i}
                style={{
                  height: `${35 + 65 * Math.abs(Math.sin(elapsed * 4.2 + i * 0.9))}%`,
                }}
              />
            ))}
          </div>
        </header>

        <div className="dl-np-mid">
          <button type="button" className="dl-np-btn" aria-label="Previous">
            ⏮
          </button>

          <svg viewBox="0 0 180 180" style={{ width: '56cqw', height: '56cqw' }} aria-hidden="true">
            <g transform={`rotate(${rot.toFixed(1)} 90 90)`}>
              <circle cx="90" cy="90" r="82" fill="#0d0d0f" stroke="#2d2e33" strokeWidth="2" />
              {Array.from({ length: 11 }, (_, i) => (
                <circle
                  key={i}
                  cx="90"
                  cy="90"
                  r={36 + i * 4.2}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity="0.07"
                />
              ))}
              <circle cx="90" cy="90" r="30" fill="#ff561f" />
              <circle cx="90" cy="90" r="7" fill="#121214" />
              <circle cx="98" cy="76" r="3" fill="#ffd2c2" fillOpacity="0.65" />
            </g>
          </svg>

          <button type="button" className="dl-np-btn" aria-label="Next">
            ⏭
          </button>
        </div>

        <div className="dl-np-title">Day Trip</div>
      </section>
    </div>
  );
};

/* 6. StepsCard */
export const StepsCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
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

  const baseHeights = [28, 52, 86, 56, 28, 22, 20, 26, 28, 36, 42, 56, 78, 54];
  const steps = 4280 + Math.round((Math.sin(elapsed * 1.4) + 1) * 6);

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="dl-card dl-card--light" aria-label={`Steps ${steps} of 8k`}>
        <header className="dl-head">
          <span className="dl-eyebrow">Steps</span>
          <span className="dl-meta-right">TODAY</span>
        </header>

        <div className="dl-steps-row">
          <span className="dl-steps-val">{steps.toLocaleString('en-US')}</span>
          <span className="dl-meta-right">/ 8k</span>
        </div>

        <div className="dl-steps-bars" aria-hidden="true">
          {baseHeights.map((h, i) => {
            const animH = autoAnimate ? h + Math.sin(elapsed * 2.4 + i * 0.7) * 8 : h;
            const bg =
              i < 7
                ? `linear-gradient(180deg, #ff9975 0%, #ff561f 100%)`
                : i === 7
                  ? '#1a1a1d'
                  : '#e5e5e2';
            return (
              <span
                key={i}
                className="dl-step-bar"
                style={{ height: `${Math.max(16, Math.min(100, animH))}%`, background: bg }}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
};
