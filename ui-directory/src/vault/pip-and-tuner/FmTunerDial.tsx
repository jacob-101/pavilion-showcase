import React, { useEffect, useRef, useState } from 'react';
import './pip-and-tuner.css';

export interface FmStation {
  freq: number;
  name: string;
}

export interface FmTunerDialProps {
  minFreq?: number;
  maxFreq?: number;
  initialFreq?: number;
  stations?: FmStation[];
  /** Auto-flings smoothly between stations until you drag or click */
  autoAnimate?: boolean;
  onFrequencyChange?: (freq: number, station: FmStation | null) => void;
  className?: string;
}

export const DEFAULT_FM_STATIONS: FmStation[] = [
  { freq: 88.4, name: 'Ambient FM' },
  { freq: 91.5, name: 'KEXP Live' },
  { freq: 94.7, name: 'Lo-Fi Tokyo' },
  { freq: 98.3, name: 'Midnight Jazz' },
  { freq: 102.1, name: 'Velvet Soul' },
  { freq: 107.8, name: 'Night Drive' },
];

// Pixels per 0.1 MHz tick step
const PX_PER_TENTH = 9.5;

export const FmTunerDial: React.FC<FmTunerDialProps> = ({
  minFreq = 87.5,
  maxFreq = 108.0,
  initialFreq = 94.7,
  stations = DEFAULT_FM_STATIONS,
  autoAnimate = true,
  onFrequencyChange,
  className = '',
}) => {
  const [freq, setFreq] = useState(initialFreq);
  const [needleTilt, setNeedleTilt] = useState(0);
  const [dragging, setDragging] = useState(false);

  const stateRef = useRef({
    freq: initialFreq,
    velocity: 0, // in MHz per second
    dragging: false,
    manual: false,
    targetFreq: null as number | null,
    lastX: 0,
    lastTime: 0,
    tilt: 0,
  });

  // Physics loop: inertia coasting, magnetic snap to 0.1 MHz & preset stations, and spring needle deflection
  useEffect(() => {
    let raf = 0;
    let prev = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const s = stateRef.current;

      if (!s.dragging) {
        if (s.targetFreq !== null) {
          // Critically damped spring glide to clicked/demo preset (no overshoot past band edges)
          const diff = s.targetFreq - s.freq;
          s.velocity += diff * 36 * dt;
          s.velocity *= Math.pow(0.0012, dt);
          s.freq += s.velocity * dt;
          if (Math.abs(diff) < 0.02 && Math.abs(s.velocity) < 0.08) {
            s.freq = s.targetFreq;
            s.velocity = 0;
            s.targetFreq = null;
          }
        } else if (Math.abs(s.velocity) > 0.004) {
          s.freq += s.velocity * dt;
          // Natural coasting friction
          s.velocity *= Math.pow(0.075, dt);

          // Bounce softly off band limits
          if (s.freq < minFreq) {
            s.freq = minFreq;
            s.velocity *= -0.25;
          } else if (s.freq > maxFreq) {
            s.freq = maxFreq;
            s.velocity *= -0.25;
          }

          // Magnetic pull onto nearest preset or 0.1 MHz tick when slowing down
          if (Math.abs(s.velocity) < 1.2) {
            const nearestPreset = stations.find((st) => Math.abs(st.freq - s.freq) < 0.25);
            const snapTarget = nearestPreset ? nearestPreset.freq : Math.round(s.freq * 10) / 10;
            s.freq += (snapTarget - s.freq) * Math.min(1, dt * 10);
            if (Math.abs(s.velocity) < 0.06 && Math.abs(snapTarget - s.freq) < 0.008) {
              s.freq = snapTarget;
              s.velocity = 0;
            }
          }
        }
      }

      // Velocity-coupled vermilion needle tilt (leans realistically with tape momentum!)
      const desiredTilt = Math.max(-13, Math.min(13, -s.velocity * 1.15));
      s.tilt += (desiredTilt - s.tilt) * Math.min(1, dt * 16);

      const clamped = Math.max(minFreq, Math.min(maxFreq, s.freq));
      s.freq = clamped;

      setFreq(clamped);
      setNeedleTilt(s.tilt);
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [minFreq, maxFreq, stations]);

  // Demo fling cycle between stations until user interacts
  useEffect(() => {
    if (!autoAnimate) return;
    const demoTargets = [94.7, 107.8, 88.4, 98.3, 91.5];
    let idx = 0;
    const id = window.setInterval(() => {
      if (stateRef.current.manual || stateRef.current.dragging) return;
      idx = (idx + 1) % demoTargets.length;
      stateRef.current.targetFreq = demoTargets[idx];
    }, 2600);
    return () => window.clearInterval(id);
  }, [autoAnimate]);

  const roundedFreq = Math.round(freq * 10) / 10;
  const lockedStation =
    stations.find((st) => Math.abs(st.freq - roundedFreq) < 0.06) ?? null;

  useEffect(() => {
    onFrequencyChange?.(roundedFreq, lockedStation);
  }, [roundedFreq, lockedStation, onFrequencyChange]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow preset buttons to handle clicks cleanly
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const s = stateRef.current;
    s.dragging = true;
    s.manual = true;
    s.targetFreq = null;
    s.velocity = 0;
    s.lastX = e.clientX;
    s.lastTime = performance.now();
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = stateRef.current;
    if (!s.dragging) return;
    const now = performance.now();
    const dx = e.clientX - s.lastX;
    const dt = Math.max(0.008, (now - s.lastTime) / 1000);
    const dFreq = -(dx / PX_PER_TENTH) * 0.1;
    s.freq = Math.max(minFreq, Math.min(maxFreq, s.freq + dFreq));
    s.velocity = dFreq / dt;
    s.lastX = e.clientX;
    s.lastTime = now;
  };

  const handlePointerUp = () => {
    stateRef.current.dragging = false;
    setDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 1) return;
    const s = stateRef.current;
    s.manual = true;
    s.targetFreq = null;
    s.velocity += (delta * 0.025);
  };

  const jumpTo = (target: number) => {
    const s = stateRef.current;
    s.manual = true;
    s.targetFreq = target;
  };

  // Render visible ruler ticks around current center frequency with bell-curve height taper
  const centerIdx = Math.round(freq * 10);
  const halfSpan = 26;
  const viewW = 480;
  const viewCenter = viewW / 2;

  return (
    <section className={`tuner-card ${className}`.trim()} aria-label={`FM Tuner ${roundedFreq.toFixed(1)} MHz`}>
      <div
        className={`tuner-surface ${dragging ? 'is-dragging' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
      >
        {/* Spring-tilting Vermilion Needle + Rolling Digit Pill */}
        <div
          className="tuner-needle-anchor"
          style={{ transform: `rotate(${needleTilt.toFixed(2)}deg)` }}
        >
          <div className="tuner-badge">{roundedFreq.toFixed(1)}</div>
          <div className="tuner-pin" />
        </div>

        {/* Tapered Ruler Tick Tape */}
        <div className="tuner-tape-wrap">
          <svg viewBox={`0 0 ${viewW} 112`} className="tuner-tape-svg" aria-hidden="true">
            {Array.from({ length: halfSpan * 2 + 1 }, (_, offset) => {
              const tickIdx = centerIdx - halfSpan + offset;
              const tickFreq = tickIdx / 10;
              if (tickFreq < minFreq - 0.001 || tickFreq > maxFreq + 0.001) return null;

              const dxPx = (tickFreq - freq) * 10 * PX_PER_TENTH;
              const x = viewCenter + dxPx;
              const normDist = Math.min(1, Math.abs(dxPx) / (viewW * 0.46));
              // Smooth bell-curve taper matching the recording
              const envelope = Math.pow(Math.cos((normDist * Math.PI) / 2), 1.55);
              if (envelope <= 0.02) return null;

              const isMajor = tickIdx % 10 === 0;
              const isHalf = tickIdx % 5 === 0 && !isMajor;
              const isPreset = stations.some((st) => Math.round(st.freq * 10) === tickIdx);

              const baseH = isMajor ? 40 : isHalf ? 32 : 24;
              const h = baseH * (0.28 + 0.72 * envelope);
              const y1 = 58 - h / 2;
              const y2 = 58 + h / 2;

              return (
                <g key={tickIdx}>
                  <line
                    x1={x.toFixed(1)}
                    y1={y1.toFixed(1)}
                    x2={x.toFixed(1)}
                    y2={y2.toFixed(1)}
                    stroke={isPreset ? '#d9411f' : isMajor ? '#38352f' : '#9c9689'}
                    strokeWidth={isMajor || isPreset ? 2.1 : 1.35}
                    strokeOpacity={(envelope * (isMajor || isPreset ? 0.92 : 0.75)).toFixed(2)}
                    strokeLinecap="round"
                  />
                  {isPreset && (
                    <circle
                      cx={x.toFixed(1)}
                      cy={(y1 - 8).toFixed(1)}
                      r="2.6"
                      fill="#d9411f"
                      fillOpacity={envelope.toFixed(2)}
                    />
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Channel Readout */}
        <div className="tuner-readout">
          <div className="tuner-freq-meta">
            <span className="tuner-fm-chip">FM</span>
            <span>{roundedFreq.toFixed(1)} MHz</span>
          </div>
          <div className={`tuner-station-name ${lockedStation ? 'is-locked' : ''}`}>
            {lockedStation ? lockedStation.name : 'Between stations'}
          </div>
        </div>

        {/* Preset Station Quick-Locks */}
        <div className="tuner-presets">
          {stations.map((st) => {
            const active = lockedStation?.freq === st.freq;
            return (
              <button
                key={st.freq}
                type="button"
                className={`tuner-preset-btn ${active ? 'is-active' : ''}`}
                onClick={() => jumpTo(st.freq)}
              >
                {st.freq.toFixed(1)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Editorial Footer Description matching the recording */}
      <footer className="tuner-caption">
        <h3 className="tuner-caption__title">FM Radio Tuner</h3>
        <div className="tuner-caption__sub">Drag or fling the dial</div>
        <p className="tuner-caption__desc">
          A ruler picker as an FM dial — fling the tick tape and it coasts onto a channel while the
          digits roll in the vermilion needle, and preset stations lock in with a name.
        </p>
      </footer>
    </section>
  );
};
