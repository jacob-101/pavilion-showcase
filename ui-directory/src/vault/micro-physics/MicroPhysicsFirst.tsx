import React, { useEffect, useState } from 'react';
import './micro-physics.css';

/* 1. FocusTimerCard */
export const FocusTimerCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
  autoAnimate = true,
  className = '',
}) => {
  const [secsLeft, setSecsLeft] = useState(24 * 60 + 59);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!autoAnimate) return;
    const secId = window.setInterval(() => {
      setSecsLeft((s) => (s <= 24 * 60 + 50 ? 24 * 60 + 59 : s - 1));
    }, 1000);
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setElapsed((now - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      window.clearInterval(secId);
      cancelAnimationFrame(raf);
    };
  }, [autoAnimate]);

  const mm = String(Math.floor(secsLeft / 60)).padStart(2, '0');
  const ss = String(secsLeft % 60).padStart(2, '0');
  const heights = [50, 74, 92, 86, 62, 44, 38, 38, 36, 34, 34, 34];

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="mp-card mp-card--dark" aria-label={`Focus timer ${mm}:${ss}`}>
        <header className="mp-head">
          <span className="mp-eyebrow">
            <span className="mp-dot" /> Focus
          </span>
          <span className="mp-right">01</span>
        </header>

        <div>
          <div className="mp-focus-time">
            {mm}:{ss}
          </div>
          <div className="mp-focus-sub">Deep work sprint</div>
        </div>

        <div className="mp-focus-bars" aria-hidden="true">
          {heights.map((h, i) => {
            const lit = i < 9;
            const pulse = autoAnimate && lit ? Math.sin(elapsed * 3.8 + i * 0.65) * 18 : 0;
            return (
              <span
                key={i}
                className="mp-focus-bar"
                style={{
                  height: `${Math.max(26, Math.min(100, h + pulse))}%`,
                  background: lit ? '#f94e1b' : '#2a2b30',
                }}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
};

/* 2. TapAndPayCard */
export const TapAndPayCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
  autoAnimate = true,
  className = '',
}) => {
  const [paid, setPaid] = useState(false);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (!autoAnimate || manual) return;
    const id = window.setInterval(() => setPaid((p) => !p), 2600);
    return () => window.clearInterval(id);
  }, [autoAnimate, manual]);

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="mp-card mp-card--light" aria-label="Tap and Pay $48.00">
        <header className="mp-head">
          <span className="mp-eyebrow">Tap &amp; Pay</span>
          <span className="mp-right">•• 8042</span>
        </header>

        <div>
          <div className="mp-pay-amount">
            $48<span className="mp-pay-cents">.00</span>
          </div>
          <div className="mp-pay-sub">Matcha &amp; sketchbook</div>
        </div>

        <button
          type="button"
          className={`mp-pay-btn ${paid ? 'is-paid' : ''}`}
          onClick={() => {
            setManual(true);
            setPaid((p) => !p);
          }}
        >
          {!paid && (
            <span className="mp-pay-puck" aria-hidden="true">
              →
            </span>
          )}
          <span>{paid ? '✓ Paid' : 'Slide to pay'}</span>
        </button>
      </section>
    </div>
  );
};

/* 3. VoiceAiCard */
export const VoiceAiCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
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

  const t = autoAnimate ? elapsed : 0.8;
  const coreR = 23 + Math.sin(t * 4.2) * 3.5;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="mp-card mp-card--dark" aria-label="Voice AI Live Summarize today">
        <header className="mp-head">
          <span className="mp-eyebrow">
            <span className="mp-dot" /> Voice AI
          </span>
          <span className="mp-right">LIVE</span>
        </header>

        <svg viewBox="0 0 180 160" className="mp-voice-svg" aria-hidden="true">
          <circle cx="90" cy="80" r="56" fill="none" stroke="#f94e1b" strokeOpacity="0.28" strokeWidth="2.5" />
          <circle cx="90" cy="80" r="44" fill="#f94e1b" fillOpacity="0.16" />
          <circle cx="90" cy="80" r={coreR.toFixed(1)} fill="#f94e1b" />
          {Array.from({ length: 8 }, (_, i) => {
            const angle = (i * 45 * Math.PI) / 180 + t * 1.15;
            const orbit = 48 + Math.sin(t * 3.4 + i) * 6;
            return (
              <circle
                key={i}
                cx={(90 + orbit * Math.cos(angle)).toFixed(1)}
                cy={(80 + orbit * Math.sin(angle)).toFixed(1)}
                r={i % 2 === 0 ? 5.2 : 3.8}
                fill="#ffffff"
              />
            );
          })}
        </svg>

        <div className="mp-voice-sub">Summarize today</div>
      </section>
    </div>
  );
};

