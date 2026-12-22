import React, { useEffect, useState } from 'react';
import './daily-life.css';

/* 7. ClimateCard */
export const ClimateCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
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

  const temp = autoAnimate ? 21.5 + Math.sin(elapsed * 1.1 + 1.0) * 3.0 : 24.5;
  const frac = (temp - 16) / 12;
  const totalTicks = 44;
  const startDeg = -135;
  const sweepDeg = 270;
  const knobDeg = startDeg + frac * sweepDeg;
  const knobRad = ((knobDeg - 90) * Math.PI) / 180;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="dl-card dl-card--dark" aria-label={`Cabin climate ${temp.toFixed(1)} degrees`}>
        <header className="dl-head">
          <span className="dl-eyebrow">Climate</span>
          <span className="dl-meta-right">AUTO</span>
        </header>

        <svg viewBox="0 0 240 220" className="dl-climate-svg" aria-hidden="true">
          {Array.from({ length: totalTicks }, (_, i) => {
            const f = i / (totalTicks - 1);
            const deg = startDeg + f * sweepDeg;
            const rad = ((deg - 90) * Math.PI) / 180;
            const active = f <= frac;
            const rOut = 98;
            const rIn = i % 4 === 0 ? 79 : 84;
            return (
              <line
                key={i}
                x1={120 + rOut * Math.cos(rad)}
                y1={116 + rOut * Math.sin(rad)}
                x2={120 + rIn * Math.cos(rad)}
                y2={116 + rIn * Math.sin(rad)}
                stroke={active ? '#ff561f' : '#33343a'}
                strokeWidth={i % 4 === 0 ? 3.4 : 2.3}
                strokeLinecap="round"
              />
            );
          })}

          {/* Glowing active white dot */}
          <circle
            cx={120 + 91 * Math.cos(knobRad)}
            cy={116 + 91 * Math.sin(knobRad)}
            r="8.5"
            fill="#ffffff"
          />

          <text
            x="120"
            y="124"
            textAnchor="middle"
            fill="#ffffff"
            fontFamily="var(--font-sans)"
            fontWeight="700"
            fontSize="40"
          >
            {temp.toFixed(1)}°
          </text>
          <text
            x="120"
            y="150"
            textAnchor="middle"
            fill="#888a90"
            fontFamily="var(--font-sans)"
            fontSize="15"
          >
            Cabin
          </text>
        </svg>
      </section>
    </div>
  );
};

/* 8. MessagesCard */
export const MessagesCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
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

  const showReply = !autoAnimate || Math.floor(elapsed / 2.2) % 2 === 0;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="dl-card dl-card--light" aria-label="Messages from Mia">
        <header className="dl-head">
          <span className="dl-eyebrow">Messages</span>
          <span className="dl-meta-right">Mia</span>
        </header>

        <div className="dl-msgs">
          <div className="dl-bubble dl-bubble--in">Coffee at 9?</div>
          <div
            className="dl-bubble dl-bubble--out"
            style={{
              opacity: showReply ? 1 : 0.25,
              transform: showReply ? 'translateY(0) scale(1)' : 'translateY(8px) scale(0.95)',
              transition: 'all 320ms cubic-bezier(0.22, 1.25, 0.36, 1)',
            }}
          >
            On my way!
          </div>
          <div className="dl-typing" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                style={{
                  transform: `translateY(${Math.sin(elapsed * 5 + i * 1.1) * 2.5}px)`,
                  background: i === Math.floor(elapsed * 3) % 3 ? '#1a1a1d' : '#9c9ea4',
                }}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

/* 9. HydrationCard */
export const HydrationCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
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

  const waveFrac = autoAnimate ? 0.35 + ((Math.sin(elapsed * 1.15) + 1) / 2) * 0.08 : 0.35;
  const ml = Math.round(waveFrac * 2000);
  const pct = Math.round(waveFrac * 100);
  const yBase = 268 - waveFrac * 185;
  const shift = Math.sin(elapsed * 2.8) * 18;
  const dropY = 104 + ((elapsed * 58) % 62);

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="dl-card dl-card--dark" aria-label={`Hydration ${ml} ml, ${pct}% of daily goal`}>
        <header className="dl-head">
          <span className="dl-eyebrow">Hydration</span>
          <span className="dl-meta-right">+ 250 ml</span>
        </header>

        <div className="dl-hydra-val">
          {ml}
          <span>ml</span>
        </div>

        <svg viewBox="0 0 300 300" className="dl-hydra-svg" aria-hidden="true">
          <defs>
            <linearGradient id="dl-liquid" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ff6f3c" />
              <stop offset="100%" stopColor="#ec4512" />
            </linearGradient>
          </defs>

          {/* Falling water drop */}
          <path
            d={`M250,${dropY.toFixed(1)} C250,${(dropY + 12).toFixed(1)} 262,${(dropY + 18).toFixed(1)} 256,${(dropY + 26).toFixed(1)} C250,${(dropY + 32).toFixed(1)} 238,${(dropY + 24).toFixed(1)} 242,${(dropY + 16).toFixed(1)} Z`}
            fill="#ff5c26"
            fillOpacity="0.88"
          />

          {/* Secondary lighter crest wave */}
          <path
            d={`M0,${(yBase - 14).toFixed(1)} Q${(75 - shift).toFixed(1)},${(yBase - 30).toFixed(1)} 150,${(yBase - 8).toFixed(1)} T300,${(yBase - 14).toFixed(1)} L300,300 L0,300 Z`}
            fill="#ff8f65"
            fillOpacity="0.58"
          />
          {/* Main vermilion liquid wave */}
          <path
            d={`M0,${yBase.toFixed(1)} Q${(80 + shift).toFixed(1)},${(yBase + 16).toFixed(1)} 160,${(yBase - 6).toFixed(1)} T300,${yBase.toFixed(1)} L300,300 L0,300 Z`}
            fill="url(#dl-liquid)"
          />
        </svg>

        <footer className="dl-hydra-foot">
          <span>Daily goal</span>
          <span>{pct}%</span>
        </footer>
      </section>
    </div>
  );
};

