import React, { useEffect, useRef, useState } from 'react';
import { BrandIcon, BrandId, HubMark } from './BrandIcons';
import { ScaledStage } from './ScaledStage';
import './agent-ops.css';

export interface SyncHubCardProps {
  sources?: BrandId[];
  destinations?: BrandId[];
  autoAnimate?: boolean;
  className?: string;
}

const W = 748;
const H = 412;
const HUB = { x: 368, y: 223, size: 80 };
const TILE = 60;
const LEFT_X = 88;
const RIGHT_X = 650;
const ROWS = [137, 223, 309];

const leftPath = (y: number) =>
  `M${LEFT_X + TILE / 2} ${y} C ${LEFT_X + 150} ${y}, ${HUB.x - 150} ${HUB.y}, ${HUB.x - HUB.size / 2} ${HUB.y}`;
const rightPath = (y: number) =>
  `M${HUB.x + HUB.size / 2} ${HUB.y} C ${HUB.x + 150} ${HUB.y}, ${RIGHT_X - 150} ${y}, ${RIGHT_X - TILE / 2} ${y}`;

const TRAVEL_MS = 900;
const TAIL = 0.24;
// Stacked dashes, all aligned to the comet's leading edge, fake a tapering tail
const LAYERS: Array<{ len: number; cls: string }> = [
  { len: TAIL, cls: 'ao-hub__comet-tail' },
  { len: 0.12, cls: 'ao-hub__comet-mid' },
  { len: 0.035, cls: 'ao-hub__comet-head' },
];

/** A glowing comet that runs along one connector each time `fire` changes. */
const Comet: React.FC<{ d: string; fire: number; delay: number }> = ({ d, fire, delay }) => {
  const refs = useRef<Array<SVGPathElement | null>>([]);

  useEffect(() => {
    if (!fire) return;
    const opts: KeyframeAnimationOptions = {
      duration: TRAVEL_MS,
      delay,
      easing: 'cubic-bezier(0.45, 0, 0.25, 1)',
      fill: 'both',
    };
    // On a unit-length path a dash of length L covers [-offset, L - offset].
    // Every layer ends at the same leading point, so offsets shift by (TAIL - L).
    const anims = LAYERS.map(({ len }, i) =>
      refs.current[i]?.animate(
        [{ strokeDashoffset: len }, { strokeDashoffset: -1 - (TAIL - len) }],
        opts,
      ),
    );
    return () => anims.forEach((a) => a?.cancel());
  }, [fire, delay]);

  return (
    <g className="ao-hub__comet">
      {LAYERS.map(({ len, cls }, i) => (
        <path
          key={cls}
          ref={(el) => {
            refs.current[i] = el;
          }}
          d={d}
          pathLength={1}
          className={cls}
          strokeDasharray={`${len} 3`}
          strokeDashoffset={len}
        />
      ))}
    </g>
  );
};

type Phase = 'inbound' | 'outbound' | 'idle';

export const SyncHubCard: React.FC<SyncHubCardProps> = ({
  sources = ['slack', 'notion', 'gmail'],
  destinations = ['hubspot', 'linear', 'drive'],
  autoAnimate = true,
  className = '',
}) => {
  const [inFire, setInFire] = useState(0);
  const [outFire, setOutFire] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [hubLit, setHubLit] = useState(false);
  const [litDest, setLitDest] = useState<number[]>([]);
  const timers = useRef<number[]>([]);

  const after = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const runCycle = () => {
    // 1. sources → hub
    setPhase('inbound');
    setInFire((f) => f + 1);
    after(TRAVEL_MS + 240, () => setHubLit(true));
    // 2. hub → destinations
    after(TRAVEL_MS + 420, () => {
      setPhase('outbound');
      setOutFire((f) => f + 1);
    });
    after(TRAVEL_MS + 760, () => setHubLit(false));
    destinations.forEach((_, i) => {
      after(TRAVEL_MS * 2 + 420 + i * 150, () => setLitDest((l) => [...l, i]));
      after(TRAVEL_MS * 2 + 1100 + i * 150, () => setLitDest((l) => l.filter((x) => x !== i)));
    });
    // 3. everything synced
    after(TRAVEL_MS * 2 + 780, () => setPhase('idle'));
  };

  useEffect(() => {
    if (!autoAnimate) return;
    const kick = window.setTimeout(runCycle, 400);
    const id = window.setInterval(runCycle, TRAVEL_MS * 2 + 2600);
    return () => {
      window.clearTimeout(kick);
      window.clearInterval(id);
      timers.current.forEach(window.clearTimeout);
      timers.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoAnimate]);

  const syncing = phase !== 'idle';
  const total = sources.length + destinations.length;

  return (
    <ScaledStage width={W} height={H} className={`ao-hub ${className}`.trim()} ariaLabel={syncing ? 'Syncing integrations' : `${total} integrations connected`}>
      <svg className="ao-hub__wires" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {ROWS.map((y, i) => (
          <React.Fragment key={i}>
            <path d={leftPath(y)} className="ao-hub__wire" />
            <path d={rightPath(y)} className="ao-hub__wire" />
          </React.Fragment>
        ))}
        {ROWS.map((y, i) => (
          <Comet key={`in-${i}`} d={leftPath(y)} fire={inFire} delay={[60, 0, 140][i]} />
        ))}
        {ROWS.map((y, i) => (
          <Comet key={`out-${i}`} d={rightPath(y)} fire={outFire} delay={[0, 110, 50][i]} />
        ))}
      </svg>

      {sources.map((b, i) => (
        <button
          type="button"
          key={b}
          className="ao-hub__tile"
          style={{ left: LEFT_X - TILE / 2, top: ROWS[i] - TILE / 2 }}
          aria-label={b}
          onClick={runCycle}
        >
          <BrandIcon brand={b} size={26} />
        </button>
      ))}
      {destinations.map((b, i) => (
        <button
          type="button"
          key={b}
          className={`ao-hub__tile ${litDest.includes(i) ? 'is-lit' : ''}`}
          style={{ left: RIGHT_X - TILE / 2, top: ROWS[i] - TILE / 2 }}
          aria-label={b}
          onClick={runCycle}
        >
          <BrandIcon brand={b} size={26} />
        </button>
      ))}

      <button
        type="button"
        className={`ao-hub__core ${hubLit ? 'is-lit' : ''}`}
        style={{ left: HUB.x - HUB.size / 2, top: HUB.y - HUB.size / 2 }}
        aria-label="Sync now"
        onClick={runCycle}
      >
        <HubMark size={30} />
      </button>

      <div className="ao-hub__status" style={{ left: HUB.x, top: HUB.y + 66 }} role="status">
        <i className={syncing ? 'is-syncing' : ''} />
        <span key={syncing ? 's' : 'c'} className="ao-hub__status-text">
          {syncing ? 'Syncing...' : `${total} connected`}
        </span>
      </div>
    </ScaledStage>
  );
};