/* 4. ReadingStreakCard */
export const ReadingStreakCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
  autoAnimate = true,
  className = '',
}) => {
  const [days, setDays] = useState(18);

  useEffect(() => {
    if (!autoAnimate) return;
    const seq = [17, 18, 19, 18];
    let i = 1;
    const id = window.setInterval(() => {
      i = (i + 1) % seq.length;
      setDays(seq[i]);
    }, 1500);
    return () => window.clearInterval(id);
  }, [autoAnimate]);

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="mp-card mp-card--light" aria-label={`Reading streak ${days} days`}>
        <header className="mp-head">
          <span className="mp-eyebrow">Reading</span>
          <span className="mp-right">STREAK</span>
        </header>

        <div className="mp-read-val">
          {days}
          <span>days</span>
        </div>

        <div className="mp-read-grid" aria-hidden="true">
          {Array.from({ length: 21 }, (_, i) => {
            let bg = '#e7e7e3';
            if (i === 0 || i === 1 || i === 15) bg = '#f94e1b';
            else if (i === 13) bg = '#151517';
            else if (i < days - 4) bg = '#fac2ae';
            return <span key={i} className="mp-read-dot" style={{ background: bg }} />;
          })}
        </div>
      </section>
    </div>
  );
};

/* 5. StudioMixCard */
export const StudioMixCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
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

  const bases = [76, 38, 22, 92, 78];
  const db = Math.round(-6 + Math.sin(elapsed * 2.2) * 4);

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="mp-card mp-card--dark" aria-label="Studio Mix Analog Warmth">
        <header className="mp-head">
          <span className="mp-eyebrow">Studio Mix</span>
          <span className="mp-right">{db} dB</span>
        </header>

        <div className="mp-mix-title">Analog Warmth</div>

        <div className="mp-mix-bars" aria-hidden="true">
          {bases.map((b, i) => {
            const h = autoAnimate
              ? Math.max(18, Math.min(96, b + Math.sin(elapsed * 3.1 + i * 1.4) * 26))
              : b;
            const hot = h > 48;
            return (
              <div key={i} className="mp-mix-slot">
                <div
                  className="mp-mix-fill"
                  style={{
                    height: `${h.toFixed(1)}%`,
                    background: hot ? '#f94e1b' : '#2d2e34',
                  }}
                >
                  <span className="mp-mix-cap" />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

/* 6. CourierCard */
export const CourierCard: React.FC<{ autoAnimate?: boolean; className?: string }> = ({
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

  const progress = autoAnimate ? (0.14 + elapsed * 0.22) % 1.15 : 0.14;
  const clamped = Math.min(1, progress);
  const arrived = clamped > 0.94;
  const mins = Math.max(1, Math.round((1 - clamped) * 12));

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="mp-card mp-card--light" aria-label="Courier #204 Cafe to Studio">
        <header className="mp-head">
          <span className="mp-eyebrow">Courier #204</span>
          <span className="mp-right mp-right--orange">{arrived ? 'Arrived' : `${mins} min`}</span>
        </header>

        <div className="mp-courier-route">
          <span className="mp-courier-place">Cafe</span>
          <span className="mp-courier-dist">1.2 km</span>
          <span className="mp-courier-place">Studio</span>
        </div>

        <div className="mp-courier-track" aria-hidden="true">
          <div className="mp-courier-fill" style={{ width: `${(clamped * 100).toFixed(1)}%` }} />
          <span className="mp-courier-puck" style={{ left: `${(clamped * 100).toFixed(1)}%` }}>
            {arrived ? '✓' : '→'}
          </span>
        </div>

        <footer className="mp-courier-foot">
          <span style={{ color: '#828388' }}>Picked up</span>
          <span style={{ fontWeight: 700 }}>{arrived ? 'At Studio' : 'En route'}</span>
        </footer>
      </section>
    </div>
  );
};
