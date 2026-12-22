import React, { useEffect, useRef, useState } from 'react';
import './audio-studio.css';

/* 1. VinylPlayerCard */
export interface VinylPlayerCardProps {
  title?: string;
  subtitle?: string;
  autoAnimate?: boolean;
  className?: string;
}

export const VinylPlayerCard: React.FC<VinylPlayerCardProps> = ({
  title = 'Soft Signal',
  subtitle = 'Studio Session / 01',
  autoAnimate = true,
  className = '',
}) => {
  const [playing, setPlaying] = useState(true);
  const [liked, setLiked] = useState(true);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!autoAnimate || !playing) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setElapsed((now - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoAnimate, playing]);

  const spinDeg = (elapsed * 42) % 360;
  const progressPct = 22 + ((elapsed * 6.5 + 52) % 72);

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="audio-card audio-card--2col" aria-label={`Now playing ${title}`}>
        <div className="vinyl-card__body">
          <svg viewBox="0 0 240 240" className="vinyl-disc-svg" aria-hidden="true">
            <defs>
              <linearGradient id="vinyl-sheen" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
                <stop offset="32%" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="68%" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.12" />
              </linearGradient>
              <linearGradient id="vinyl-label-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ff8569" />
                <stop offset="50%" stopColor="#ec7cb8" />
                <stop offset="100%" stopColor="#9f85ff" />
              </linearGradient>
              <clipPath id="vinyl-label-clip">
                <circle cx="120" cy="120" r="41" />
              </clipPath>
            </defs>

            <g transform={`rotate(${spinDeg.toFixed(1)} 120 120)`}>
              <circle cx="120" cy="120" r="112" fill="#0d0d11" stroke="#363742" strokeWidth="2.5" />
              {Array.from({ length: 14 }, (_, i) => (
                <circle
                  key={i}
                  cx="120"
                  cy="120"
                  r={52 + i * 4.2}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity={i % 3 === 0 ? 0.08 : 0.04}
                  strokeWidth="1"
                />
              ))}
              <circle cx="120" cy="120" r="111" fill="url(#vinyl-sheen)" />

              {/* Coral-to-violet diagonal striped center label */}
              <g clipPath="url(#vinyl-label-clip)">
                <circle cx="120" cy="120" r="41" fill="url(#vinyl-label-grad)" />
                {Array.from({ length: 12 }, (_, i) => (
                  <line
                    key={i}
                    x1={66 + i * 9}
                    y1="72"
                    x2={96 + i * 9}
                    y2="168"
                    stroke="#141419"
                    strokeWidth="3.6"
                  />
                ))}
              </g>
              <circle cx="120" cy="120" r="7.5" fill="#141418" />
            </g>
          </svg>

          <div className="vinyl-meta">
            <div>
              <div className="vinyl-meta__top">
                <span className="vinyl-eyebrow">Now playing</span>
                <button
                  type="button"
                  className="vinyl-heart"
                  aria-label="Favorite track"
                  onClick={() => setLiked((v) => !v)}
                  style={{ opacity: liked ? 1 : 0.35 }}
                >
                  ♥
                </button>
              </div>
              <div className="vinyl-track">{title}</div>
              <div className="vinyl-sub">{subtitle}</div>
            </div>

            <div>
              <div className="vinyl-scrubber" aria-hidden="true">
                <div className="vinyl-scrubber__fill" style={{ width: `${progressPct.toFixed(1)}%` }} />
                <div className="vinyl-scrubber__thumb" style={{ left: `${progressPct.toFixed(1)}%` }} />
              </div>

              <div className="vinyl-controls">
                <button type="button" className="vinyl-skip-btn" aria-label="Previous">
                  ⏮
                </button>
                <button
                  type="button"
                  className="vinyl-play-btn"
                  aria-label={playing ? 'Pause' : 'Play'}
                  onClick={() => setPlaying((p) => !p)}
                >
                  {playing ? '❚❚' : '▶'}
                </button>
                <button type="button" className="vinyl-skip-btn" aria-label="Next">
                  ⏭
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

/* 2. SpectrumCard */
export interface SpectrumCardProps {
  autoAnimate?: boolean;
  className?: string;
}

const SPEC_COLS = 16;
const SPEC_ROWS = 11;

function spectrumRowColor(rowFromBottom: number, isTop: boolean): string {
  if (isTop) return '#ffeae4';
  const stops = [
    '#9d84ff', '#a884ff', '#b584ff', '#c683f5', '#da80dc',
    '#ea7ebd', '#f57d9d', '#fc8080', '#ff876d', '#ff9468', '#ffad78',
  ];
  return stops[Math.min(stops.length - 1, rowFromBottom)];
}

