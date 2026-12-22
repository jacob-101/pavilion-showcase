import React, { useEffect, useState } from 'react';
import './agent-states.css';

export type AgentStateType =
  | 'listening'
  | 'searching'
  | 'thinking'
  | 'writing'
  | 'coding'
  | 'uploading'
  | 'syncing'
  | 'done';

export interface AgentStatePillProps {
  state: AgentStateType;
  label?: string;
  autoAnimate?: boolean;
  onClick?: () => void;
  className?: string;
}

interface StateConfig {
  label: string;
  rgb: [number, number, number];
  glowSoft: string;
  wellTint: string;
}

export const AGENT_STATE_CONFIG: Record<AgentStateType, StateConfig> = {
  listening: {
    label: 'Listening',
    rgb: [255, 92, 76],
    glowSoft: 'rgba(255, 92, 76, 0.24)',
    wellTint: 'rgba(255, 92, 76, 0.18)',
  },
  searching: {
    label: 'Searching',
    rgb: [64, 158, 255],
    glowSoft: 'rgba(64, 158, 255, 0.24)',
    wellTint: 'rgba(64, 158, 255, 0.18)',
  },
  thinking: {
    label: 'Thinking',
    rgb: [255, 168, 48],
    glowSoft: 'rgba(255, 168, 48, 0.24)',
    wellTint: 'rgba(255, 168, 48, 0.18)',
  },
  writing: {
    label: 'Writing',
    rgb: [176, 128, 255],
    glowSoft: 'rgba(176, 128, 255, 0.24)',
    wellTint: 'rgba(176, 128, 255, 0.18)',
  },
  coding: {
    label: 'Coding',
    rgb: [72, 178, 255],
    glowSoft: 'rgba(72, 178, 255, 0.22)',
    wellTint: 'rgba(72, 178, 255, 0.16)',
  },
  uploading: {
    label: 'Uploading',
    rgb: [255, 158, 52],
    glowSoft: 'rgba(255, 158, 52, 0.24)',
    wellTint: 'rgba(255, 158, 52, 0.18)',
  },
  syncing: {
    label: 'Syncing',
    rgb: [178, 108, 255],
    glowSoft: 'rgba(178, 108, 255, 0.24)',
    wellTint: 'rgba(178, 108, 255, 0.18)',
  },
  done: {
    label: 'Done',
    rgb: [255, 78, 126],
    glowSoft: 'rgba(255, 78, 126, 0.24)',
    wellTint: 'rgba(255, 78, 126, 0.18)',
  },
};

const GRID_N = 9;

