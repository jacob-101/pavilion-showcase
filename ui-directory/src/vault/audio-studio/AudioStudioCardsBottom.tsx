import React, { useEffect, useMemo, useState } from 'react';
import './audio-studio.css';

/* 6. StereoFieldCard */
export interface StereoFieldCardProps {
  modeLabel?: string;
  autoAnimate?: boolean;
  className?: string;
}

export const StereoFieldCard: React.FC<StereoFieldCardProps> = ({
  modeLabel = 'Orbit',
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

  const t = autoAnimate ? elapsed : 0.6;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="audio-card audio-card--1col" aria-label={`3D Stereo field ${modeLabel}`}>
        <header className="audio-head">
          <span className="audio-title">Stereo field</span>
          <span className="audio-tag audio-tag--lavender">3D</span>
        </header>

        <svg viewBox="0 0 220 200" className="stereo-svg" aria-hidden="true">
          <defs>
            <radialGradient id="stereo-core-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="40%" stopColor="#ffb399" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
            </radialGradient>
          </defs>

          <g transform="translate(110 100)">
            {Array.from({ length: 10 }, (_, i) => {
              const angle = i * 18 + t * 24;
              const rx = 54 + Math.sin(t * 2 + i * 0.6) * 8;
              const ry = 30 + Math.cos(t * 1.7 + i * 0.5) * 6;
              const isWarm = i % 2 === 0;
              return (
                <ellipse
                  key={i}
                  cx="0"
                  cy="0"
                  rx={rx.toFixed(1)}
                  ry={ry.toFixed(1)}
                  fill="none"
                  stroke={isWarm ? '#ff9377' : '#a78bfa'}
                  strokeOpacity={0.34 + (i % 3) * 0.16}
                  strokeWidth="1.4"
                  transform={`rotate(${angle.toFixed(1)})`}
                />
              );
            })}
            <circle cx="0" cy="0" r="26" fill="url(#stereo-core-glow)" />
            <circle cx="0" cy="0" r="10.5" fill="#ffffff" />
          </g>
        </svg>

        <div className="stereo-caption">{modeLabel}</div>
      </section>
    </div>
  );
};

/* 7. LoopEditorCard */
export interface LoopEditorCardProps {
  barsLabel?: string;
  autoAnimate?: boolean;
  className?: string;
}

export const LoopEditorCard: React.FC<LoopEditorCardProps> = ({
  barsLabel = '2 BARS',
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

  const bars = useMemo(() => {
    return Array.from({ length: 70 }, (_, i) => {
      const a = Math.abs(Math.sin(i * 0.42 + 0.5)) * 0.55;
      const b = Math.abs(Math.cos(i * 1.13)) * 0.45;
      return Math.max(0.14, Math.min(1, a + b));
    });
  }, []);

  const loopStart = 24;
  const loopEnd = 57;
  const playFrac = autoAnimate ? (0.45 + elapsed / 5.0) % 1 : 0.8;
  const playBar = loopStart + playFrac * (loopEnd - loopStart);
  const currentSec = playFrac * 8.0;

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="audio-card audio-card--2col" aria-label={`Loop editor ${barsLabel}`}>
        <header className="audio-head">
          <span className="audio-title">Loop editor</span>
          <span className="audio-tag audio-tag--lavender">{barsLabel}</span>
        </header>

        <svg viewBox="0 0 700 180" className="loop-svg" aria-hidden="true">
          <defs>
            <linearGradient id="loop-wave-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ff8868" />
              <stop offset="50%" stopColor="#ea79b6" />
              <stop offset="100%" stopColor="#9f82ff" />
            </linearGradient>
          </defs>

          {/* Top timeline ruler ticks */}
          <g stroke="#3e404e" strokeWidth="1.4">
            {Array.from({ length: 58 }, (_, i) => (
              <line
                key={i}
                x1={10 + i * 11.8}
                y1="6"
                x2={10 + i * 11.8}
                y2={i % 4 === 0 ? 15 : 10}
              />
            ))}
          </g>

          {/* Highlighted loop region backdrop */}
          <rect
            x={loopStart * 10}
            y="24"
            width={(loopEnd - loopStart) * 10}
            height="148"
            rx="6"
            fill="#a78bfa"
            fillOpacity="0.06"
          />

          {/* Waveform bars */}
          {bars.map((amp, i) => {
            const inLoop = i >= loopStart && i <= loopEnd;
            const h = amp * 134;
            const y = 98 - h / 2;
            return (
              <rect
                key={i}
                x={i * 10 + 1}
                y={y.toFixed(1)}
                width="5.2"
                height={h.toFixed(1)}
                rx="2.6"
                fill={inLoop ? 'url(#loop-wave-grad)' : i < loopStart ? '#8a685b' : '#585282'}
                fillOpacity={inLoop ? 0.96 : 0.55}
              />
            );
          })}

          {/* Loop start (coral) & end (lavender) handles */}
          <line x1={loopStart * 10} y1="24" x2={loopStart * 10} y2="172" stroke="#ff9678" strokeWidth="2.4" />
          <rect x={loopStart * 10} y="24" width="16" height="12" rx="3" fill="#ff9678" />
          <line x1={loopEnd * 10} y1="24" x2={loopEnd * 10} y2="172" stroke="#b69eff" strokeWidth="2.4" />
          <rect x={loopEnd * 10 - 16} y="24" width="16" height="12" rx="3" fill="#b69eff" />

          {/* Sweeping white playhead */}
          <g transform={`translate(${(playBar * 10).toFixed(1)}, 0)`}>
            <line x1="0" y1="22" x2="0" y2="174" stroke="#ffffff" strokeWidth="2.6" />
            <polygon points="-6,18 6,18 0,27" fill="#ffffff" />
          </g>
        </svg>

        <footer className="loop-footer">
          <span>00:00.0</span>
          <span className="loop-footer__now">00:0{currentSec.toFixed(1)}</span>
          <span>00:08.0</span>
        </footer>
      </section>
    </div>
  );
};