export const SpectrumCard: React.FC<SpectrumCardProps> = ({ autoAnimate = true, className = '' }) => {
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

  const t = autoAnimate ? elapsed : 1.4;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="audio-card audio-card--1col" aria-label="Live audio spectrum analyzer">
        <header className="audio-head">
          <span className="audio-title">Spectrum</span>
          <span className="audio-tag audio-tag--coral">LIVE</span>
        </header>

        <svg viewBox="0 0 240 156" className="spectrum-svg" aria-hidden="true">
          {Array.from({ length: SPEC_COLS }, (_, col) => {
            const energy =
              0.42 +
              0.32 * Math.sin(t * 3.8 + col * 0.58) +
              0.22 * Math.cos(t * 6.1 - col * 0.92);
            const litCount = Math.max(2, Math.min(SPEC_ROWS, Math.round(energy * SPEC_ROWS)));
            return Array.from({ length: SPEC_ROWS }, (_, row) => {
              const rowFromBottom = SPEC_ROWS - 1 - row;
              const isLit = rowFromBottom < litCount;
              const isPeak = rowFromBottom === litCount - 1;
              return (
                <rect
                  key={`${col}-${row}`}
                  x={col * 15.1}
                  y={row * 14.1}
                  width="11.4"
                  height="9.6"
                  rx="2.6"
                  fill={isLit ? spectrumRowColor(rowFromBottom, isPeak) : '#23242d'}
                  fillOpacity={isLit ? 0.95 : 0.72}
                />
              );
            });
          })}
        </svg>

        <footer className="spectrum-axis">
          <span>60</span>
          <span>1K</span>
          <span>16K</span>
        </footer>
      </section>
    </div>
  );
};

/* 3. TempoDialCard */
export interface TempoDialCardProps {
  initialBpm?: number;
  autoAnimate?: boolean;
  className?: string;
}

