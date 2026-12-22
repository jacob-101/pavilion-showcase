import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Airliner, SkyFlyMark } from './art';
import { IconChevronRight, IconTakeoff } from './icons';
import { clamp, prefersReducedMotion, skyAsset as asset, useSkyFly } from './shared';

const BAR_W = 350;
const HANDLE_W = 88;
const PAD = 6;
const MAX_X = BAR_W - HANDLE_W - PAD * 2;
const COMPLETE_AT = 0.8;

const HEADLINE = ['Your Journey', 'Starts with', 'One Click'];
const TAKEOFF_MS = 1300;

/**
 * Rear three-quarter airliner render (Figma AI, chroma-keyed to transparency).
 * Set to null to fall back to the hand-drawn SVG airliner; the motion rig is identical.
 */
const HERO_PLANE_SRC: string | null = asset('plane-hero.webp');

/** Speed-line placements (left, top, delay ms) — visible while dragging and on take-off. */
const STREAKS: Array<[number, number, number]> = [
  [34, 250, 0],
  [96, 420, 180],
  [150, 310, 360],
  [214, 520, 90],
  [262, 360, 270],
  [318, 470, 450],
  [356, 280, 140],
];

export const OnboardingScreen: React.FC<{ active: boolean }> = ({ active }) => {
  const { go, autoAnimate } = useSkyFly();
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [phase, setPhase] = useState<'ready' | 'takeoff'>('ready');
  const [touched, setTouched] = useState(false);
  const [hint, setHint] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const lookRaf = useRef(0);
  const drag = useRef<{ startX: number; base: number; scale: number; moved: boolean } | null>(null);
  const handleRef = useRef<HTMLButtonElement>(null);
  /** Latest slider position, so a fast flick's pointer-up never reads a stale render. */
  const xRef = useRef(0);
  xRef.current = x;

  const progress = x / MAX_X;

  const takeOff = useCallback(() => {
    if (phase === 'takeoff') return;
    setPhase('takeoff');
    setX(MAX_X);
    window.setTimeout(() => go('home', 'fade'), prefersReducedMotion() ? 150 : TAKEOFF_MS);
  }, [go, phase]);

  const skip = useCallback(() => {
    if (phase === 'takeoff') return;
    setPhase('takeoff');
    window.setTimeout(() => go('home', 'fade'), prefersReducedMotion() ? 100 : 380);
  }, [go, phase]);

  /* Pointer parallax writes CSS vars straight onto the root (no re-render per move). */
  const setLook = (lx: number, ly: number) => {
    cancelAnimationFrame(lookRaf.current);
    lookRaf.current = requestAnimationFrame(() => {
      const el = rootRef.current;
      if (!el) return;
      el.style.setProperty('--sf-ob-lx', lx.toFixed(3));
      el.style.setProperty('--sf-ob-ly', ly.toFixed(3));
    });
  };

  const onScreenMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase === 'takeoff' || prefersReducedMotion()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    const ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
    setLook(nx, ny);
  };

  const onScreenLeave = () => setLook(0, 0);

  useEffect(() => () => cancelAnimationFrame(lookRaf.current), []);

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (phase === 'takeoff') return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const scale = rect.width / el.offsetWidth || 1;
    drag.current = { startX: e.clientX, base: x, scale, moved: false };
    el.setPointerCapture(e.pointerId);
    setDragging(true);
    setTouched(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = (e.clientX - d.startX) / d.scale;
    if (Math.abs(dx) > 3) d.moved = true;
    const nx = clamp(d.base + dx, 0, MAX_X);
    xRef.current = nx;
    setX(nx);
  };

  const endDrag = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setDragging(false);
    if (!d.moved) {
      setHint((h) => h + 1);
      return;
    }
    if (xRef.current / MAX_X >= COMPLETE_AT) takeOff();
    else setX(0);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setTouched(true);
      setX((v) => {
        const nx = clamp(v + MAX_X / 5, 0, MAX_X);
        if (nx / MAX_X >= COMPLETE_AT) window.setTimeout(takeOff, 120);
        return nx;
      });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setX((v) => clamp(v - MAX_X / 5, 0, MAX_X));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      takeOff();
    }
  };

  useEffect(() => {
    if (!hint) return;
    setX(MAX_X * 0.28);
    const t = window.setTimeout(() => setX(0), 320);
    return () => window.clearTimeout(t);
  }, [hint]);

  const idleNudge = autoAnimate && active && !touched && phase === 'ready' && !prefersReducedMotion();
  const still = !(autoAnimate && active) && phase === 'ready';
  const planeArt = HERO_PLANE_SRC ? (
    <img className="sf-ob__plane" src={HERO_PLANE_SRC} alt="" draggable={false} />
  ) : (
    <Airliner className="sf-ob__plane" />
  );

  return (
    <div
      ref={rootRef}
      className={`sf-screen sf-ob${phase === 'takeoff' ? ' is-takeoff' : ''}${dragging ? ' is-dragging' : ''}${
        still ? ' is-still' : ''
      }`}
      style={{ '--sf-ob-p': progress } as React.CSSProperties}
      onPointerMove={onScreenMove}
      onPointerLeave={onScreenLeave}
    >
      {/* Layered hero: far sky → sun → plane rig → near clouds → streaks → shade.
          Every layer has its own pointer-parallax depth; drag and take-off move
          them at different rates so the scene reads as a dolly through the air. */}
      <div className="sf-ob__sky" aria-hidden="true">
        <div className="sf-ob__far">
          <img className="sf-ob__far-img" src={asset('sky.jpg')} alt="" draggable={false} />
        </div>
        <div className="sf-ob__sun" />
      </div>

      <div className="sf-ob__rig" aria-hidden="true">
        <div className="sf-ob__plane-drag">
          <div className="sf-ob__plane-intro">
            <div className="sf-ob__plane-bob">
              <div className="sf-ob__plane-roll">
                {/* Ghost copies run the same take-off path a few ms late: a
                    directional motion-blur trail that follows the real curve. */}
                {phase === 'takeoff' &&
                  [3, 2, 1].map((g) => (
                    <div
                      key={g}
                      className="sf-ob__plane-fly is-ghost"
                      style={{ '--g': g } as React.CSSProperties}
                    >
                      {planeArt}
                    </div>
                  ))}
                <div className="sf-ob__plane-fly">{planeArt}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="sf-ob__near" aria-hidden="true">
        <div className="sf-ob__near-drift">
          <img className="sf-ob__near-img" src={asset('clouds-near.webp')} alt="" draggable={false} />
        </div>
      </div>

      <div className="sf-ob__streaks" aria-hidden="true">
        {STREAKS.map(([left, top, delay], i) => (
          <i key={i} style={{ left, top, animationDelay: `${-delay}ms` }} />
        ))}
      </div>
      <div className="sf-ob__shade" aria-hidden="true" />

      <header className="sf-ob__top">
        <div className="sf-ob__brand">
          <SkyFlyMark size={40} />
          <span>SkyFly</span>
        </div>
        <button type="button" className="sf-ob__skip" onClick={skip}>
          Skip
        </button>
      </header>

      <h1 className="sf-ob__title">
        {HEADLINE.map((line, i) => (
          <span className="sf-ob__line" key={line}>
            <span style={{ animationDelay: `${160 + i * 110}ms` }}>{line}</span>
          </span>
        ))}
      </h1>
      <p className="sf-ob__sub">
        Compare and track your flights on the go.
        <br />
        Loved by crew and passengers alike.
      </p>

      <div className="sf-ob__cta">
        <div className="sf-slide" style={{ width: BAR_W }}>
          <div
            className={`sf-slide__fill${dragging ? ' is-dragging' : ''}${idleNudge ? ' is-nudging' : ''}`}
            style={{ width: HANDLE_W + x }}
          />
          <span className="sf-slide__label">{phase === 'takeoff' ? 'Boarding…' : 'Get Started'}</span>
          <span className="sf-slide__chev" aria-hidden="true">
            <IconChevronRight size={15} strokeWidth={2.2} />
            <IconChevronRight size={15} strokeWidth={2.2} />
            <IconChevronRight size={15} strokeWidth={2.2} />
          </span>
          <button
            ref={handleRef}
            type="button"
            className={`sf-slide__handle${dragging ? ' is-dragging' : ''}${idleNudge ? ' is-nudging' : ''}`}
            style={{ transform: `translateX(${x}px)` }}
            role="slider"
            aria-label="Slide to get started"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={onKeyDown}
          >
            <IconTakeoff size={24} strokeWidth={1.85} />
          </button>
        </div>
        <p className="sf-ob__login">
          Already have an account?{' '}
          <button type="button" onClick={skip}>
            Login
          </button>
        </p>
      </div>
    </div>
  );
};