/* 8. KeyboardCard */
export interface KeyboardCardProps {
  scaleLabel?: string;
  autoAnimate?: boolean;
  className?: string;
}

const CHORDS: Array<Record<number, 'coral' | 'pink' | 'lavender'>> = [
  { 5: 'coral', 6: 'pink', 8: 'lavender' },
  { 2: 'coral', 4: 'pink', 6: 'lavender' },
  { 0: 'lavender', 2: 'pink', 4: 'coral' },
  { 3: 'coral', 5: 'pink', 7: 'lavender' },
];

// Black keys positioned between white key indices (10 white keys: C D E F G A B C D E)
const BLACK_KEY_POSITIONS = [7.1, 17.1, 37.1, 47.1, 57.1, 77.1, 87.1];

export const KeyboardCard: React.FC<KeyboardCardProps> = ({
  scaleLabel = 'C MAJOR',
  autoAnimate = true,
  className = '',
}) => {
  const [chordIdx, setChordIdx] = useState(0);
  const [pressedKey, setPressedKey] = useState<number | null>(null);

  useEffect(() => {
    if (!autoAnimate) return;
    const id = window.setInterval(() => setChordIdx((c) => (c + 1) % CHORDS.length), 1100);
    return () => window.clearInterval(id);
  }, [autoAnimate]);

  const activeChord = CHORDS[chordIdx];

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="audio-card audio-card--2col" aria-label={`Keyboard ${scaleLabel}`}>
        <header className="audio-head">
          <span className="audio-title">Keyboard</span>
          <span className="audio-tag audio-tag--coral">{scaleLabel}</span>
        </header>

        <div className="piano-wrap">
          {Array.from({ length: 10 }, (_, i) => {
            const color = pressedKey === i ? 'coral' : activeChord[i];
            return (
              <button
                key={i}
                type="button"
                aria-label={`Piano key ${i + 1}`}
                className={`piano-white ${color ? `is-${color}` : ''}`}
                onMouseDown={() => setPressedKey(i)}
                onMouseUp={() => setPressedKey(null)}
                onMouseLeave={() => setPressedKey(null)}
              />
            );
          })}

          {BLACK_KEY_POSITIONS.map((leftPct, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Sharp key ${i + 1}`}
              className="piano-black"
              style={{ left: `${leftPct}%` }}
            />
          ))}
        </div>
      </section>
    </div>
  );
};

/* 9. OutputCard */
export interface OutputCardProps {
  dbLabel?: string;
  autoAnimate?: boolean;
  className?: string;
}

export const OutputCard: React.FC<OutputCardProps> = ({
  dbLabel = '-6 dB',
  autoAnimate = true,
  className = '',
}) => {
  const [volume, setVolume] = useState(76);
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

  const levelL = Math.round(((volume / 100) * 12.5 + Math.sin(elapsed * 7.2) * 2.4));
  const levelR = Math.round(((volume / 100) * 12.2 + Math.cos(elapsed * 6.5) * 2.4));

  const ledColor = (i: number) => {
    if (i < 8) return '#a48aff';
    if (i < 11) return '#e57eb8';
    return '#ff7c6e';
  };

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section className="audio-card audio-card--1col" aria-label={`Master output ${dbLabel}`}>
        <header className="audio-head">
          <span className="audio-title">Output</span>
          <span className="audio-tag audio-tag--lavender">{dbLabel}</span>
        </header>

        <div className="output-meters" aria-hidden="true">
          {[
            { ch: 'L', lvl: levelL },
            { ch: 'R', lvl: levelR },
          ].map((row) => (
            <div key={row.ch} className="output-meter-row">
              <span className="output-meter-ch">{row.ch}</span>
              <div className="output-meter-bars">
                {Array.from({ length: 16 }, (_, i) => (
                  <span
                    key={i}
                    className="output-led"
                    style={
                      i < row.lvl
                        ? { background: ledColor(i), boxShadow: `0 0 6px ${ledColor(i)}88` }
                        : undefined
                    }
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        <div
          className="output-slider-track"
          role="slider"
          aria-label="Master output volume"
          aria-valuemin={24}
          aria-valuemax={100}
          aria-valuenow={volume}
          tabIndex={0}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const frac = (e.clientX - rect.left) / rect.width;
            setVolume(Math.round(Math.min(100, Math.max(30, frac * 100))));
          }}
        >
          <div className="output-slider-fill" style={{ width: `${volume}%` }}>
            <svg viewBox="0 0 24 24" className="output-speaker" width="22" height="22" fill="currentColor" aria-hidden="true">
              <path d="M11 5 6 9H3v6h3l5 4V5Zm4.54 3.46a5 5 0 0 1 0 7.08l-1.41-1.41a3 3 0 0 0 0-4.26l1.41-1.41Z" />
            </svg>
            <span className="output-thumb" aria-hidden="true" />
          </div>
        </div>
      </section>
    </div>
  );
};
