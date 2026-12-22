import React, { useEffect, useState } from 'react';
import './agent-ops.css';

export interface TaskStep {
  /** Step is active until progress reaches this percentage */
  until: number;
  label: string;
}

export interface TaskProgressPillProps {
  title?: string;
  role?: string;
  steps?: TaskStep[];
  doneLabel?: string;
  /** Fixed progress (0–100) when not auto-animating */
  progress?: number;
  /** Loops 0 → 100% → hold → reset */
  autoAnimate?: boolean;
  className?: string;
}

export const DEFAULT_TASK_STEPS: TaskStep[] = [
  { until: 30, label: 'Read 24 sources' },
  { until: 66, label: 'Pull the numbers' },
  { until: 100, label: 'Draft the report' },
];

// 3×3 grid → "done" glyph (an upturned T, like a finished stack)
const DONE_MASK = [0, 1, 0, 0, 1, 0, 1, 1, 1];

const RUN_MS = 6800;
const HOLD_MS = 2600;
const RESET_MS = 700;

export const TaskProgressPill: React.FC<TaskProgressPillProps> = ({
  title = 'Q3 revenue report',
  role = 'Analyst',
  steps = DEFAULT_TASK_STEPS,
  doneLabel = 'Report ready',
  progress: fixedProgress = 41,
  autoAnimate = true,
  className = '',
}) => {
  const [progress, setProgress] = useState(autoAnimate ? 0 : fixedProgress);

  useEffect(() => {
    if (!autoAnimate) {
      setProgress(fixedProgress);
      return;
    }
    let raf = 0;
    let start = performance.now();
    // Uneven pacing: quick bursts and small stalls, like real agent work
    const curve = (t: number) => {
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const wobble = Math.sin(t * Math.PI * 5) * 0.025 * (1 - t);
      return Math.min(1, Math.max(0, eased * 0.55 + t * 0.45 + wobble));
    };
    const loop = (now: number) => {
      const el = now - start;
      if (el < RUN_MS) {
        setProgress(curve(el / RUN_MS) * 100);
      } else if (el < RUN_MS + HOLD_MS) {
        setProgress(100);
      } else if (el < RUN_MS + HOLD_MS + RESET_MS) {
        setProgress(0);
      } else {
        start = now;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [autoAnimate, fixedProgress]);

  const pct = Math.round(progress);
  const done = pct >= 100;
  const step = done ? doneLabel : (steps.find((s) => pct < s.until) ?? steps[steps.length - 1]).label;

  return (
    <div className={`ao-task ${className}`.trim()} role="group" aria-label={`${title}, ${role}: ${step}, ${pct}%`}>
      <div className="ao-task__glow" aria-hidden="true" />
      <div className="ao-task__pill">
        <div className={`ao-task__icon ${done ? 'is-done' : ''}`} aria-hidden="true">
          <div className="ao-task__grid">
            {DONE_MASK.map((on, i) => {
              const r = Math.floor(i / 3);
              const c = i % 3;
              return (
                <span
                  key={i}
                  className={`ao-task__dot ${done ? (on ? 'is-on' : 'is-off') : ''}`}
                  style={
                    {
                      '--wave': `${(r + c) * 140}ms`,
                      '--settle': `${(on ? (2 - r) * 90 : 0)}ms`,
                    } as React.CSSProperties
                  }
                />
              );
            })}
          </div>
        </div>

        <div className="ao-task__body">
          <div className="ao-task__top">
            <span className="ao-task__title">{title}</span>
            <span className="ao-task__pct">{pct}%</span>
          </div>
          <div className="ao-task__sub">
            <span className="ao-task__role">{role} ·</span>
            <span key={step} className={`ao-task__step ${done ? '' : 'is-working'}`}>
              {step}
            </span>
          </div>
          <div className="ao-task__track">
            <div className={`ao-task__fill ${pct === 0 ? 'is-reset' : ''}`} style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
};