/* 10. WalletCard */
export const WalletCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
  autoAnimate = true,
  className = '',
}) => {
  const [fanned, setFanned] = useState(true);

  useEffect(() => {
    if (!autoAnimate) return;
    const id = window.setInterval(() => setFanned((f) => !f), 2500);
    return () => window.clearInterval(id);
  }, [autoAnimate]);

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section
        className="dl-card dl-card--dark"
        aria-label="Wallet Metro City Pass ending in 2048"
        onClick={() => setFanned((f) => !f)}
        style={{ cursor: 'pointer' }}
      >
        <header className="dl-head">
          <span className="dl-eyebrow">Wallet</span>
          <span className="dl-meta-right">•• 2048</span>
        </header>

        <div className="dl-wallet-wrap">
          <div
            className="dl-wallet-back"
            style={{
              transform: fanned ? 'translateY(-6cqw) rotate(-2.5deg)' : 'translateY(0) rotate(0deg)',
              transition: 'transform 420ms cubic-bezier(0.22, 1.2, 0.36, 1)',
            }}
          />
          <div
            className="dl-wallet-metro"
            style={{
              transform: fanned ? 'translateY(3cqw) rotate(5deg)' : 'translateY(0) rotate(0deg)',
            }}
          >
            <svg
              viewBox="0 0 220 140"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
              aria-hidden="true"
            >
              {[28, 44, 60, 76, 92, 108].map((r) => (
                <circle
                  key={r}
                  cx="205"
                  cy="68"
                  r={r}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity="0.32"
                  strokeWidth="1.6"
                />
              ))}
            </svg>
            <span className="dl-wallet-metro__title">Metro</span>
            <span className="dl-wallet-metro__sub">CITY PASS</span>
          </div>
        </div>
      </section>
    </div>
  );
};

/* 11. RemindersCard */
const REMINDER_ITEMS = ['Pick up keys', 'Send the brief', 'Call Alex'];

export const RemindersCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
  autoAnimate = true,
  className = '',
}) => {
  const [checked, setChecked] = useState<boolean[]>([true, false, false]);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (!autoAnimate || manual) return;
    let count = 1;
    const id = window.setInterval(() => {
      count = (count % 3) + 1;
      setChecked([count >= 1, count >= 2, count >= 3]);
    }, 1800);
    return () => window.clearInterval(id);
  }, [autoAnimate, manual]);

  const doneCount = checked.filter(Boolean).length;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="dl-card dl-card--light" aria-label={`Reminders ${doneCount} of 3`}>
        <header className="dl-head">
          <span className="dl-eyebrow">Reminders</span>
          <span className="dl-meta-right">
            {doneCount} / {REMINDER_ITEMS.length}
          </span>
        </header>

        <div className="dl-rem-list">
          {REMINDER_ITEMS.map((text, idx) => (
            <button
              key={text}
              type="button"
              className={`dl-rem-item ${checked[idx] ? 'is-done' : ''}`}
              onClick={() => {
                setManual(true);
                setChecked((prev) => prev.map((v, i) => (i === idx ? !v : v)));
              }}
            >
              <span className="dl-rem-check">{checked[idx] ? '✓' : ''}</span>
              <span>{text}</span>
            </button>
          ))}
        </div>

        <div className="dl-rem-bar" aria-hidden="true">
          <div
            className="dl-rem-bar__fill"
            style={{ width: `${(doneCount / REMINDER_ITEMS.length) * 100}%` }}
          />
        </div>
      </section>
    </div>
  );
};

/* 12. FrontDoorCard */
export const FrontDoorCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
  autoAnimate = true,
  className = '',
}) => {
  const [locked, setLocked] = useState(true);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (!autoAnimate || manual) return;
    const id = window.setInterval(() => setLocked((l) => !l), 2700);
    return () => window.clearInterval(id);
  }, [autoAnimate, manual]);

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="dl-card dl-card--dark" aria-label="Front door Auto-lock">
        <header className="dl-head">
          <span className="dl-eyebrow">Front door</span>
          <span className="dl-meta-right">HOME</span>
        </header>

        <div>
          <div className="dl-lock-title">Auto-lock</div>
          <div className="dl-lock-sub">When I leave</div>
        </div>

        <button
          type="button"
          className="dl-lock-track"
          aria-pressed={locked}
          onClick={() => {
            setManual(true);
            setLocked((l) => !l);
          }}
        >
          <div className="dl-lock-dots" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="dl-lock-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <span
            className="dl-lock-knob"
            style={{ left: locked ? 'calc(56% - 2cqw)' : '2cqw' }}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" style={{ width: '7.5cqw', height: '7.5cqw' }} aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2.6" fill="currentColor" />
              <path
                d={locked ? 'M8 11V8a4 4 0 0 1 8 0v3' : 'M8 11V8a4 4 0 0 1 7.6-1.7'}
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </button>
      </section>
    </div>
  );
};
