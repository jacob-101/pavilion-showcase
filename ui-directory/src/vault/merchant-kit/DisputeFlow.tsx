import React, { useState } from 'react';
import { Avatar, Icon, Mascot } from './Marks';
import { ScaledStage } from './ScaledStage';
import { useTimeline } from './hooks';

type Phase = 'idle' | 'select' | 'file' | 'verify' | 'verified' | 'absorb' | 'block' | 'blocked' | 'reset';

const STEPS: ReadonlyArray<readonly [number, Phase]> = [
  [0, 'idle'],
  [500, 'select'],
  [1100, 'file'],
  [1800, 'verify'],
  [3000, 'verified'],
  [3700, 'absorb'],
  [4300, 'block'],
  [4800, 'blocked'],
  [7800, 'reset'],
];
const TOTAL = 8500;
const ORDER = STEPS.map(([, p]) => p);

export interface DisputeFlowProps {
  title?: [string, string];
  subtitle?: string;
  playing?: boolean;
  className?: string;
}

/**
 * Chargeback interception story: customer files a dispute → bank verifies →
 * the shield absorbs it → "Dispute Blocked" before it reaches the processor.
 */
export const DisputeFlow: React.FC<DisputeFlowProps> = ({
  title = ['One dispute can', 'cost you thousands.'],
  subtitle = "Spoiler alert: It's not just the refund, it's your time, your reputation, and your account risk.",
  playing = true,
  className = '',
}) => {
  const [replay, setReplay] = useState(0);
  const { phase } = useTimeline(STEPS, TOTAL, { playing, restartKey: replay });
  const p = ORDER.indexOf(phase);
  const at = (name: Phase) => ORDER.indexOf(name);

  const customerOn = p >= at('select') && p <= at('verified');
  const pill = p < at('file') || p === at('reset') ? 'hidden' : p < at('absorb') ? 'out' : 'absorbed';
  const bank = p < at('verify') || p === at('reset') ? 'hidden' : p < at('absorb') ? 'out' : 'absorbed';
  const fill = p === at('reset') ? 0 : p >= at('absorb') ? 1 : p >= at('file') ? 0.26 : 0;
  const blocked = p >= at('blocked') && p < at('reset');
  const burst = p === at('block') || p === at('blocked');

  return (
    <section className={`mk-dispute ${className}`}>
      <div className="mk-dispute__bg" aria-hidden />
      <div className="mk-dispute__stat">
        <span className="mk-dispute__stat-ico">
          <Icon name="shield" size={16} stroke={2.2} />
          <b>$</b>
        </span>
        <span>
          <b>Up to 97%</b>
          Chargeback Reduction
        </span>
      </div>
      <h2 className="mk-dispute__title">
        <span>{title[0]}</span>
        <span>{title[1]}</span>
      </h2>
      <p className="mk-dispute__sub">{subtitle}</p>
      <div className="mk-dispute__ctas">
        <button type="button" className="mk-btn mk-btn--red">
          <Icon name="video" size={17} stroke={2} /> Book a Call
        </button>
        <button type="button" className="mk-btn mk-btn--ghost">
          <Icon name="send" size={16} stroke={2} /> Message
        </button>
      </div>

      <ScaledStage width={958} height={420} maxScale={1} overflow="visible" className="mk-dispute__stage">
        <div className={`mk-flow${burst ? ' is-burst' : ''}`} data-phase={phase}>
          <div className="mk-flow__dots" />
          <div className="mk-flow__glow" />

          {/* wires */}
          <div className="mk-flow__wire mk-flow__wire--l">
            <span style={{ transform: `scaleX(${fill})`, opacity: fill ? 1 : 0 }} />
          </div>
          <div className="mk-flow__wire mk-flow__wire--r" />

          {/* rings + core */}
          <div className="mk-flow__halo" />
          <div className="mk-flow__ring mk-flow__ring--outer" />
          <div className="mk-flow__ring mk-flow__ring--inner" />
          <div className="mk-flow__ripple" key={`r1-${burst}`} />
          <div className="mk-flow__ripple mk-flow__ripple--late" key={`r2-${burst}`} />
          <div className="mk-flow__core">
            <Mascot size={52} color="rgba(255,255,255,0.95)" eye="#f0523f" className="mk-flow__mascot" />
          </div>

          {/* nodes */}
          <button
            type="button"
            className={`mk-flow__node mk-flow__node--customer${customerOn ? ' is-on' : ''}`}
            onClick={() => setReplay((r) => r + 1)}
            aria-label="Replay the dispute flow"
          >
            <Avatar size={62} />
            <span>Customer</span>
          </button>
          <div className={`mk-flow__node mk-flow__node--processor${blocked ? ' is-safe' : ''}`}>
            <span className="mk-flow__gear">
              <Icon name="gearDollar" size={50} stroke={1.9} />
            </span>
            <span>Processor</span>
            <span className="mk-flow__safe">
              <Icon name="check" size={11} stroke={3} />
            </span>
          </div>

          {/* moving parts */}
          <div className={`mk-flow__bank is-${bank}`}>
            <Icon name="bank" size={58} stroke={1.6} />
          </div>
          <div className={`mk-flow__pill mk-flow__pill--file is-${pill}`}>Files dispute</div>
          <div className={`mk-flow__status is-${bank}`}>
            <span className={`mk-flow__spin${phase === 'verify' ? ' is-on' : ''}`} />
            <span className={`mk-flow__ok${p >= at('verified') && p < at('reset') ? ' is-on' : ''}`}>
              <Icon name="check" size={10} stroke={3.2} />
            </span>
          </div>
          <div className={`mk-flow__pill mk-flow__pill--blocked${blocked ? ' is-out' : ''}`}>
            <Icon name="shield" size={12} stroke={2.6} /> Dispute Blocked
          </div>

          {/* floating badges */}
          <div className="mk-flow__float mk-flow__float--bell">
            <Icon name="siren" size={30} stroke={2} />
          </div>
          <div className="mk-flow__float mk-flow__float--shield">
            <Icon name="shield" size={28} stroke={2.4} />
          </div>
        </div>
      </ScaledStage>
    </section>
  );
};