// Compute intensity [0..1] for each LED cell (col 0..8, row 0..8) at time t (seconds)
function computeDotIntensity(state: AgentStateType, c: number, r: number, t: number): number {
  const cx = 4;
  const cy = 4;
  const dx = c - cx;
  const dy = r - cy;
  const dist = Math.hypot(dx, dy);

  switch (state) {
    case 'listening': {
      // 5 vertical equalizer columns at c = 0, 2, 4, 6, 8
      if (c % 2 !== 0) return 0.05;
      const barIdx = c / 2;
      const wave =
        0.5 +
        0.5 * Math.sin(t * 4.4 + barIdx * 1.15) * 0.65 +
        0.35 * Math.cos(t * 2.9 - barIdx * 0.8);
      const halfHeight = 1.1 + wave * 3.1;
      const dyAbs = Math.abs(r - 4);
      if (dyAbs <= halfHeight) {
        return Math.min(1, 0.48 + (1 - dyAbs / (halfHeight + 0.4)) * 0.65);
      }
      return 0.06;
    }

    case 'searching': {
      // Rotating radar sweep inside circular ring (r ~ 3.6)
      if (dist > 4.25) return 0.03;
      const angle = (Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2);
      const sweep = (t * 2.4) % (Math.PI * 2);
      const diff = (sweep - angle + Math.PI * 2) % (Math.PI * 2);
      const onRing = Math.abs(dist - 3.6) < 0.72;
      let val = onRing ? 0.34 : 0.05;
      if (diff < 1.35) {
        const beam = Math.pow(1 - diff / 1.35, 1.5);
        val = Math.max(val, dist <= 3.9 ? beam * (dist < 1.5 ? 0.9 : 1.0) : 0.05);
      }
      if (dist < 0.8) val = Math.max(val, 0.78);
      return Math.min(1, val);
    }

    case 'thinking': {
      // Concentric breathing/expanding amber pulse
      const radius = 0.9 + ((Math.sin(t * 2.6) + 1) / 2) * 3.15;
      const shell = Math.exp(-Math.pow((dist - radius) / 1.05, 2));
      const core = Math.exp(-Math.pow(dist / 1.6, 2)) * (0.45 + 0.55 * Math.cos(t * 2.6));
      return Math.min(1, Math.max(0.06, shell * 0.96 + core * 0.6));
    }

    case 'writing': {
      // 3 streaming text lines at rows 1, 3, 5 + short line at 7
      if (r !== 1 && r !== 3 && r !== 5 && r !== 7) return 0.04;
      const lineIdx = (r - 1) / 2;
      const cycle = (t * 6.5) % 28;
      const startPos = lineIdx * 7;
      const lineLen = lineIdx === 3 ? 5 : 9;
      const progress = cycle - startPos;
      if (progress < 0) return 0.06;
      if (c < Math.min(lineLen, Math.floor(progress))) return 0.88;
      if (c === Math.floor(progress) && c < lineLen) return 1.0;
      return 0.06;
    }

    case 'coding': {
      // Crisp < / > code brackets pulsing horizontally
      const shift = Math.sin(t * 3.2) * 0.45;
      const leftBracket = Math.abs(Math.abs(r - 4) - (c - (1 + shift))) < 0.65 && c <= 3.4;
      const rightBracket = Math.abs(Math.abs(r - 4) - (7 - shift - c)) < 0.65 && c >= 4.6;
      const centerDot = c === 4 && (r === 3 || r === 5) && Math.sin(t * 5.2 + r) > -0.2;
      if (leftBracket || rightBracket) return 0.92;
      if (centerDot) return 0.72;
      return 0.05;
    }

    case 'uploading': {
      // Base shelf (row 8) + rising vertical energy shaft (col 4) + top ceiling bar (row 0)
      if (r === 8) return 0.82;
      if (r === 0 && c >= 1 && c <= 7 && c % 2 === 1) return 0.68;
      const head = 7.5 - ((t * 5.6) % 7.5);
      // Arrow head moving up along col 4
      if (c === 4) {
        const dHead = r - head;
        if (dHead >= -0.4 && dHead <= 2.6) {
          return Math.min(1, 1 - Math.abs(dHead) / 3.1);
        }
        return 0.2;
      }
      if ((c === 3 || c === 5) && Math.abs(r - (head + 1)) < 0.75) return 0.88;
      if ((c === 2 || c === 6) && Math.abs(r - (head + 2)) < 0.75 && head < 5.5) return 0.62;
      return 0.04;
    }

    case 'syncing': {
      // Two opposing bright orbital arcs spinning around ring r=3.3 + center pivot
      if (dist < 0.6) return 0.88;
      if (Math.abs(dist - 3.3) > 0.82) return 0.04;
      const angle = (Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2);
      const rot = (t * 3.0) % (Math.PI * 2);
      const d1 = (rot - angle + Math.PI * 2) % (Math.PI * 2);
      const d2 = (rot + Math.PI - angle + Math.PI * 2) % (Math.PI * 2);
      const tail = Math.min(d1, d2);
      if (tail < 1.8) {
        return Math.min(1, 0.25 + Math.pow(1 - tail / 1.8, 1.35) * 0.85);
      }
      return 0.14;
    }

    case 'done': {
      // Pulsing outer ring + drawing checkmark path
      const checkPts: Array<[number, number]> = [
        [2, 5],
        [3, 6],
        [4, 5],
        [5, 4],
        [6, 3],
        [7, 2],
      ];
      const phase = (t * 0.9) % 2.4;
      const ringPulse = Math.max(0, Math.sin(phase * Math.PI * 0.85));
      for (let i = 0; i < checkPts.length; i++) {
        if (checkPts[i][0] === c && checkPts[i][1] === r) {
          const reveal = phase * 5.2 - i * 0.55;
          if (reveal > 0) return Math.min(1, 0.75 + Math.min(0.25, reveal * 0.25));
        }
      }
      if (Math.abs(dist - 3.65) < 0.72) {
        return Math.min(0.9, 0.1 + ringPulse * 0.72);
      }
      return 0.05;
    }
  }
}

export const AgentStatePill: React.FC<AgentStatePillProps> = ({
  state,
  label,
  autoAnimate = true,
  onClick,
  className = '',
}) => {
  const [elapsed, setElapsed] = useState(0);
  const cfg = AGENT_STATE_CONFIG[state];

  useEffect(() => {
    if (!autoAnimate) return;
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setElapsed((now - start) / 1000);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoAnimate]);

  const t = autoAnimate ? elapsed + 1.2 : 1.2;
  const [R, G, B] = cfg.rgb;

  return (
    <div
      className={`agent-pill-frame ${className}`.trim()}
      style={
        {
          '--pill-glow-soft': cfg.glowSoft,
          '--pill-well-tint': cfg.wellTint,
        } as React.CSSProperties
      }
    >
      <button
        type="button"
        className="agent-pill"
        onClick={onClick}
        aria-label={`Agent state: ${label ?? cfg.label}`}
      >
        <div className="agent-pill__well" aria-hidden="true">
          <svg viewBox="0 0 90 90" className="agent-pill__matrix">
            <defs>
              <filter id={`led-glow-${state}`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="2.1" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {Array.from({ length: GRID_N * GRID_N }, (_, idx) => {
              const r = Math.floor(idx / GRID_N);
              const c = idx % GRID_N;
              const v = computeDotIntensity(state, c, r, t);
              // Blend bright dots slightly toward pure white for authentic LED hot-core look
              const hot = Math.max(0, (v - 0.65) / 0.35);
              const fr = Math.round(R + (255 - R) * hot * 0.72);
              const fg = Math.round(G + (255 - G) * hot * 0.72);
              const fb = Math.round(B + (255 - B) * hot * 0.72);
              const cx = 5 + c * 10;
              const cy = 5 + r * 10;
              const rad = v > 0.2 ? 3.25 : 2.75;
              return (
                <circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r={rad}
                  fill={`rgb(${fr}, ${fg}, ${fb})`}
                  fillOpacity={Number(Math.max(0.08, v).toFixed(2))}
                  filter={v > 0.62 ? `url(#led-glow-${state})` : undefined}
                />
              );
            })}
          </svg>
        </div>

        <span className="agent-pill__label">{label ?? cfg.label}</span>
      </button>
    </div>
  );
};
