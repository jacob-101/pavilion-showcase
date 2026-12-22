import React, { useEffect, useState } from 'react';
import { BrandIcon, BrandId, DataMark } from './BrandIcons';
import { ScaledStage } from './ScaledStage';
import './agent-ops.css';

export interface IntegrationItem {
  brand: BrandId;
  name: string;
}

export interface IntegrationCarouselProps {
  sourceTitle?: string;
  sourceSubtitle?: string;
  itemTitle?: string;
  items?: IntegrationItem[];
  /** Time each integration stays connected before the wheel turns */
  intervalMs?: number;
  autoAnimate?: boolean;
  className?: string;
}

export const DEFAULT_INTEGRATIONS: IntegrationItem[] = [
  { brand: 'clickup', name: 'ClickUp' },
  { brand: 'slack', name: 'Slack' },
  { brand: 'snowflake', name: 'Snowflake' },
  { brand: 'okta', name: 'Okta' },
  { brand: 'zendesk', name: 'Zendesk' },
];

// Design canvas and wheel geometry (px). The wheel's centre sits off-canvas to the right.
const W = 890;
const H = 486;
const CX = 1000;
const CY = 256;
const R = 460;
const STEP_DEG = 18;
const SRC_EDGE = 380; // right edge of the source pill
const ICON_C = 38; // pill padding + icon radius: where the icon centre sits inside a pill

export const IntegrationCarousel: React.FC<IntegrationCarouselProps> = ({
  sourceTitle = 'Data Analysis',
  sourceSubtitle = 'Centralized Data Processing',
  itemTitle = 'API Integration',
  items = DEFAULT_INTEGRATIONS,
  intervalMs = 2300,
  autoAnimate = true,
  className = '',
}) => {
  // Doubling a short list lets wrap-around jumps happen while items are hidden
  const ring = items.length < 8 ? [...items, ...items] : items;
  const N = ring.length;
  const [tick, setTick] = useState(0);
  const [pulse, setPulse] = useState(0);
  const [arrived, setArrived] = useState(false);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (!autoAnimate || manual) return;
    const id = window.setInterval(() => setTick((t) => t + 1), intervalMs);
    return () => window.clearInterval(id);
  }, [autoAnimate, manual, intervalMs]);

  // After each turn settles, fire a light streak from the source to the active integration
  useEffect(() => {
    setArrived(false);
    const launch = window.setTimeout(() => setPulse((p) => p + 1), 560);
    const land = window.setTimeout(() => setArrived(true), 560 + 640);
    return () => {
      window.clearTimeout(launch);
      window.clearTimeout(land);
    };
  }, [tick]);

  const go = (delta: number) => {
    if (!delta) return;
    setManual(true);
    setTick((t) => t + delta);
  };

  const activeIdx = ((tick % N) + N) % N;
  const active = ring[activeIdx];
  const activeX = CX - R; // icon centre of the active pill

  return (
    <ScaledStage
      width={W}
      height={H}
      className={`ao-carousel ${className}`.trim()}
      innerClassName="ao-carousel__canvas"
      ariaLabel={`${sourceTitle} connected to ${active.name}`}
      onWheel={(e) => {
        if (Math.abs(e.deltaY) > 14) go(e.deltaY > 0 ? -1 : 1);
      }}
    >
      <svg className="ao-carousel__arc" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <defs>
          <linearGradient id="ao-arc-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.15" />
            <stop offset="0.35" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="0.65" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.12" />
          </linearGradient>
        </defs>
        <circle cx={CX + 2} cy={CY} r={R + 12} fill="none" stroke="url(#ao-arc-fade)" strokeWidth="1.6" strokeDasharray="5 9" />
      </svg>

      {/* Wire from source pill to the active integration */}
      <div className="ao-carousel__wire" style={{ left: SRC_EDGE, width: activeX - ICON_C - SRC_EDGE, top: CY }} aria-hidden="true">
        {pulse > 0 && <span key={pulse} className="ao-carousel__streak" />}
      </div>

      <div className={`ao-src ${pulse > 0 && !arrived ? 'is-sending' : ''}`} style={{ right: W - SRC_EDGE, top: CY }}>
        <div className="ao-src__text">
          <span className="ao-src__title">{sourceTitle}</span>
          <span className="ao-src__sub">{sourceSubtitle}</span>
        </div>
        <span className="ao-src__icon">
          <DataMark size={26} />
        </span>
      </div>

      {ring.map((item, i) => {
        let off = (tick - i) % N;
        if (off < -N / 2) off += N;
        if (off >= N / 2) off -= N;
        const a = (off * STEP_DEG * Math.PI) / 180;
        const x = CX - R * Math.cos(a);
        const y = CY + R * Math.sin(a);
        const abs = Math.abs(off);
        const isActive = off === 0;
        const opacity = abs === 0 ? 1 : abs === 1 ? 0.95 : abs === 2 ? 0.55 : 0;
        return (
          <button
            type="button"
            key={`${item.brand}-${i}`}
            className={`ao-int ${isActive ? 'is-active' : ''} ${isActive && arrived ? 'is-arrived' : ''} ${abs >= 2 ? 'is-far' : ''}`}
            style={{
              transform: `translate(${x - ICON_C}px, ${y - ICON_C}px)`,
              opacity,
              pointerEvents: abs <= 2 ? 'auto' : 'none',
              zIndex: 10 - abs,
            }}
            tabIndex={abs <= 1 ? 0 : -1}
            aria-hidden={abs > 2}
            aria-current={isActive}
            aria-label={`${itemTitle}: ${item.name}`}
            onClick={() => go(-off)}
          >
            <span className="ao-int__icon">
              <span className="ao-int__glyph ao-int__glyph--color">
                <BrandIcon brand={item.brand} size={24} />
              </span>
              <span className="ao-int__glyph ao-int__glyph--mono">
                <BrandIcon brand={item.brand} size={24} mono />
              </span>
            </span>
            <span className="ao-int__text">
              <span className="ao-int__title">{itemTitle}</span>
              <span className="ao-int__sub">{item.name}</span>
            </span>
          </button>
        );
      })}
    </ScaledStage>
  );
};
