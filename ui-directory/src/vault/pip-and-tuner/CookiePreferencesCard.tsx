import React, { useEffect, useRef, useState } from 'react';
import { Pip3DScene } from './Pip3DScene';
import './pip-and-tuner.css';

export interface CookiePreferences {
  analytics: boolean;
  marketing: boolean;
  personalisation: boolean;
}

export interface CookiePreferencesCardProps {
  initialPreferences?: CookiePreferences;
  onChange?: (prefs: CookiePreferences) => void;
  /** Cycles through 0 -> 1 -> 2 -> 3 cookies automatically until the user clicks */
  autoAnimate?: boolean;
  className?: string;
}

const DEFAULT_PREFS: CookiePreferences = {
  analytics: false,
  marketing: false,
  personalisation: false,
};

const ROWS: Array<{ key: keyof CookiePreferences; title: string; desc: string }> = [
  { key: 'analytics', title: 'Analytics', desc: 'Shows us what is working' },
  { key: 'marketing', title: 'Marketing', desc: 'Fewer, better offers' },
  { key: 'personalisation', title: 'Personalisation', desc: 'Remembers how you like things' },
];

export const CookiePreferencesCard: React.FC<CookiePreferencesCardProps> = ({
  initialPreferences = DEFAULT_PREFS,
  onChange,
  autoAnimate = true,
  className = '',
}) => {
  const [prefs, setPrefs] = useState<CookiePreferences>(() =>
    autoAnimate
      ? { analytics: true, marketing: true, personalisation: true }
      : initialPreferences,
  );
  const [manual, setManual] = useState(false);
  const [eatTrigger, setEatTrigger] = useState(0);
  const [lookTarget, setLookTarget] = useState({ x: 0, y: 0 });
  const cardRef = useRef<HTMLElement | null>(null);

  const countOf = (p: CookiePreferences) =>
    Number(p.analytics) + Number(p.marketing) + Number(p.personalisation);

  // Demo cycle faithfully matching the recording: 0 -> 1 (eat!) -> 2 (eat!) -> 3 (eat + crown!) -> hold
  useEffect(() => {
    if (!autoAnimate || manual) return;
    const stages: CookiePreferences[] = [
      { analytics: false, marketing: false, personalisation: false },
      { analytics: true, marketing: false, personalisation: false },
      { analytics: true, marketing: true, personalisation: false },
      { analytics: true, marketing: true, personalisation: true },
      { analytics: true, marketing: true, personalisation: true },
    ];
    let step = 3; // already crowned on frame 1, then cycles 0 -> 1 -> 2 -> 3
    const id = window.setInterval(() => {
      const prevCount = countOf(stages[step]);
      step = (step + 1) % stages.length;
      const next = stages[step];
      setPrefs(next);
      if (countOf(next) > prevCount) {
        setEatTrigger((n) => n + 1);
      }
    }, 2600);
    return () => window.clearInterval(id);
  }, [autoAnimate, manual]);

  const updatePrefs = (next: CookiePreferences) => {
    setManual(true);
    if (countOf(next) > countOf(prefs)) {
      setEatTrigger((n) => n + 1);
    }
    setPrefs(next);
    onChange?.(next);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    setLookTarget({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    });
  };

  const handlePointerLeave = () => {
    setLookTarget({ x: 0, y: 0 });
  };

  const count = countOf(prefs);

  return (
    <section
      ref={cardRef}
      className={`pip-card ${className}`.trim()}
      aria-label={`Cookie preferences, ${count} of 3 cookies allowed for Pip`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* Real Interactive 3D WebGL Pip on Floating Lily Pad */}
      <div className="pip-stage">
        <Pip3DScene cookieCount={count} eatTrigger={eatTrigger} lookTarget={lookTarget} />
      </div>

      {/* Preferences Copy & Interactive Switches */}
      <div className="pip-body">
        <h2 className="pip-title">Cookie preferences</h2>
        <p className="pip-subtitle">Every cookie you allow goes to Pip.</p>

        <div className="pip-rows">
          {ROWS.map((row) => {
            const isOn = prefs[row.key];
            return (
              <div key={row.key} className="pip-row">
                <div>
                  <div className="pip-row__title">{row.title}</div>
                  <div className="pip-row__desc">{row.desc}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isOn}
                  aria-label={`Toggle ${row.title}`}
                  className={`pip-switch ${isOn ? 'is-on' : ''}`}
                  onClick={() => updatePrefs({ ...prefs, [row.key]: !isOn })}
                >
                  <span className="pip-switch__knob" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="pip-actions">
          <button
            type="button"
            className="pip-btn pip-btn--allow"
            onClick={() =>
              updatePrefs({ analytics: true, marketing: true, personalisation: true })
            }
          >
            Allow all
          </button>
          <button
            type="button"
            className="pip-btn pip-btn--reject"
            onClick={() =>
              updatePrefs({ analytics: false, marketing: false, personalisation: false })
            }
          >
            Reject all
          </button>
        </div>
      </div>
    </section>
  );
};