export const TempoDialCard: React.FC<TempoDialCardProps> = ({
  initialBpm = 120,
  autoAnimate = true,
  className = '',
}) => {
  const [bpm, setBpm] = useState(initialBpm);
  const [elapsed, setElapsed] = useState(0);
  const lastTapRef = useRef<number | null>(null);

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

  const handleTap = () => {
    const now = performance.now();
    if (lastTapRef.current !== null) {
      const diff = now - lastTapRef.current;
      if (diff > 250 && diff < 1500) {
        setBpm(Math.round(60000 / diff));
      }
    }
    lastTapRef.current = now;
  };

  const pulse = autoAnimate ? (Math.sin(elapsed * (bpm / 60) * Math.PI * 2) + 1) / 2 : 0.5;
  const activeRatio = Math.min(1, Math.max(0.15, (bpm - 60) / 120));
  const totalTicks = 44;
  const startDeg = -140;
  const sweepDeg = 280;
  const pointerDeg = startDeg + activeRatio * sweepDeg;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="audio-card audio-card--1col" aria-label={`Tempo ${bpm} BPM`}>
        <header className="audio-head">
          <span className="audio-title">Tempo</span>
          <span className="audio-tag audio-tag--muted">BPM</span>
        </header>

        <div className="tempo-wrap">
          <button
            type="button"
            className="tempo-dial-btn"
            onClick={handleTap}
            aria-label="Tap to set tempo"
          >
            <svg viewBox="0 0 220 220" className="tempo-dial-svg">
              <defs>
                <radialGradient id="tempo-knob" cx="35%" cy="28%" r="72%">
                  <stop offset="0%" stopColor="#353640" />
                  <stop offset="68%" stopColor="#1d1e25" />
                  <stop offset="100%" stopColor="#121217" />
                </radialGradient>
              </defs>

              {Array.from({ length: totalTicks }, (_, i) => {
                const frac = i / (totalTicks - 1);
                const deg = startDeg + frac * sweepDeg;
                const rad = ((deg - 90) * Math.PI) / 180;
                const active = frac <= activeRatio;
                const isMajor = i % 4 === 0;
                const rOut = 98;
                const rIn = isMajor ? 82 : 87;
                return (
                  <line
                    key={i}
                    x1={110 + rOut * Math.cos(rad)}
                    y1={110 + rOut * Math.sin(rad)}
                    x2={110 + rIn * Math.cos(rad)}
                    y2={110 + rIn * Math.sin(rad)}
                    stroke={active ? '#ff8467' : '#353642'}
                    strokeOpacity={active ? 0.72 + pulse * 0.28 : 0.9}
                    strokeWidth={isMajor ? 3 : 2}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Center raised knob */}
              <circle
                cx="110"
                cy="110"
                r="64"
                fill="url(#tempo-knob)"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="2"
              />

              {/* Pointer notch on knob */}
              <g transform={`rotate(${pointerDeg} 110 110)`}>
                <line
                  x1="110"
                  y1="56"
                  x2="110"
                  y2="72"
                  stroke="#ff8467"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
              </g>

              <text
                x="110"
                y="119"
                textAnchor="middle"
                fill="#ffffff"
                fontFamily="var(--font-sans)"
                fontWeight="700"
                fontSize="36"
              >
                {bpm}
              </text>
            </svg>
          </button>

          <span className="tempo-caption">Tap tempo</span>
        </div>
      </section>
    </div>
  );
};

/* 4. DrumPadsCard */
export interface DrumPadsCardProps {
  bank?: string;
  autoAnimate?: boolean;
  className?: string;
}

const PAD_SEQUENCE: Array<{ coral: number[]; lavender: number[] }> = [
  { coral: [1], lavender: [3, 5] },
  { coral: [4], lavender: [0, 8] },
  { coral: [6, 2], lavender: [4] },
  { coral: [7], lavender: [1, 3] },
];

export const DrumPadsCard: React.FC<DrumPadsCardProps> = ({
  bank = 'A1',
  autoAnimate = true,
  className = '',
}) => {
  const [step, setStep] = useState(0);
  const [manualPad, setManualPad] = useState<number | null>(null);

  useEffect(() => {
    if (!autoAnimate) return;
    const id = window.setInterval(() => setStep((s) => (s + 1) % PAD_SEQUENCE.length), 500);
    return () => window.clearInterval(id);
  }, [autoAnimate]);

  const active = PAD_SEQUENCE[step];

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="audio-card audio-card--1col" aria-label={`Drum pads bank ${bank}`}>
        <header className="audio-head">
          <span className="audio-title">Drum pads</span>
          <span className="audio-tag audio-tag--lavender">{bank}</span>
        </header>

        <div className="drumpads-grid">
          {Array.from({ length: 9 }, (_, i) => {
            const isCoral = manualPad === i || active.coral.includes(i);
            const isLav = !isCoral && active.lavender.includes(i);
            return (
              <button
                key={i}
                type="button"
                aria-label={`Drum pad ${i + 1}`}
                className={`drumpad-btn ${isCoral ? 'is-coral' : isLav ? 'is-lavender' : ''}`}
                onMouseDown={() => setManualPad(i)}
                onMouseUp={() => setManualPad(null)}
                onMouseLeave={() => setManualPad(null)}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
};

/* 5. MixerCard */
export interface MixerCardProps {
  gainLabel?: string;
  autoAnimate?: boolean;
  className?: string;
}

const CHANNELS = [
  { label: 'K', color: '#ff8366', base: 68 },
  { label: 'S', color: '#ec7ca8', base: 36 },
  { label: 'H', color: '#a88bff', base: 60 },
  { label: 'B', color: '#ff8a6b', base: 30 },
  { label: 'V', color: '#b49aff', base: 22 },
];

export const MixerCard: React.FC<MixerCardProps> = ({
  gainLabel = '-3 dB',
  autoAnimate = true,
  className = '',
}) => {
  const [levels, setLevels] = useState(CHANNELS.map((c) => c.base));
  const [elapsed, setElapsed] = useState(0);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (!autoAnimate || manual) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setElapsed((now - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoAnimate, manual]);

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="audio-card audio-card--1col" aria-label="5-channel audio mixer">
        <header className="audio-head">
          <span className="audio-title">Mixer</span>
          <span className="audio-tag audio-tag--coral">{gainLabel}</span>
        </header>

        <div className="mixer-channels">
          {CHANNELS.map((ch, idx) => {
            const pct = manual
              ? levels[idx]
              : Math.min(86, Math.max(14, ch.base + Math.sin(elapsed * 1.9 + idx * 1.25) * 18));
            return (
              <div key={ch.label} className="mixer-ch">
                <div
                  className="mixer-slot"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const yFrac = 1 - (e.clientY - rect.top) / rect.height;
                    setManual(true);
                    setLevels((prev) =>
                      prev.map((v, i) => (i === idx ? Math.round(Math.min(88, Math.max(12, yFrac * 100))) : v)),
                    );
                  }}
                >
                  <div
                    className="mixer-fill"
                    style={{
                      height: `${pct.toFixed(1)}%`,
                      background: ch.color,
                      boxShadow: `0 0 12px ${ch.color}88`,
                    }}
                  />
                  <div className="mixer-cap" style={{ bottom: `${pct.toFixed(1)}%` }} />
                </div>
                <span className="mixer-ch-label">{ch.label}</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
