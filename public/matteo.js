/* ==========================================================================
   Matteo Motion Lab — @matteodotsui Interactive Physics & Canvas Engine
   7 Verified Animations:
     01. Solar Eclipse Liquid Glass Dark Mode Toggle
     02. Hover-to-Peek Zip Archive
     03. Tactile Rotary Thermostat Dial
     04. Pull to Correct (Elastic Spellcheck + iMessage Wavefront)
     05. 3D Grocery Tote Checklist
     06. Liquid Merge & Split Message Bubbles
     07. Elastic "Drop File to Upload" Pill
   ========================================================================== */

(() => {
  'use strict';

  /* ========================================================================
     SHARED HELPERS, SPRINGS, OPTIONAL WEB AUDIO & GLOBAL STATE
     ======================================================================== */
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeInOutCubic = (t) => {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const easeOutBack = (t, s = 1.45) => {
    const x = clamp(t, 0, 1) - 1;
    return 1 + (s + 1) * x * x * x + s * x * x;
  };

  class Spring {
    constructor(value = 0, stiffness = 260, damping = 22) {
      this.x = value;
      this.target = value;
      this.v = 0;
      this.stiffness = stiffness;
      this.damping = damping;
    }
    step(dt) {
      const h = Math.min(dt, 0.032);
      const a = -this.stiffness * (this.x - this.target) - this.damping * this.v;
      this.v += a * h;
      this.x += this.v * h;
      return this.x;
    }
    isSettled(eps = 0.001) {
      return Math.abs(this.x - this.target) < eps && Math.abs(this.v) < eps;
    }
  }

  const state = {
    autoDemo: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    soundEnabled: false,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  };

  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
    state.reducedMotion = e.matches;
    if (e.matches) {
      state.autoDemo = false;
      syncAutoBtn();
    }
  });

  const liveAnnouncer = document.getElementById('liveAnnouncer');
  let announceTimer = null;
  function announce(msg) {
    if (!liveAnnouncer) return;
    liveAnnouncer.textContent = '';
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => {
      liveAnnouncer.textContent = msg;
    }, 30);
  }

  // Subtle synthesized tactile audio (opt-in only via Sound button)
  const SoundFX = (() => {
    let ctx = null;
    function getCtx() {
      if (!state.soundEnabled) return null;
      if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function tone(freq, dur = 0.06, type = 'sine', gain = 0.04, endFreq = null) {
      const ac = getCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(gain, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    }
    return {
      tick: () => tone(920, 0.022, 'triangle', 0.032, 420),
      zip: (i = 0) => tone(520 + i * 38, 0.018, 'triangle', 0.02, 320),
      pop: (pitch = 1) => tone(310 * pitch, 0.08, 'sine', 0.045, 590 * pitch),
      snap: () => tone(240, 0.11, 'sine', 0.055, 680),
      chime: () => {
        tone(523.25, 0.28, 'sine', 0.04, 523.25);
        setTimeout(() => tone(783.99, 0.34, 'sine', 0.035, 783.99), 65);
      },
      flare: () => {
        tone(440, 0.42, 'sine', 0.035, 659.25);
        setTimeout(() => tone(880, 0.48, 'sine', 0.022, 1318.5), 70);
      },
      thud: () => tone(155, 0.095, 'sine', 0.05, 68),
    };
  })();

  /* ========================================================================
     GLOBAL TOOLBAR: AUTO DEMO, SOUND, GRID/SPOTLIGHT & PILLS
     ======================================================================== */
  const btnToggleAuto = document.getElementById('btnToggleAuto');
  const autoDot = document.getElementById('autoDot');
  const autoLabel = document.getElementById('autoLabel');
  const btnToggleSound = document.getElementById('btnToggleSound');
  const soundLabel = document.getElementById('soundLabel');
  const soundWave1 = document.getElementById('soundWave1');
  const soundWave2 = document.getElementById('soundWave2');
  const btnViewGrid = document.getElementById('btnViewGrid');
  const btnViewFocus = document.getElementById('btnViewFocus');
  const exhibitsGrid = document.getElementById('exhibitsGrid');
  const exhibitPills = Array.from(document.querySelectorAll('.exhibit-pill'));
  const exhibitCards = Array.from(document.querySelectorAll('.exhibit-card'));

  function syncAutoBtn() {
    autoDot.classList.toggle('is-live', state.autoDemo);
    autoLabel.textContent = state.autoDemo ? 'Pause demos' : 'Play demos';
  }
  syncAutoBtn();

  btnToggleAuto.addEventListener('click', () => {
    state.autoDemo = !state.autoDemo;
    syncAutoBtn();
    announce(state.autoDemo ? 'Idle demo choreography resumed' : 'Idle demo choreography paused');
  });

  btnToggleSound.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    btnToggleSound.setAttribute('aria-pressed', String(state.soundEnabled));
    soundLabel.textContent = state.soundEnabled ? 'Sound on' : 'Sound off';
    soundWave1.setAttribute('opacity', state.soundEnabled ? '1' : '0.35');
    soundWave2.setAttribute('opacity', state.soundEnabled ? '0.85' : '0.2');
    if (state.soundEnabled) SoundFX.pop(1.1);
  });

  function setLayoutView(mode) {
    exhibitsGrid.dataset.view = mode;
    btnViewGrid.classList.toggle('is-active', mode === 'grid');
    btnViewGrid.setAttribute('aria-checked', String(mode === 'grid'));
    btnViewFocus.classList.toggle('is-active', mode === 'focus');
    btnViewFocus.setAttribute('aria-checked', String(mode === 'focus'));
    // Force canvas resize check when switching layout
    window.dispatchEvent(new Event('resize'));
  }

  btnViewGrid.addEventListener('click', () => setLayoutView('grid'));
  btnViewFocus.addEventListener('click', () => setLayoutView('focus'));

  exhibitPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const targetId = pill.dataset.target;
      const el = document.getElementById(targetId);
      if (el && el.classList.contains('is-filtered-out')) {
        const allCatBtn = document.querySelector('#categoryBar .cat-btn[data-cat="all"]');
        if (allCatBtn) allCatBtn.click();
      }
      document.querySelectorAll('.exhibit-pill').forEach((p) => p.classList.toggle('is-active', p === pill));
      document.querySelectorAll('.exhibit-card').forEach((c) => c.classList.toggle('is-spotlight-active', c.id === targetId));
      if (exhibitsGrid.dataset.view === 'grid') {
        if (el) el.scrollIntoView({ behavior: state.reducedMotion ? 'auto' : 'smooth', block: 'center' });
      } else {
        window.dispatchEvent(new Event('resize'));
      }
    });
  });

  /* ========================================================================
     01. SOLAR ECLIPSE LIQUID GLASS DARK MODE TOGGLE
     ======================================================================== */
  function initEclipseToggle() {
    const stage = document.getElementById('eclipseStage');
    const bgCanvas = document.getElementById('eclipseBgCanvas');
    const bgCtx = bgCanvas.getContext('2d');
    const glyphCanvas = document.getElementById('eclipseGlyphCanvas');
    const gCtx = glyphCanvas.getContext('2d');
    const trackBtn = document.getElementById('eclipseToggleBtn');
    const knob = document.getElementById('eclipseKnob');
    const slotSun = document.getElementById('eclipseSlotSun');
    const slotMoon = document.getElementById('eclipseSlotMoon');
    const stateLabel = document.getElementById('eclipseStateLabel');
    const scrubber = document.getElementById('eclipseScrubber');
    const btnTrigger = document.getElementById('btnEclipseTrigger');

    let nightBuf = null;
    let dayBuf = null;
    let stageW = 0;
    let stageH = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Build authentic brushed-satin diagonal metal dune backdrop
    function renderSatinDunes(w, h, mode) {
      const c = document.createElement('canvas');
      c.width = Math.max(2, Math.floor(w * dpr));
      c.height = Math.max(2, Math.floor(h * dpr));
      const ctx = c.getContext('2d');
      ctx.scale(dpr, dpr);

      const isNight = mode === 'night';
      // Base fill
      ctx.fillStyle = isNight ? '#070606' : '#afa69e';
      ctx.fillRect(0, 0, w, h);

      // Primary & secondary diagonal flowing satin dunes (rich obsidian contrast in night mode)
      const bands = isNight
        ? [
            { x0: -0.08, y0: 0.94, x1: 1.06, y1: 0.04, stops: [[0, '#040404'], [0.28, '#161210'], [0.44, '#473e38'], [0.5, '#cbbca9'], [0.56, '#4f453e'], [0.72, '#120f0e'], [1, '#040404']] },
            { x0: 0.14, y0: 1.18, x1: 1.16, y1: 0.34, stops: [[0, 'rgba(4,4,4,0)'], [0.38, 'rgba(62,53,47,0.44)'], [0.51, 'rgba(216,198,178,0.52)'], [0.63, 'rgba(24,20,18,0.42)'], [1, 'rgba(4,4,4,0)']] },
            { x0: -0.18, y0: 0.28, x1: 0.68, y1: -0.16, stops: [[0, 'rgba(0,0,0,0)'], [0.46, 'rgba(112,98,86,0.38)'], [0.56, 'rgba(222,206,188,0.52)'], [0.72, 'rgba(12,10,9,0)']] },
          ]
        : [
            { x0: -0.1, y0: 0.9, x1: 1.05, y1: 0.05, stops: [[0, '#8d837b'], [0.24, '#b8aea6'], [0.43, '#e0d8d1'], [0.5, '#fbf7f3'], [0.56, '#dcd3cb'], [0.74, '#a69c94'], [1, '#857b73']] },
            { x0: 0.15, y0: 1.2, x1: 1.15, y1: 0.35, stops: [[0, 'rgba(145,135,127,0)'], [0.35, 'rgba(210,201,193,0.55)'], [0.51, 'rgba(255,252,248,0.82)'], [0.64, 'rgba(164,154,146,0.4)'], [1, 'rgba(145,135,127,0)']] },
            { x0: -0.2, y0: 0.25, x1: 0.72, y1: -0.15, stops: [[0, 'rgba(255,255,255,0)'], [0.46, 'rgba(235,227,220,0.58)'], [0.56, 'rgba(255,253,250,0.84)'], [0.72, 'rgba(180,170,162,0)']] },
          ];

      bands.forEach((b, idx) => {
        ctx.save();
        if (idx > 0) ctx.globalCompositeOperation = isNight ? 'screen' : 'lighter';
        const grad = ctx.createLinearGradient(b.x0 * w, b.y0 * h, b.x1 * w, b.y1 * h);
        b.stops.forEach(([pos, col]) => grad.addColorStop(pos, col));
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      });

      // Flowing curved satin contour waves (upper-left ridge & sweeping lower-right crest)
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const drawSilkCrest = (yStart, cp1x, cp1y, cp2x, cp2y, yEnd, width, alpha) => {
        ctx.beginPath();
        ctx.moveTo(-40, yStart * h);
        ctx.bezierCurveTo(cp1x * w, cp1y * h, cp2x * w, cp2y * h, w + 40, yEnd * h);
        ctx.lineWidth = width;
        ctx.strokeStyle = isNight
          ? `rgba(225, 206, 184, ${alpha})`
          : `rgba(255, 253, 250, ${alpha * 1.15})`;
        ctx.filter = 'blur(22px)';
        ctx.stroke();
      };
      drawSilkCrest(0.02, 0.22, 0.38, 0.56, 0.56, 0.92, 42, isNight ? 0.34 : 0.44);
      drawSilkCrest(0.76, 0.34, 0.62, 0.72, 0.42, 0.22, 30, isNight ? 0.28 : 0.36);
      drawSilkCrest(0.98, 0.42, 0.86, 0.74, 0.74, 0.58, 28, isNight ? 0.2 : 0.28);
      ctx.restore();

      // Ultra-fine horizontal brushed-metal satin micro-grain
      ctx.save();
      ctx.globalAlpha = isNight ? 0.05 : 0.04;
      for (let y = 0; y < h; y += 2) {
        const lum = Math.sin(y * 1.73) * 0.5 + 0.5;
        ctx.fillStyle = lum > 0.5
          ? (isNight ? '#f4e6d8' : '#ffffff')
          : (isNight ? '#000000' : '#7b7168');
        ctx.fillRect(0, y, w, 1);
      }
      ctx.restore();

      // Gentle outer vignette + subtle center contrast pocket in night mode
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.18, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      vig.addColorStop(0, isNight ? 'rgba(6,5,5,0.28)' : 'rgba(0,0,0,0)');
      vig.addColorStop(1, isNight ? 'rgba(4,3,3,0.68)' : 'rgba(110,101,93,0.22)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      return c;
    }

    function resizeBg() {
      const rect = stage.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      stageW = rect.width;
      stageH = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      bgCanvas.width = Math.floor(stageW * dpr);
      bgCanvas.height = Math.floor(stageH * dpr);
      nightBuf = renderSatinDunes(stageW, stageH, 'night');
      dayBuf = renderSatinDunes(stageW, stageH, 'day');
      renderFrame(currentU);
    }

    // Master continuous progress u in [0, 1] where 0 = NIGHT, 1 = DAY
    let currentU = 0; // starts at NIGHT
    let targetMode = 'night'; // 'night' | 'day'
    let animActive = false;
    let animStart = 0;
    let animDir = 1; // +1 night->day, -1 day->night
    let animDuration = 3500;
    let flareSoundPlayed = false;
    let userTouched = false;

    const cutCanvas = document.createElement('canvas');
    cutCanvas.width = 180;
    cutCanvas.height = 180;
    const cutCtx = cutCanvas.getContext('2d');

    function renderGlyph(u) {
      const s = 180;
      gCtx.clearRect(0, 0, s, s);
      const cx = s / 2;
      const cy = s / 2;
      const baseR = 30;

      const ringPhase = smoothstep(0.2, 0.38, u);
      const fillPhase = smoothstep(0.6, 0.73, u);
      const rayPhase = smoothstep(0.58, 0.74, u);
      const darkShift = smoothstep(0.68, 0.88, u);

      // Bite disc offset: distinct crisp crescent at u=0 (biteDist=15.5), concentric at totality
      const biteDist = (1 - ringPhase) * 16.5;
      const biteAngle = -Math.PI / 4; // upper-right
      const bx = cx + Math.cos(biteAngle) * biteDist;
      const by = cy + Math.sin(biteAngle) * biteDist;

      // Corona glow intensity (peaks during totality 0.34..0.64)
      const coronaIn = smoothstep(0.24, 0.39, u);
      const coronaOut = 1 - smoothstep(0.62, 0.76, u);
      const coronaStrength = coronaIn * coronaOut;

      // Diamond ring flare at 1:30 o'clock (-45 deg), peaks around u=0.51
      const flareUp = smoothstep(0.42, 0.51, u);
      const flareDown = 1 - smoothstep(0.51, 0.61, u);
      const flare = flareUp * flareDown;

      // Outer warm corona aura
      if (coronaStrength > 0.01) {
        const breath = 1 + 0.06 * Math.sin(u * Math.PI * 6);
        const cg = gCtx.createRadialGradient(cx, cy, baseR * 0.72, cx, cy, baseR * 2.15 * breath);
        cg.addColorStop(0, `rgba(255, 240, 206, ${0.55 * coronaStrength})`);
        cg.addColorStop(0.38, `rgba(218, 174, 108, ${0.42 * coronaStrength})`);
        cg.addColorStop(0.75, `rgba(184, 148, 100, ${0.12 * coronaStrength})`);
        cg.addColorStop(1, 'rgba(184, 148, 100, 0)');
        gCtx.fillStyle = cg;
        gCtx.beginPath();
        gCtx.arc(cx, cy, baseR * 2.2, 0, Math.PI * 2);
        gCtx.fill();
      }

      // 8 Sun rays bursting out from u=0.58..1.0
      if (rayPhase > 0.01) {
        const rColorR = Math.round(lerp(236, 52, darkShift));
        const rColorG = Math.round(lerp(208, 45, darkShift));
        const rColorB = Math.round(lerp(154, 41, darkShift));
        gCtx.save();
        gCtx.strokeStyle = `rgba(${rColorR}, ${rColorG}, ${rColorB}, ${rayPhase})`;
        gCtx.lineWidth = lerp(3.4, 4.4, darkShift);
        gCtx.lineCap = 'round';
        const innerStart = baseR * 0.94 + 8;
        const rayLen = 11.5 * easeOutBack(rayPhase, 1.15);
        for (let i = 0; i < 8; i++) {
          const ang = (i * Math.PI) / 4;
          const x1 = cx + Math.cos(ang) * innerStart;
          const y1 = cy + Math.sin(ang) * innerStart;
          const x2 = cx + Math.cos(ang) * (innerStart + rayLen);
          const y2 = cy + Math.sin(ang) * (innerStart + rayLen);
          gCtx.beginPath();
          gCtx.moveTo(x1, y1);
          gCtx.lineTo(x2, y2);
          gCtx.stroke();
        }
        gCtx.restore();
      }

      // Main celestial disc (razor-sharp offscreen crescent -> annular ring -> filled sun disc)
      const discR = lerp(baseR, 21.5, fillPhase);

      if (fillPhase < 0.99) {
        cutCtx.clearRect(0, 0, s, s);
        cutCtx.globalCompositeOperation = 'source-over';
        const mGrad = cutCtx.createLinearGradient(cx - discR, cy + discR, cx + discR, cy - discR);
        mGrad.addColorStop(0, '#f2d4a5');
        mGrad.addColorStop(0.55, '#fefcf6');
        mGrad.addColorStop(1, '#ffffff');
        cutCtx.fillStyle = mGrad;
        cutCtx.beginPath();
        cutCtx.arc(cx, cy, discR, 0, Math.PI * 2);
        cutCtx.fill();

        const innerCutR = lerp(discR * 0.92, 0, fillPhase);
        if (innerCutR > 0.5) {
          cutCtx.globalCompositeOperation = 'destination-out';
          cutCtx.beginPath();
          cutCtx.arc(bx, by, innerCutR, 0, Math.PI * 2);
          cutCtx.fill();
          cutCtx.globalCompositeOperation = 'source-over';
        }

        // Composite razor-sharp crescent onto gCtx WITH soft golden crescent halo
        gCtx.save();
        const moonGlow = 1 - smoothstep(0.18, 0.36, u);
        if (moonGlow > 0.01) {
          gCtx.shadowColor = `rgba(242, 212, 165, ${0.62 * moonGlow})`;
          gCtx.shadowBlur = 16;
        }
        gCtx.drawImage(cutCanvas, 0, 0);
        gCtx.restore();

        // Dark obsidian occulting disc core during annular totality
        const coreOpacity = smoothstep(0.16, 0.36, u) * (1 - fillPhase);
        if (coreOpacity > 0.01 && innerCutR > 0.5) {
          gCtx.save();
          gCtx.fillStyle = `rgba(20, 16, 14, ${coreOpacity * 0.96})`;
          gCtx.beginPath();
          gCtx.arc(bx, by, innerCutR, 0, Math.PI * 2);
          gCtx.fill();
          gCtx.restore();
        }

        // Crisp luminous eclipse ring stroke at totality
        if (coronaStrength > 0.02) {
          gCtx.save();
          gCtx.strokeStyle = `rgba(255, 250, 238, ${0.95 * coronaStrength})`;
          gCtx.lineWidth = lerp(2.2, 3.6, fillPhase);
          gCtx.shadowColor = 'rgba(246, 212, 148, 0.9)';
          gCtx.shadowBlur = 12;
          gCtx.beginPath();
          gCtx.arc(cx, cy, discR - 0.5, 0, Math.PI * 2);
          gCtx.stroke();
          gCtx.restore();
        }
      }

      // Solid Sun disc (transitioning from golden core to charcoal #342D29)
      if (fillPhase > 0.05) {
        const cR = Math.round(lerp(242, 52, darkShift));
        const cG = Math.round(lerp(212, 45, darkShift));
        const cB = Math.round(lerp(160, 41, darkShift));
        gCtx.save();
        gCtx.fillStyle = `rgba(${cR}, ${cG}, ${cB}, ${smoothstep(0.1, 0.85, fillPhase)})`;
        gCtx.beginPath();
        gCtx.arc(cx, cy, discR, 0, Math.PI * 2);
        gCtx.fill();
        gCtx.restore();
      }

      // Diamond-ring flare at 1:30 o'clock (-45 deg)
      if (flare > 0.01) {
        const fx = cx + Math.cos(-Math.PI / 4) * discR;
        const fy = cy + Math.sin(-Math.PI / 4) * discR;

        // Soft golden bloom
        const fg = gCtx.createRadialGradient(fx, fy, 1, fx, fy, 34 * flare);
        fg.addColorStop(0, `rgba(255, 255, 255, ${0.98 * flare})`);
        fg.addColorStop(0.28, `rgba(255, 238, 196, ${0.72 * flare})`);
        fg.addColorStop(0.65, `rgba(235, 185, 110, ${0.24 * flare})`);
        fg.addColorStop(1, 'rgba(235, 185, 110, 0)');
        gCtx.fillStyle = fg;
        gCtx.beginPath();
        gCtx.arc(fx, fy, 36 * flare, 0, Math.PI * 2);
        gCtx.fill();

        // 4-point star sparkle diffraction spikes
        gCtx.save();
        gCtx.translate(fx, fy);
        gCtx.rotate(Math.PI / 12);
        const spike = 24 * flare;
        const thin = 2.2 * flare;
        gCtx.fillStyle = `rgba(255, 253, 246, ${0.95 * flare})`;
        gCtx.beginPath();
        gCtx.moveTo(0, -spike);
        gCtx.quadraticCurveTo(thin, -thin, spike, 0);
        gCtx.quadraticCurveTo(thin, thin, 0, spike);
        gCtx.quadraticCurveTo(-thin, thin, -spike, 0);
        gCtx.quadraticCurveTo(-thin, -thin, 0, -spike);
        gCtx.closePath();
        gCtx.fill();
        gCtx.restore();
      }
    }

    function renderFrame(u) {
      if (!nightBuf || !dayBuf) return;
      const w = stageW;
      const h = stageH;

      bgCtx.save();
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bgCtx.clearRect(0, 0, w, h);

      // 1. Night satin backdrop
      bgCtx.drawImage(nightBuf, 0, 0, w, h);

      // 2. Dusk dimming during eclipse totality (u in 0.08..0.68)
      const duskIn = smoothstep(0.02, 0.34, u);
      const duskOut = 1 - smoothstep(0.64, 0.85, u);
      const duskOverlay = duskIn * duskOut * 0.56;
      if (duskOverlay > 0.005) {
        bgCtx.fillStyle = `rgba(4, 3, 3, ${duskOverlay})`;
        bgCtx.fillRect(0, 0, w, h);
      }

      // 3. Radial DAWN bloom revealing DAY brushed satin outward from knob center!
      const dawnT = smoothstep(0.62, 0.99, u);
      if (dawnT > 0.002) {
        const maxRad = Math.hypot(w, h) * 0.78;
        const rad = easeInOutCubic(dawnT) * maxRad;
        const cx = w * 0.5;
        const cy = h * 0.5;

        // Soft feathered radial mask via temp composite
        bgCtx.save();
        const maskCanvas = renderFrame._mask || (renderFrame._mask = document.createElement('canvas'));
        if (maskCanvas.width !== bgCanvas.width || maskCanvas.height !== bgCanvas.height) {
          maskCanvas.width = bgCanvas.width;
          maskCanvas.height = bgCanvas.height;
        }
        const mCtx = maskCanvas.getContext('2d');
        mCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        mCtx.clearRect(0, 0, w, h);
        mCtx.drawImage(dayBuf, 0, 0, w, h);

        mCtx.globalCompositeOperation = 'destination-in';
        const innerR = Math.max(0, rad * 0.52);
        const outerR = Math.max(1, rad * 1.12);
        const rg = mCtx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
        rg.addColorStop(0, 'rgba(255,255,255,1)');
        rg.addColorStop(0.68, 'rgba(255,255,255,0.85)');
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        mCtx.fillStyle = rg;
        mCtx.fillRect(0, 0, w, h);
        mCtx.globalCompositeOperation = 'source-over';

        bgCtx.drawImage(maskCanvas, 0, 0, w, h);
        bgCtx.restore();
      }
      bgCtx.restore();

      // 4. Knob glide kinematics: Right (u=0) -> Exact Center (u=0.22..0.72) -> Left (u=1)
      const trackW = trackBtn.offsetWidth || 356;
      const knobW = knob.offsetWidth || 164;
      const rightX = trackW - knobW - 20; // relative to left: 10px
      const centerX = rightX * 0.5;
      const leftX = 0;

      let knobX;
      let knobScale = 1;
      if (u <= 0.24) {
        const t = easeOutBack(smoothstep(0.05, 0.24, u), 0.7);
        knobX = lerp(rightX, centerX, t);
        knobScale = lerp(1, 1.045, smoothstep(0.06, 0.24, u));
      } else if (u < 0.74) {
        knobX = centerX;
        knobScale = 1.045;
      } else {
        const t = easeOutBack(smoothstep(0.74, 0.96, u), 0.65);
        knobX = lerp(centerX, leftX, t);
        knobScale = lerp(1.045, 1, smoothstep(0.74, 0.94, u));
      }
      knob.style.transform = `translate3d(${knobX.toFixed(2)}px, 0, 0) scale(${knobScale.toFixed(4)})`;

      // Shift glass tint from smoky obsidian lens -> pearly frosted lens
      const dayTint = smoothstep(0.65, 0.94, u);
      trackBtn.style.background = `rgba(255, 255, 255, ${lerp(0.055, 0.26, dayTint).toFixed(3)})`;
      knob.style.background =
        dayTint < 0.5
          ? `radial-gradient(circle at 30% 24%, rgba(255,255,255,${lerp(0.16, 0.34, dayTint * 2).toFixed(2)}), rgba(30,26,23,${lerp(0.26, 0.14, dayTint * 2).toFixed(2)}) 62%, rgba(10,8,7,${lerp(0.42, 0.2, dayTint * 2).toFixed(2)}) 100%)`
          : `radial-gradient(circle at 30% 24%, rgba(255,255,255,${lerp(0.36, 0.52, (dayTint - 0.5) * 2).toFixed(2)}), rgba(246,242,237,${lerp(0.18, 0.32, (dayTint - 0.5) * 2).toFixed(2)}) 62%, rgba(205,196,188,${lerp(0.18, 0.26, (dayTint - 0.5) * 2).toFixed(2)}) 100%)`;
      knob.style.boxShadow = `0 12px 26px rgba(0,0,0,${lerp(0.45, 0.16, dayTint).toFixed(2)}), inset 0 1.5px 2px rgba(255,255,255,${lerp(0.52, 0.85, dayTint).toFixed(2)}), inset 0 -1.5px 3px rgba(255,255,255,0.28)`;

      // Inactive slot icons fade & subtle scale
      const sunAlpha = 1 - smoothstep(0.04, 0.17, u);
      slotSun.style.opacity = sunAlpha.toFixed(3);
      slotSun.style.transform = `translateY(-50%) scale(${lerp(0.8, 1, sunAlpha).toFixed(3)})`;

      const moonAlpha = smoothstep(0.82, 0.97, u);
      slotMoon.style.opacity = moonAlpha.toFixed(3);
      slotMoon.style.transform = `translateY(-50%) scale(${lerp(0.8, 1, moonAlpha).toFixed(3)})`;

      // Render glyph canvas
      renderGlyph(u);

      // Update status label & scrubber
      if (!scrubber.matches(':active')) {
        scrubber.value = String(Math.round(u * 1000));
      }
      if (u < 0.05) {
        stateLabel.textContent = 'Night · Click or swipe to trigger solar eclipse';
      } else if (u > 0.95) {
        stateLabel.textContent = 'Day · Click or swipe to return through dusk';
      } else if (u >= 0.36 && u <= 0.62) {
        stateLabel.textContent = 'Totality · Annular corona & diamond-ring flare';
      } else {
        stateLabel.textContent = animDir > 0 ? 'Dawn blooming outward…' : 'Night closing in…';
      }
    }

    function triggerToggle(manual = true) {
      if (manual) userTouched = true;
      if (state.reducedMotion) {
        targetMode = targetMode === 'night' ? 'day' : 'night';
        currentU = targetMode === 'day' ? 1 : 0;
        trackBtn.setAttribute('aria-checked', String(targetMode === 'night'));
        renderFrame(currentU);
        announce(`Switched to ${targetMode} mode`);
        return;
      }
      targetMode = targetMode === 'night' ? 'day' : 'night';
      animDir = targetMode === 'day' ? 1 : -1;
      animDuration = animDir > 0 ? 3350 : 2850;
      animStart = performance.now();
      animActive = true;
      flareSoundPlayed = false;
      trackBtn.setAttribute('aria-checked', String(targetMode === 'night'));
      SoundFX.pop(animDir > 0 ? 0.95 : 0.8);
      announce(`Eclipse transition to ${targetMode} mode`);
    }

    // Click & swipe support
    let swipeStartX = null;
    trackBtn.addEventListener('pointerdown', (e) => {
      swipeStartX = e.clientX;
    });
    trackBtn.addEventListener('pointerup', (e) => {
      if (swipeStartX === null) return;
      const dx = e.clientX - swipeStartX;
      swipeStartX = null;
      if (Math.abs(dx) > 22) {
        if ((dx < 0 && targetMode === 'night') || (dx > 0 && targetMode === 'day')) {
          triggerToggle(true);
        }
      } else {
        triggerToggle(true);
      }
    });
    trackBtn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerToggle(true);
      }
    });
    btnTrigger.addEventListener('click', () => triggerToggle(true));

    // Manual frame-by-frame scrubber
    scrubber.addEventListener('input', () => {
      userTouched = true;
      animActive = false;
      currentU = Number(scrubber.value) / 1000;
      targetMode = currentU >= 0.5 ? 'day' : 'night';
      trackBtn.setAttribute('aria-checked', String(targetMode === 'night'));
      renderFrame(currentU);
    });

    // Animation loop + gentle idle auto-choreography
    let idleElapsed = 0;
    let lastTs = performance.now();
    function loop(now) {
      const dt = (now - lastTs) / 1000;
      lastTs = now;

      if (animActive) {
        const elapsed = now - animStart;
        const rawT = clamp(elapsed / animDuration, 0, 1);
        currentU = animDir > 0 ? rawT : 1 - rawT;

        if (!flareSoundPlayed && Math.abs(currentU - 0.51) < 0.03) {
          flareSoundPlayed = true;
          SoundFX.flare();
        }
        renderFrame(currentU);
        if (rawT >= 1) {
          animActive = false;
          idleElapsed = 0;
        }
      } else if (state.autoDemo && !userTouched) {
        idleElapsed += dt;
        if (idleElapsed > 3.6) {
          idleElapsed = 0;
          triggerToggle(false);
        }
      }

      requestAnimationFrame(loop);
    }

    window.addEventListener('resize', resizeBg);
    resizeBg();
    requestAnimationFrame(loop);
  }

  /* ========================================================================
     02. HOVER-TO-PEEK ZIP ARCHIVE
     ======================================================================== */
  function initZipArchive() {
    const assembly = document.getElementById('zipAssembly');
    const teethLeft = document.getElementById('zipTeethLeft');
    const teethRight = document.getElementById('zipTeethRight');
    const readout = document.getElementById('zipHoverReadout');
    const btnToggle = document.getElementById('btnZipToggle');
    const fileCards = Array.from(assembly.querySelectorAll('.zip-file-card'));

    // Generate interlocking brushed-chrome zipper teeth
    for (let i = 0; i < 14; i++) {
      const tl = document.createElement('span');
      tl.className = 'zip-tooth';
      teethLeft.appendChild(tl);

      const tr = document.createElement('span');
      tr.className = 'zip-tooth';
      teethRight.appendChild(tr);
    }

    let isPinned = false;
    let isHovered = false;
    let userTouched = false;

    function playZipSound(opening) {
      for (let i = 0; i < 5; i++) {
        setTimeout(() => SoundFX.zip(opening ? i : 5 - i), i * 32);
      }
    }

    function setOpen(open, silent = false) {
      const wasOpen = assembly.classList.contains('is-open');
      if (wasOpen === open) return;
      assembly.classList.toggle('is-open', open);
      assembly.setAttribute('aria-expanded', String(open));
      if (!silent) playZipSound(open);
      readout.textContent = open
        ? '9 files inside Archive.zip · Hover a card to inspect'
        : 'Hover or tap Archive.zip to peek inside';
    }

    assembly.addEventListener('pointerenter', () => {
      userTouched = true;
      isHovered = true;
      setOpen(true);
    });
    assembly.addEventListener('pointerleave', () => {
      isHovered = false;
      if (!isPinned) setOpen(false);
    });
    assembly.addEventListener('click', () => {
      userTouched = true;
      isPinned = !isPinned;
      setOpen(isPinned);
      announce(isPinned ? 'Archive.zip unzipped, 9 files visible' : 'Archive.zip closed');
    });
    assembly.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        assembly.click();
      }
    });
    btnToggle.addEventListener('click', () => {
      userTouched = true;
      isPinned = !assembly.classList.contains('is-open');
      setOpen(isPinned);
    });

    fileCards.forEach((card) => {
      card.addEventListener('pointerenter', () => {
        readout.textContent = card.dataset.file || 'File preview';
        SoundFX.tick();
      });
      card.addEventListener('pointerleave', () => {
        if (assembly.classList.contains('is-open')) {
          readout.textContent = '9 files inside Archive.zip · Hover a card to inspect';
        }
      });
    });

    // Subtle idle peek loop when user hasn't interacted
    setInterval(() => {
      if (!state.autoDemo || userTouched || isHovered || isPinned) return;
      setOpen(true, true);
      setTimeout(() => {
        if (!userTouched && !isHovered && !isPinned) setOpen(false, true);
      }, 2500);
    }, 6400);
  }

  /* ========================================================================
     03. TACTILE ROTARY THERMOSTAT DIAL
     ======================================================================== */
  function initThermostat() {
    const dial = document.getElementById('thermoDial');
    const canvas = document.getElementById('thermoCanvas');
    const ctx = canvas.getContext('2d');
    const tempNum = document.getElementById('thermoTempNum');
    const statusEl = document.getElementById('thermoStatus');
    const hintEl = document.getElementById('thermoHint');
    const btnDown = document.getElementById('btnThermoDown');
    const btnUp = document.getElementById('btnThermoUp');
    const btnDemo = document.getElementById('btnThermoDemo');

    const MIN_TEMP = 58;
    const MAX_TEMP = 82;

    let targetTemp = 70;
    const tempSpring = new Spring(70, 210, 24);
    const activeSpring = new Spring(0, 90, 18); // 0 = dual-tone settled, 1 = active turning glow
    let bezelRotation = 0;
    let settleTimeout = null;
    let isDragging = false;
    let lastAngle = 0;
    let lastTickInt = 70;
    let userTouched = false;

    function tempToAngle(t) {
      // Map 58..82 across -125 deg .. +125 deg (where 0 rad = top 12 o'clock)
      const norm = (t - MIN_TEMP) / (MAX_TEMP - MIN_TEMP);
      return lerp(-Math.PI * 0.68, Math.PI * 0.68, norm);
    }

    function activateDial(temp, fromUser = true) {
      if (fromUser) userTouched = true;
      targetTemp = clamp(temp, MIN_TEMP, MAX_TEMP);
      tempSpring.target = targetTemp;
      activeSpring.target = 1;
      statusEl.classList.add('is-hidden');

      const rounded = Math.round(targetTemp);
      if (rounded !== lastTickInt) {
        lastTickInt = rounded;
        tempNum.textContent = String(rounded);
        dial.setAttribute('aria-valuenow', String(rounded));
        dial.setAttribute('aria-valuetext', `${rounded} degrees Fahrenheit`);
        SoundFX.tick();
      }

      if (rounded > 70) {
        hintEl.textContent = `Heating to ${rounded}° · Fiery ember thermal bloom`;
      } else if (rounded < 70) {
        hintEl.textContent = `Cooling to ${rounded}° · Arctic blue thermal bloom`;
      } else {
        hintEl.textContent = `Balanced at 70° · Dual-zone comfort`;
      }

      clearTimeout(settleTimeout);
      settleTimeout = setTimeout(() => {
        if (!isDragging) {
          activeSpring.target = 0;
          statusEl.textContent =
            Math.round(targetTemp) === 70
              ? '8:30 · Schedule resumed'
              : `Holding ${Math.round(targetTemp)}° · Eco active`;
          statusEl.classList.remove('is-hidden');
        }
      }, 1650);
    }

    function getPointerAngle(e) {
      const rect = dial.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      return Math.atan2(e.clientY - cy, e.clientX - cx);
    }

    dial.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      userTouched = true;
      isDragging = true;
      dial.classList.add('is-dragging');
      dial.setPointerCapture(e.pointerId);
      lastAngle = getPointerAngle(e);
      activeSpring.target = 1;
      statusEl.classList.add('is-hidden');
    });

    dial.addEventListener('pointermove', (e) => {
      if (!isDragging || !dial.hasPointerCapture(e.pointerId)) return;
      const ang = getPointerAngle(e);
      let delta = ang - lastAngle;
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;
      lastAngle = ang;
      bezelRotation += delta;
      const nextTemp = targetTemp + delta * 9.5;
      activateDial(nextTemp, true);
    });

    function endDrag() {
      if (!isDragging) return;
      isDragging = false;
      dial.classList.remove('is-dragging');
      activateDial(Math.round(targetTemp), true);
    }
    dial.addEventListener('pointerup', endDrag);
    dial.addEventListener('lostpointercapture', endDrag);

    dial.addEventListener('wheel', (e) => {
      e.preventDefault();
      const step = e.deltaY < 0 ? 1 : -1;
      bezelRotation += step * 0.14;
      activateDial(Math.round(targetTemp) + step, true);
    }, { passive: false });

    dial.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        bezelRotation += 0.16;
        activateDial(Math.round(targetTemp) + 1, true);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        bezelRotation -= 0.16;
        activateDial(Math.round(targetTemp) - 1, true);
      }
    });

    btnUp.addEventListener('click', () => {
      bezelRotation += 0.16;
      activateDial(Math.round(targetTemp) + 1, true);
    });
    btnDown.addEventListener('click', () => {
      bezelRotation -= 0.16;
      activateDial(Math.round(targetTemp) - 1, true);
    });

    btnDemo.addEventListener('click', () => {
      userTouched = true;
      const seq = [71, 72, 73, 74, 72, 70];
      seq.forEach((val, idx) => {
        setTimeout(() => {
          bezelRotation += (val - targetTemp) * 0.15;
          activateDial(val, true);
        }, idx * 340);
      });
    });

    // Draw 680x680 hardware knurled bezel + OLED shader
    function drawThermostat(tempVal, activeVal) {
      const S = 680;
      const cx = S / 2;
      const cy = S / 2;
      ctx.clearRect(0, 0, S, S);

      // 1. Machined Knurled Outer Ring (120 teeth)
      const outerR = 324;
      const ringInnerR = 276;

      // Base gunmetal ring body
      const metalGrad = ctx.createLinearGradient(60, 60, S - 60, S - 60);
      metalGrad.addColorStop(0, '#5a5d64');
      metalGrad.addColorStop(0.24, '#24262b');
      metalGrad.addColorStop(0.5, '#121317');
      metalGrad.addColorStop(0.76, '#383b42');
      metalGrad.addColorStop(1, '#191b20');
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.fillStyle = metalGrad;
      ctx.fill();

      // 120 precision knurled radial ridges rotated by bezelRotation
      const teethCount = 120;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(bezelRotation);
      for (let i = 0; i < teethCount; i++) {
        const a = (i / teethCount) * Math.PI * 2;
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        // Directional metallic light modulates highlight intensity around bezel
        const light = Math.cos(a + bezelRotation + 2.35) * 0.5 + 0.5;
        ctx.beginPath();
        ctx.moveTo(cos * (outerR - 14), sin * (outerR - 14));
        ctx.lineTo(cos * outerR, sin * outerR);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.06 + light * 0.28).toFixed(3)})`;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cos * (outerR - 14), sin * (outerR - 14));
        ctx.lineTo(cos * (outerR - 1), sin * (outerR - 1));
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
        ctx.stroke();
      }
      ctx.restore();

      // Chamfered brushed metallic bevel ring
      const bevelGrad = ctx.createLinearGradient(80, 70, S - 80, S - 70);
      bevelGrad.addColorStop(0, '#72767f');
      bevelGrad.addColorStop(0.32, '#23252a');
      bevelGrad.addColorStop(0.68, '#14161a');
      bevelGrad.addColorStop(1, '#585c65');
      ctx.beginPath();
      ctx.arc(cx, cy, outerR - 14, 0, Math.PI * 2);
      ctx.fillStyle = bevelGrad;
      ctx.fill();

      // Dark stepped housing rim
      ctx.beginPath();
      ctx.arc(cx, cy, ringInnerR + 8, 0, Math.PI * 2);
      ctx.fillStyle = '#0c0d10';
      ctx.fill();

      // Luminous 12 o'clock top hardware index notch
      ctx.save();
      ctx.fillStyle = 'rgba(244, 246, 250, 0.9)';
      ctx.shadowColor = 'rgba(255, 255, 255, 0.65)';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.roundRect(cx - 2.2, cy - outerR + 18, 4.4, 15, 2.2);
      ctx.fill();
      ctx.restore();

      // 2. Recessed Circular OLED Glass Face
      const faceR = ringInnerR - 6;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, faceR, 0, Math.PI * 2);
      ctx.clip();

      // Deep OLED black base
      ctx.fillStyle = '#08090c';
      ctx.fillRect(cx - faceR, cy - faceR, faceR * 2, faceR * 2);

      const settledAlpha = 1 - activeVal;
      const needleAng = tempToAngle(tempVal) - Math.PI / 2; // canvas radians (0 = right, -PI/2 = top)

      // 2A. SETTLED DUAL-HEMISPHERE GLOW (Ice Blue Left + Warm Amber Right)
      if (settledAlpha > 0.01) {
        // Cool ice-blue left hemisphere glow
        const blueG = ctx.createRadialGradient(cx - faceR * 0.45, cy - faceR * 0.42, 10, cx - faceR * 0.3, cy - faceR * 0.15, faceR * 1.05);
        blueG.addColorStop(0, `rgba(68, 162, 255, ${(0.48 * settledAlpha).toFixed(3)})`);
        blueG.addColorStop(0.42, `rgba(32, 92, 210, ${(0.22 * settledAlpha).toFixed(3)})`);
        blueG.addColorStop(1, 'rgba(10, 20, 48, 0)');
        ctx.fillStyle = blueG;
        ctx.fillRect(cx - faceR, cy - faceR, faceR * 2, faceR * 2);

        // Warm amber-ember right hemisphere glow
        const warmG = ctx.createRadialGradient(cx + faceR * 0.48, cy - faceR * 0.36, 10, cx + faceR * 0.32, cy - faceR * 0.12, faceR * 1.05);
        warmG.addColorStop(0, `rgba(255, 132, 42, ${(0.52 * settledAlpha).toFixed(3)})`);
        warmG.addColorStop(0.45, `rgba(196, 58, 18, ${(0.24 * settledAlpha).toFixed(3)})`);
        warmG.addColorStop(1, 'rgba(48, 12, 4, 0)');
        ctx.fillStyle = warmG;
        ctx.fillRect(cx - faceR, cy - faceR, faceR * 2, faceR * 2);

        // Crisp luminous top dual-tone halo rim stroke (ice-blue left -> warm amber right)
        const rimGrad = ctx.createLinearGradient(cx - faceR, cy - faceR * 0.5, cx + faceR, cy - faceR * 0.5);
        rimGrad.addColorStop(0.08, `rgba(56, 152, 255, 0)`);
        rimGrad.addColorStop(0.28, `rgba(128, 208, 255, ${(0.9 * settledAlpha).toFixed(3)})`);
        rimGrad.addColorStop(0.5, `rgba(218, 212, 204, ${(0.82 * settledAlpha).toFixed(3)})`);
        rimGrad.addColorStop(0.74, `rgba(255, 168, 88, ${(0.92 * settledAlpha).toFixed(3)})`);
        rimGrad.addColorStop(0.94, `rgba(255, 92, 32, 0)`);
        ctx.save();
        ctx.strokeStyle = rimGrad;
        ctx.lineWidth = 5;
        ctx.shadowColor = 'rgba(255, 168, 96, 0.45)';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(cx, cy, faceR - 14, -Math.PI * 0.92, -Math.PI * 0.08);
        ctx.stroke();
        ctx.restore();
      }

      // 2B. ACTIVE DRAG THERMAL EMBER / ICE BLOOM + PRECISION TICKS
      if (activeVal > 0.01) {
        const isCool = tempVal < 69.5;
        const heatIntensity = clamp(Math.abs(tempVal - 69.5) / 10 + 0.42, 0.42, 1);
        const tipX = cx + Math.cos(needleAng) * (faceR - 16);
        const tipY = cy + Math.sin(needleAng) * (faceR - 16);

        // Intense directional thermal bloom pouring inward from the pointer tip
        const bloom = ctx.createRadialGradient(tipX, tipY, 8, tipX, tipY, faceR * 1.48);
        if (isCool) {
          bloom.addColorStop(0, `rgba(186, 236, 255, ${(0.92 * activeVal).toFixed(3)})`);
          bloom.addColorStop(0.24, `rgba(56, 168, 255, ${(0.62 * activeVal * heatIntensity).toFixed(3)})`);
          bloom.addColorStop(0.62, `rgba(18, 62, 168, ${(0.3 * activeVal).toFixed(3)})`);
          bloom.addColorStop(1, 'rgba(6, 12, 28, 0)');
        } else {
          bloom.addColorStop(0, `rgba(255, 240, 196, ${(0.95 * activeVal).toFixed(3)})`);
          bloom.addColorStop(0.18, `rgba(255, 134, 40, ${(0.76 * activeVal * heatIntensity).toFixed(3)})`);
          bloom.addColorStop(0.55, `rgba(188, 42, 12, ${(0.42 * activeVal * heatIntensity).toFixed(3)})`);
          bloom.addColorStop(1, 'rgba(24, 6, 4, 0)');
        }
        ctx.fillStyle = bloom;
        ctx.fillRect(cx - faceR, cy - faceR, faceR * 2, faceR * 2);

        // 56 radial scale ticks along upper 245 deg arc
        const ticks = 56;
        const startA = -Math.PI / 2 - Math.PI * 0.68;
        const endA = -Math.PI / 2 + Math.PI * 0.68;
        for (let i = 0; i <= ticks; i++) {
          const a = lerp(startA, endA, i / ticks);
          const distToNeedle = Math.abs(a - needleAng);
          const proximity = clamp(1 - distToNeedle / 0.55, 0, 1);
          const isMajor = i % 4 === 0;
          const rOut = faceR - 14;
          const rIn = rOut - (isMajor ? 16 : 9);
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
          ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
          ctx.lineWidth = isMajor ? 2.2 : 1.5;
          ctx.strokeStyle = `rgba(255, 255, 255, ${((0.12 + proximity * 0.62) * activeVal).toFixed(3)})`;
          ctx.stroke();
        }

        // 12 o'clock subtle anchor dot
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.75 * activeVal).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy - faceR + 36, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // Glowing white active pointer needle
        ctx.save();
        ctx.strokeStyle = `rgba(255, 255, 255, ${activeVal.toFixed(3)})`;
        ctx.lineWidth = 4.6;
        ctx.lineCap = 'round';
        ctx.shadowColor = isCool ? 'rgba(130, 215, 255, 0.95)' : 'rgba(255, 195, 110, 0.95)';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(needleAng) * (faceR - 50), cy + Math.sin(needleAng) * (faceR - 50));
        ctx.lineTo(cx + Math.cos(needleAng) * (faceR - 12), cy + Math.sin(needleAng) * (faceR - 12));
        ctx.stroke();
        ctx.restore();
      }

      // Inner dark glass vignette & subtle bezel inner shadow
      const innerRim = ctx.createRadialGradient(cx, cy, faceR - 26, cx, cy, faceR);
      innerRim.addColorStop(0, 'rgba(0,0,0,0)');
      innerRim.addColorStop(0.7, 'rgba(0,0,0,0.28)');
      innerRim.addColorStop(1, 'rgba(0,0,0,0.85)');
      ctx.fillStyle = innerRim;
      ctx.fillRect(cx - faceR, cy - faceR, faceR * 2, faceR * 2);

      ctx.restore();

      // Subtle glossy circular ring highlight inside bevel
      ctx.beginPath();
      ctx.arc(cx, cy, faceR + 1, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    let lastTs = performance.now();
    let idleTimer = 0;
    let demoStep = 0;
    const demoTemps = [71, 72, 73, 70, 66, 70];

    function loop(now) {
      const dt = (now - lastTs) / 1000;
      lastTs = now;

      const tVal = tempSpring.step(dt);
      const aVal = activeSpring.step(dt);
      drawThermostat(tVal, aVal);

      if (state.autoDemo && !userTouched && !isDragging) {
        idleTimer += dt;
        if (idleTimer > 2.6) {
          idleTimer = 0;
          const next = demoTemps[demoStep % demoTemps.length];
          demoStep++;
          bezelRotation += (next - targetTemp) * 0.14;
          activateDial(next, false);
        }
      }
      requestAnimationFrame(loop);
    }

    drawThermostat(70, 0);
    requestAnimationFrame(loop);
  }

  /* ========================================================================
     04. PULL TO CORRECT (ELASTIC SPELLCHECK + IMESSAGE WAVEFRONT SEND)
     ======================================================================== */
  function initPullToCorrect() {
    const threadEl = document.getElementById('correctThread');
    const pillBody = document.getElementById('correctPillBody');
    const clipPath = document.getElementById('correctClipPath');
    const redString = document.getElementById('correctRedString');
    const blueWave = document.getElementById('correctBlueWave');
    const textWhite = document.getElementById('correctTextWhite');
    const pullHandle = document.getElementById('correctPullHandle');
    const charsDark = document.getElementById('ctCharsDark');
    const charsWhite = document.getElementById('ctCharsWhite');
    const prefixDark = document.getElementById('ctPrefixDark');
    const prefixWhite = document.getElementById('ctPrefixWhite');
    const suffixDark = document.getElementById('ctSuffixDark');
    const suffixWhite = document.getElementById('ctSuffixWhite');
    const caretEl = document.getElementById('ctCaret');
    const sendBtn = document.getElementById('correctSendBtn');
    const hintEl = document.getElementById('correctHint');
    const btnAuto = document.getElementById('btnCorrectAuto');

    const PHRASES = [
      { pre: 'Watch\u00A0', typo: 'thsi', fixed: 'this', suf: '...' },
      { pre: 'Feels\u00A0', typo: 'smoth', fixed: 'smooth', suf: '!' },
      { pre: 'Pure\u00A0', typo: 'mgic', fixed: 'magic', suf: '...' },
      { pre: 'Ship\u00A0', typo: 'tonite', fixed: 'tonight', suf: '' },
    ];
    let phraseIdx = 0;
    let isFixed = false;
    let isSweeping = false;
    let isDragging = false;
    let dragStartY = 0;
    let dragStartX = 0;
    let userTouched = false;

    const pullYSpring = new Spring(0, 460, 14);
    const pullXSpring = new Spring(0, 320, 18);
    let currentWordSpans = [];

    // SVG pill geometry (viewBox 420 x 190, pill centered at y=70, height=76, x=24..396)
    const PX0 = 24;
    const PX1 = 396;
    const PY_TOP = 32;
    const PY_BOT = 108;
    const PR = 38;

    function loadPhrase(idx) {
      const p = PHRASES[idx % PHRASES.length];
      isFixed = false;
      isSweeping = false;
      prefixDark.textContent = p.pre;
      prefixWhite.textContent = p.pre;
      suffixDark.textContent = p.suf;
      suffixWhite.textContent = p.suf;
      renderWordChars(p.typo);
      pullHandle.classList.remove('is-fixed');
      pullHandle.setAttribute('aria-label', `Typo ${p.typo}. Drag downward or press Enter to elastic snap-correct to ${p.fixed}.`);
      sendBtn.classList.remove('is-ready', 'is-sweeping');
      caretEl.style.opacity = '1';
      blueWave.setAttribute('r', '0');
      textWhite.style.clipPath = 'circle(0px at 306px 23px)';
      hintEl.textContent = `Grab & pull the red underline under “${p.typo}” downward, then hit ↑`;
    }

    function renderWordChars(word) {
      charsDark.innerHTML = '';
      charsWhite.textContent = word;
      currentWordSpans = Array.from(word).map((ch) => {
        const s = document.createElement('span');
        s.className = 'ct-char';
        s.textContent = ch;
        charsDark.appendChild(s);
        return s;
      });
    }

    // Compute typo anchor center in SVG coordinate space (420x190)
    function getTypoAnchorSvg() {
      const wrapRect = pullHandle.closest('.correct-composer-wrap').getBoundingClientRect();
      const handleRect = pullHandle.getBoundingClientRect();
      if (wrapRect.width < 10) return { x0: 158, x1: 230, cx: 194 };
      const scaleX = 420 / wrapRect.width;
      const x0 = (handleRect.left - wrapRect.left) * scaleX + 2;
      const x1 = (handleRect.right - wrapRect.left) * scaleX - 2;
      return { x0: clamp(x0, 95, 290), x1: clamp(x1, 130, 325), cx: (x0 + x1) * 0.5 };
    }

    // Build smooth organically deforming silicone pill SVG path
    function buildDeformedPillPath(py, px) {
      const anchor = getTypoAnchorSvg();
      const cx = clamp(anchor.cx + px * 0.45, 110, 300);

      // Sample top edge & bottom edge with smooth Gaussian bell displacement
      const steps = 28;
      const startX = PX0 + PR;
      const endX = PX1 - PR;
      const sigmaBot = 48;
      const sigmaTop = 76;

      // Top edge (left -> right): subtle empathetic downward dip (0.16x)
      let d = `M ${startX.toFixed(1)} ${PY_TOP}`;
      for (let i = 1; i <= steps; i++) {
        const x = lerp(startX, endX, i / steps);
        const g = Math.exp(-Math.pow((x - cx) / sigmaTop, 2));
        const y = PY_TOP + py * 0.14 * g;
        d += ` L ${x.toFixed(1)} ${y.toFixed(2)}`;
      }
      // Right semicircle arc
      d += ` A ${PR} ${PR} 0 0 1 ${endX.toFixed(1)} ${PY_BOT}`;

      // Bottom edge (right -> left): generous soft silicone stretch (0.82x)
      for (let i = steps - 1; i >= 0; i--) {
        const x = lerp(startX, endX, i / steps);
        const g = Math.exp(-Math.pow((x - cx) / sigmaBot, 2));
        const y = PY_BOT + py * 0.84 * g;
        d += ` L ${x.toFixed(1)} ${y.toFixed(2)}`;
      }
      // Left semicircle arc
      d += ` A ${PR} ${PR} 0 0 1 ${startX.toFixed(1)} ${PY_TOP} Z`;
      return { d, anchor, cx };
    }

    function updateElasticVisuals(py, px) {
      const { d, anchor, cx } = buildDeformedPillPath(py, px);
      pillBody.setAttribute('d', d);
      clipPath.setAttribute('d', d);

      // Elastic red spellcheck bowstring directly under typo
      if (!isFixed) {
        const baseY = 90;
        const ctrlY = baseY + py * 1.38;
        const ctrlX = cx + px * 0.55;
        redString.setAttribute('d', `M ${anchor.x0.toFixed(1)} ${baseY} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${anchor.x1.toFixed(1)} ${baseY}`);
        redString.setAttribute('opacity', '1');
      } else {
        redString.setAttribute('opacity', '0');
      }

      // Per-character parabolic arc follow & tangential tilt (matching Matteo's clip!)
      const n = currentWordSpans.length;
      currentWordSpans.forEach((span, i) => {
        const u = n > 1 ? i / (n - 1) : 0.5; // 0..1 across word
        const bell = Math.sin(u * Math.PI); // 0 at ends, 1 at center
        const charDy = py * (0.34 + 0.44 * bell);
        const charDx = px * 0.22 * (0.4 + 0.6 * bell);
        const tilt = (u - 0.5) * -py * 0.45;
        span.style.transform = `translate3d(${charDx.toFixed(2)}px, ${charDy.toFixed(2)}px, 0) rotate(${tilt.toFixed(2)}deg)`;
      });
    }

    function snapCorrect() {
      if (isFixed) return;
      const p = PHRASES[phraseIdx % PHRASES.length];
      isFixed = true;
      pullHandle.classList.add('is-fixed');
      renderWordChars(p.fixed);
      // Launch crisp upward spring overshoot!
      pullYSpring.v = -620;
      pullYSpring.target = 0;
      pullXSpring.target = 0;
      sendBtn.classList.add('is-ready');
      hintEl.textContent = `Corrected to “${p.fixed}”! Click ↑ to send with blue wavefront sweep`;
      SoundFX.snap();
      announce(`Autocorrected ${p.typo} to ${p.fixed}`);
    }

    function triggerSendSweep() {
      if (isSweeping) return;
      if (!isFixed) {
        snapCorrect();
        setTimeout(() => triggerSendSweep(), 380);
        return;
      }
      isSweeping = true;
      caretEl.style.opacity = '0';
      sendBtn.classList.add('is-sweeping');
      SoundFX.pop(1.25);

      const p = PHRASES[phraseIdx % PHRASES.length];
      const fullMessage = `${p.pre.replace(/\u00A0/g, ' ')}${p.fixed}${p.suf}`;
      const start = performance.now();
      const dur = state.reducedMotion ? 180 : 540;

      // Sync SVG blue circle & HTML white-text clip-path pixel-for-pixel!
      function stepSweep(now) {
        const t = easeInOutCubic((now - start) / dur);
        const svgR = t * 410;
        blueWave.setAttribute('r', svgR.toFixed(1));

        // Text row sits at left:52, top:47 in 420px wrap; send button center is at (358, 70) -> relative (306, 23)
        const wrapW = pullHandle.closest('.correct-composer-wrap').getBoundingClientRect().width || 420;
        const scale = wrapW / 420;
        const cssR = svgR * scale;
        const cxCss = (358 - 52) * scale;
        const cyCss = (70 - 47) * scale;
        textWhite.style.clipPath = `circle(${cssR.toFixed(1)}px at ${cxCss.toFixed(1)}px ${cyCss.toFixed(1)}px)`;

        if (t < 1) {
          requestAnimationFrame(stepSweep);
        } else {
          // Launch outgoing blue iMessage bubble into thread above
          const bubble = document.createElement('div');
          bubble.className = 'sent-bubble';
          bubble.textContent = fullMessage;
          threadEl.appendChild(bubble);
          while (threadEl.children.length > 2) {
            threadEl.firstElementChild.remove();
          }
          announce(`Sent message: ${fullMessage}`);

          // Reset composer for next typo after short beat
          setTimeout(() => {
            phraseIdx = (phraseIdx + 1) % PHRASES.length;
            loadPhrase(phraseIdx);
          }, 680);
        }
      }
      requestAnimationFrame(stepSweep);
    }

    // Pointer capture slingshot drag on typo
    pullHandle.addEventListener('pointerdown', (e) => {
      if (isFixed || isSweeping || e.button !== 0) return;
      userTouched = true;
      isDragging = true;
      dragStartY = e.clientY;
      dragStartX = e.clientX;
      pullHandle.classList.add('is-dragging');
      pullHandle.setPointerCapture(e.pointerId);
    });

    pullHandle.addEventListener('pointermove', (e) => {
      if (!isDragging || !pullHandle.hasPointerCapture(e.pointerId)) return;
      const rawDy = Math.max(0, e.clientY - dragStartY);
      // Elastic rubber resistance curve
      const easedDy = 64 * (1 - Math.exp(-rawDy / 72));
      const easedDx = clamp((e.clientX - dragStartX) * 0.35, -28, 28);
      pullYSpring.x = easedDy;
      pullYSpring.target = easedDy;
      pullYSpring.v = 0;
      pullXSpring.x = easedDx;
      pullXSpring.target = easedDx;
      pullXSpring.v = 0;
    });

    function releasePull() {
      if (!isDragging) return;
      isDragging = false;
      pullHandle.classList.remove('is-dragging');
      if (pullYSpring.x > 22) {
        snapCorrect();
      } else if (pullYSpring.x < 4) {
        // Single-click accessibility fallback: auto-play pull & snap!
        runAutoPull(false);
      } else {
        pullYSpring.target = 0;
        pullXSpring.target = 0;
      }
    }
    pullHandle.addEventListener('pointerup', releasePull);
    pullHandle.addEventListener('lostpointercapture', releasePull);

    pullHandle.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        userTouched = true;
        runAutoPull(false);
      }
    });

    sendBtn.addEventListener('click', () => {
      userTouched = true;
      triggerSendSweep();
    });

    function runAutoPull(alsoSend = true) {
      if (isSweeping) return;
      if (isFixed) {
        if (alsoSend) triggerSendSweep();
        return;
      }
      const start = performance.now();
      const pullDur = state.reducedMotion ? 80 : 520;
      function animPull(now) {
        const t = clamp((now - start) / pullDur, 0, 1);
        const dy = easeOutCubic(t) * 46;
        pullYSpring.x = dy;
        pullYSpring.target = dy;
        if (t < 1) {
          requestAnimationFrame(animPull);
        } else {
          snapCorrect();
          if (alsoSend) {
            setTimeout(() => triggerSendSweep(), 620);
          }
        }
      }
      requestAnimationFrame(animPull);
    }

    btnAuto.addEventListener('click', () => {
      userTouched = true;
      runAutoPull(true);
    });

    loadPhrase(0);

    let lastTs = performance.now();
    let idleTimer = 0;
    function loop(now) {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      if (!isDragging) {
        pullYSpring.step(dt);
        pullXSpring.step(dt);
      }
      updateElasticVisuals(pullYSpring.x, pullXSpring.x);

      if (state.autoDemo && !userTouched && !isDragging && !isSweeping) {
        idleTimer += dt;
        if (idleTimer > 4.2) {
          idleTimer = 0;
          runAutoPull(true);
        }
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* ========================================================================
     05. SHOPPING LIST THAT PACKS A 3D CANVAS TOTE BAG
     ======================================================================== */
  function initGroceryTote() {
    const cardEl = document.getElementById('groceryCard');
    const listEl = document.getElementById('groceryList');
    const countEl = document.getElementById('groceryCount');
    const ringFill = document.getElementById('groceryRingFill');
    const pillBtn = document.getElementById('groceryPillBtn');
    const gpLabel = document.getElementById('gpLabel');
    const chamber = document.getElementById('toteItemsChamber');
    const bagWrap = document.getElementById('toteBagWrap');
    const bagShadow = document.getElementById('toteGroundShadow');
    const hintEl = document.getElementById('toteHint');
    const btnCycle = document.getElementById('btnToteCycle');

    const RING_CIRC = 2 * Math.PI * 9;

    // 5 richly shaded custom 3D-style SVG illustrations matching Matteo's exact tote layout
    const ITEMS = [
      {
        id: 'tulips',
        name: 'Tulips',
        x: 42,
        y: -26,
        rot: 10,
        z: 3,
        w: 76,
        h: 108,
        svg: `<svg viewBox="0 0 80 112" fill="none">
          <path d="M38 106 C38 78, 30 62, 22 44" stroke="#2d7a45" stroke-width="4" stroke-linecap="round"/>
          <path d="M40 106 C42 78, 46 58, 48 34" stroke="#236638" stroke-width="4.2" stroke-linecap="round"/>
          <path d="M42 106 C48 80, 56 64, 64 46" stroke="#2d7a45" stroke-width="3.8" stroke-linecap="round"/>
          <path d="M36 96 C22 86, 14 70, 14 54 C24 62, 32 74, 38 92Z" fill="#328a4e"/>
          <path d="M44 98 C58 88, 68 72, 72 54 C60 64, 52 76, 44 94Z" fill="#27733f"/>
          <ellipse cx="22" cy="36" rx="10" ry="14" transform="rotate(-14 22 36)" fill="#e84366"/>
          <ellipse cx="25" cy="35" rx="7" ry="12" transform="rotate(-8 25 35)" fill="#ff7392"/>
          <ellipse cx="48" cy="24" rx="11" ry="15" transform="rotate(6 48 24)" fill="#dc3156"/>
          <ellipse cx="46" cy="23" rx="7" ry="13" transform="rotate(2 46 23)" fill="#ff6687"/>
          <ellipse cx="64" cy="39" rx="9.5" ry="13.5" transform="rotate(18 64 39)" fill="#e63e62"/>
          <ellipse cx="61" cy="38" rx="6" ry="11" transform="rotate(14 61 38)" fill="#ff819d"/>
          <ellipse cx="36" cy="44" rx="9" ry="12" transform="rotate(-4 36 44)" fill="#f05478"/>
        </svg>`,
      },
      {
        id: 'baguette',
        name: 'Baguette',
        x: -44,
        y: -26,
        rot: -13,
        z: 2,
        w: 44,
        h: 112,
        svg: `<svg viewBox="0 0 46 116" fill="none">
          <defs>
            <linearGradient id="bagGrad" x1="0" y1="0" x2="1" y2="0.2">
              <stop offset="0%" stop-color="#e3a657"/>
              <stop offset="52%" stop-color="#c97d2e"/>
              <stop offset="100%" stop-color="#9a561a"/>
            </linearGradient>
          </defs>
          <rect x="8" y="4" width="30" height="106" rx="15" fill="url(#bagGrad)"/>
          <path d="M13 20 Q23 26 32 18" stroke="#f7cf92" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M13 42 Q23 48 33 40" stroke="#f7cf92" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M13 64 Q23 70 33 62" stroke="#f7cf92" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M14 86 Q23 92 32 84" stroke="#f7cf92" stroke-width="3" stroke-linecap="round"/>
          <path d="M14 14 C12 36, 12 72, 14 96" stroke="rgba(255,244,218,0.3)" stroke-width="3" stroke-linecap="round"/>
        </svg>`,
      },
      {
        id: 'orange',
        name: 'Orange',
        x: 34,
        y: 42,
        rot: 8,
        z: 5,
        w: 58,
        h: 58,
        svg: `<svg viewBox="0 0 64 64" fill="none">
          <defs>
            <radialGradient id="oraGrad" cx="36%" cy="30%" r="68%">
              <stop offset="0%" stop-color="#ffb84d"/>
              <stop offset="48%" stop-color="#ef7d1a"/>
              <stop offset="100%" stop-color="#b84a08"/>
            </radialGradient>
          </defs>
          <circle cx="32" cy="34" r="25" fill="url(#oraGrad)"/>
          <ellipse cx="24" cy="24" rx="7" ry="4.5" transform="rotate(-24 24 24)" fill="rgba(255,244,214,0.42)"/>
          <circle cx="32" cy="11" r="3" fill="#467a32"/>
          <circle cx="42" cy="36" r="1" fill="rgba(140,46,0,0.35)"/>
          <circle cx="38" cy="43" r="1" fill="rgba(140,46,0,0.35)"/>
          <circle cx="46" cy="41" r="1" fill="rgba(140,46,0,0.35)"/>
        </svg>`,
      },
      {
        id: 'milk',
        name: 'Milk',
        x: 0,
        y: -2,
        rot: 0,
        z: 3,
        w: 58,
        h: 96,
        svg: `<svg viewBox="0 0 64 104" fill="none">
          <defs>
            <linearGradient id="milkFront" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#cde4f8"/>
              <stop offset="100%" stop-color="#98c1e6"/>
            </linearGradient>
          </defs>
          <polygon points="10,30 32,12 54,30" fill="#dcecfb"/>
          <rect x="18" y="8" width="28" height="7" rx="2" fill="#b4d4f0"/>
          <rect x="10" y="30" width="44" height="66" rx="4" fill="url(#milkFront)"/>
          <polygon points="44,30 54,30 54,96 44,96" fill="rgba(48,92,138,0.16)"/>
          <rect x="10" y="42" width="44" height="14" fill="rgba(255,255,255,0.42)"/>
          <text x="27" y="53" text-anchor="middle" fill="#2c537a" font-size="11" font-weight="700" font-family="Inter, sans-serif">Milk</text>
          <path d="M18 70 Q27 65 36 70 Q27 78 18 70Z" fill="rgba(255,255,255,0.48)"/>
        </svg>`,
      },
      {
        id: 'avocado',
        name: 'Avocado',
        x: -36,
        y: 38,
        rot: -18,
        z: 5,
        w: 50,
        h: 64,
        svg: `<svg viewBox="0 0 56 72" fill="none">
          <path d="M28 5 C17 5, 8 24, 8 44 C8 58, 17 67, 28 67 C39 67, 48 58, 48 44 C48 24, 39 5, 28 5Z" fill="#2a4f23"/>
          <path d="M28 9 C19 9, 12 26, 12 44 C12 56, 19 63, 28 63 C37 63, 44 56, 44 44 C44 26, 37 9, 28 9Z" fill="#b8d968"/>
          <path d="M28 14 C21 14, 16 28, 16 44 C16 53, 21 59, 28 59 C35 59, 40 53, 40 44 C40 28, 35 14, 28 14Z" fill="#dceea0"/>
          <radialGradient id="pitGrad" cx="35%" cy="32%" r="65%">
            <stop offset="0%" stop-color="#a86d42"/>
            <stop offset="60%" stop-color="#6e3d1e"/>
            <stop offset="100%" stop-color="#45220d"/>
          </radialGradient>
          <ellipse cx="28" cy="45" rx="9.5" ry="11.5" fill="url(#pitGrad)"/>
          <ellipse cx="25" cy="41" rx="2.5" ry="3.5" fill="rgba(255,236,214,0.34)"/>
        </svg>`,
      },
    ];

    const packedOrder = [];
    const rowMap = new Map();
    const itemNodeMap = new Map();
    let isUnpacking = false;
    let userTouched = false;
    let morphTimers = [];

    function scopeSvgIds(svgStr, suffix) {
      return svgStr
        .replace(/id="(bagGrad|oraGrad|milkFront|pitGrad)"/g, `id="$1-${suffix}"`)
        .replace(/url\(#(bagGrad|oraGrad|milkFront|pitGrad)\)/g, `url(#$1-${suffix})`);
    }

    // Build rows & 3D tote items
    ITEMS.forEach((item) => {
      // Checklist row
      const li = document.createElement('li');
      li.className = 'grocery-row';
      li.innerHTML = `
        <button class="grocery-row-btn" type="button" aria-label="Pack ${item.name} into tote bag">
          <span class="gr-left">
            <span class="gr-check" aria-hidden="true">
              <svg viewBox="0 0 12 12" fill="none"><path d="M2.5 6.3L5 8.8L9.6 3.5" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </span>
            <span class="gr-name">${item.name}</span>
          </span>
          <span class="gr-thumb" aria-hidden="true">${scopeSvgIds(item.svg, 'thumb')}</span>
        </button>
      `;
      li.querySelector('button').addEventListener('click', () => {
        userTouched = true;
        packItem(item.id);
      });
      listEl.appendChild(li);
      rowMap.set(item.id, li);

      // 3D Tote item inside bag chamber
      const node = document.createElement('div');
      node.className = 'tote-item-3d';
      node.style.width = `${item.w}px`;
      node.style.height = `${item.h}px`;
      node.style.zIndex = String(item.z);
      node.style.marginLeft = `${-item.w / 2}px`;
      node.style.marginTop = `${-item.h / 2}px`;
      node.innerHTML = scopeSvgIds(item.svg, 'bag');
      chamber.appendChild(node);
      itemNodeMap.set(item.id, node);
    });

    function clearMorphTimers() {
      morphTimers.forEach((t) => clearTimeout(t));
      morphTimers = [];
    }

    function updateProgress() {
      const count = packedOrder.length;
      countEl.textContent = `${count}/${ITEMS.length}`;
      ringFill.style.strokeDashoffset = String(RING_CIRC * (1 - count / ITEMS.length));
    }

    function pulseBagImpact() {
      if (state.reducedMotion) return;
      bagWrap.animate(
        [
          { transform: 'translateY(0) scaleX(1) scaleY(1)' },
          { transform: 'translateY(6px) scaleX(1.045) scaleY(0.94)' },
          { transform: 'translateY(-2px) scaleX(0.985) scaleY(1.02)' },
          { transform: 'translateY(0) scaleX(1) scaleY(1)' },
        ],
        { duration: 420, easing: 'cubic-bezier(0.22, 1.2, 0.36, 1)' }
      );
      bagShadow.animate(
        [
          { transform: 'translateX(-50%) scale(1)', opacity: 1 },
          { transform: 'translateX(-50%) scale(1.12)', opacity: 0.72 },
          { transform: 'translateX(-50%) scale(1)', opacity: 1 },
        ],
        { duration: 420, easing: 'ease-out' }
      );
    }

    function packItem(id) {
      if (isUnpacking || packedOrder.includes(id)) return;
      const item = ITEMS.find((it) => it.id === id);
      const row = rowMap.get(id);
      const node = itemNodeMap.get(id);
      if (!item || !row || !node) return;

      packedOrder.push(id);
      row.classList.add('is-checking');
      SoundFX.pop(0.95 + packedOrder.length * 0.08);

      setTimeout(() => {
        row.classList.add('is-packed');
        updateProgress();
      }, 160);

      // Drop 3D object into tote with realistic gravity arc & landing bounce
      node.style.opacity = '1';
      if (state.reducedMotion) {
        node.style.transform = `translate3d(${item.x}px, ${item.y}px, 0) rotate(${item.rot}deg)`;
      } else {
        const anim = node.animate(
          [
            { opacity: 0, transform: `translate3d(${item.x * 0.35}px, ${item.y - 125}px, 0) rotate(${item.rot - 16}deg) scale(0.74)` },
            { opacity: 1, transform: `translate3d(${item.x}px, ${item.y + 9}px, 0) rotate(${item.rot + 5}deg) scale(1.04)`, offset: 0.68 },
            { opacity: 1, transform: `translate3d(${item.x}px, ${item.y - 5}px, 0) rotate(${item.rot - 2}deg) scale(0.98)`, offset: 0.85 },
            { opacity: 1, transform: `translate3d(${item.x}px, ${item.y}px, 0) rotate(${item.rot}deg) scale(1)` },
          ],
          { duration: 540, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
        );
        anim.onfinish = () => {
          node.style.transform = `translate3d(${item.x}px, ${item.y}px, 0) rotate(${item.rot}deg)`;
          anim.cancel();
        };
      }

      setTimeout(() => {
        pulseBagImpact();
        SoundFX.thud();
      }, 270);

      // All 5 packed -> morph card smoothly to pill-dot -> All packed -> Unpack!
      if (packedOrder.length === ITEMS.length) {
        clearMorphTimers();
        hintEl.textContent = 'All 5 groceries packed! Click Unpack to pop them back out';
        announce('All 5 groceries packed into tote bag');
        morphTimers.push(
          setTimeout(() => {
            cardEl.dataset.state = 'pill-dot';
          }, 420),
          setTimeout(() => {
            cardEl.dataset.state = 'all-packed';
            gpLabel.textContent = 'All packed';
            SoundFX.chime();
          }, 760),
          setTimeout(() => {
            cardEl.dataset.state = 'unpack';
            gpLabel.textContent = 'Unpack';
          }, 1900)
        );
      }
    }

    function unpackAll() {
      if (isUnpacking || packedOrder.length === 0) return;
      isUnpacking = true;
      clearMorphTimers();
      cardEl.dataset.state = 'pill-dot';
      hintEl.textContent = 'Unpacking groceries in reverse…';

      const reverseIds = [...packedOrder].reverse();
      reverseIds.forEach((id, idx) => {
        setTimeout(() => {
          const item = ITEMS.find((it) => it.id === id);
          const node = itemNodeMap.get(id);
          const row = rowMap.get(id);
          if (idx === 0) cardEl.dataset.state = 'list';

          // Pop 3D item upward out of tote
          if (state.reducedMotion) {
            node.style.opacity = '0';
          } else {
            const anim = node.animate(
              [
                { opacity: 1, transform: `translate3d(${item.x}px, ${item.y}px, 0) rotate(${item.rot}deg) scale(1)` },
                { opacity: 1, transform: `translate3d(${item.x * 0.5}px, ${item.y - 82}px, 0) rotate(${item.rot - 14}deg) scale(0.92)`, offset: 0.55 },
                { opacity: 0, transform: `translate3d(${item.x * 0.25}px, ${item.y - 120}px, 0) rotate(${item.rot - 22}deg) scale(0.62)` },
              ],
              { duration: 420, easing: 'cubic-bezier(0.32, 0, 0.2, 1)', fill: 'forwards' }
            );
            anim.onfinish = () => {
              node.style.opacity = '0';
              anim.cancel();
            };
          }

          SoundFX.pop(1.25 - idx * 0.08);
          packedOrder.pop();
          updateProgress();
          row.classList.remove('is-packed', 'is-checking');

          if (idx === reverseIds.length - 1) {
            setTimeout(() => {
              isUnpacking = false;
              hintEl.textContent = 'Tick items to drop them into the woven tote';
              announce('Tote bag unpacked');
            }, 340);
          }
        }, 200 + idx * 210);
      });
    }

    pillBtn.addEventListener('click', () => {
      userTouched = true;
      unpackAll();
    });

    btnCycle.addEventListener('click', () => {
      userTouched = true;
      if (packedOrder.length === ITEMS.length) {
        unpackAll();
      } else {
        const remaining = [...ITEMS].reverse().filter((it) => !packedOrder.includes(it.id));
        remaining.forEach((it, idx) => {
          setTimeout(() => packItem(it.id), idx * 360);
        });
      }
    });

    updateProgress();

    // Gentle idle choreography (packs bottom->top like Matteo's video, pauses, then unpacks)
    function runIdleCycle() {
      if (!state.autoDemo || userTouched || isUnpacking) return;
      if (packedOrder.length === 0) {
        const order = ['avocado', 'milk', 'orange', 'baguette', 'tulips'];
        order.forEach((id, idx) => {
          setTimeout(() => {
            if (!userTouched && state.autoDemo) packItem(id);
          }, idx * 540);
        });
      } else if (packedOrder.length === ITEMS.length) {
        unpackAll();
      }
    }
    setTimeout(runIdleCycle, 1200);
    setInterval(runIdleCycle, 6500);
  }

  /* ========================================================================
     06. LIQUID MERGE & SPLIT MESSAGE BUBBLES (SVG METABALL GOO)
     ======================================================================== */
  function initLiquidBubbles() {
    const gooGroup = document.getElementById('bubblesGooGroup');
    const textLayer = document.getElementById('bubblesTextLayer');
    const badgeEl = document.getElementById('unreadBadge');
    const hitBtn = document.getElementById('bubblesToggleBtn');
    const hintEl = document.getElementById('bubblesHint');
    const btnReplay = document.getElementById('btnBubblesReplay');

    const WORDS = ['omg', 'ok', 'so', 'you', "won't", 'believe', 'this'];
    const SVG_W = 360;
    const SVG_H = 180;
    const BUBBLE_H = 38;

    // Exact measured widths for clean pill proportions in 360x180 arena
    const wordWidths = [58, 46, 44, 52, 64, 76, 52];
    const mergedPositions = [];
    {
      // Compact merged single sentence pill: "omg ok so you won't believe this"
      const compactWidths = [41, 27, 25, 34, 46, 58, 36];
      let cursor = 16;
      for (let i = 0; i < WORDS.length; i++) {
        mergedPositions.push({ x: cursor, y: 71, w: compactWidths[i] + 18 });
        cursor += compactWidths[i];
      }
    }

    // Matteo's exact 2-row staggered 7-drop burst layout (matching step_25_shot_1_bubbles_kf_split_72.png)
    const splitPositions = [
      { x: 14, y: 94, w: wordWidths[0] },   // omg (bottom-1)
      { x: 48, y: 44, w: wordWidths[1] },   // ok (top-1)
      { x: 82, y: 96, w: wordWidths[2] },   // so (bottom-2)
      { x: 108, y: 44, w: wordWidths[3] },  // you (top-2)
      { x: 138, y: 96, w: wordWidths[4] },  // won't (bottom-3)
      { x: 174, y: 44, w: wordWidths[5] },  // believe (top-3)
      { x: 220, y: 94, w: wordWidths[6] },  // this (bottom-4)
    ];

    // Stacked initial arrival positions for omg / ok / so
    const arrivalPositions = [
      { x: 16, y: 34, w: 62 },
      { x: 16, y: 74, w: 50 },
      { x: 16, y: 114, w: 48 },
    ];

    const bubbles = WORDS.map((word, idx) => {
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('rx', '19');
      rect.setAttribute('ry', '19');
      rect.setAttribute('height', String(BUBBLE_H));
      rect.setAttribute('fill', '#f6f7f9');
      gooGroup.appendChild(rect);

      const textNode = document.createElement('span');
      textNode.className = 'bubble-word-node';
      textNode.textContent = word;
      textLayer.appendChild(textNode);

      return {
        idx,
        word,
        rect,
        textNode,
        visible: false,
        x: new Spring(16, 175, 19),
        y: new Spring(71, 175, 19),
        w: new Spring(wordWidths[idx], 175, 19),
        scale: new Spring(0, 210, 20),
      };
    });

    // Optional inline typing dots pill shown briefly after first 3 merge
    const typingRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    typingRect.setAttribute('rx', '19');
    typingRect.setAttribute('ry', '19');
    typingRect.setAttribute('height', String(BUBBLE_H));
    typingRect.setAttribute('fill', '#f6f7f9');
    gooGroup.appendChild(typingRect);

    const typingNode = document.createElement('span');
    typingNode.className = 'bubble-word-node';
    typingNode.innerHTML = '<span class="typing-dots"><i></i><i></i><i></i></span>';
    textLayer.appendChild(typingNode);

    const typingX = new Spring(120, 180, 20);
    const typingScale = new Spring(0, 210, 20);

    let mode = 'merged'; // 'flood' | 'merged' | 'split'
    let timers = [];
    let userTouched = false;

    function clearTimers() {
      timers.forEach((t) => clearTimeout(t));
      timers = [];
    }

    function setBadge(val) {
      badgeEl.textContent = String(val);
      badgeEl.classList.remove('is-bump');
      void badgeEl.offsetWidth;
      badgeEl.classList.add('is-bump');
      setTimeout(() => badgeEl.classList.remove('is-bump'), 280);
    }

    function showMergedAll() {
      mode = 'merged';
      typingScale.target = 0;
      bubbles.forEach((b, i) => {
        b.visible = true;
        b.scale.target = 1;
        b.x.target = mergedPositions[i].x;
        b.y.target = mergedPositions[i].y;
        b.w.target = mergedPositions[i].w;
      });
      setBadge(1);
      hintEl.textContent = 'Merged into 1 bubble · Click to burst into 7 liquid drops';
    }

    function showSplitAll() {
      mode = 'split';
      typingScale.target = 0;
      bubbles.forEach((b, i) => {
        b.visible = true;
        b.scale.target = 1;
        b.x.target = splitPositions[i].x;
        b.y.target = splitPositions[i].y;
        b.w.target = splitPositions[i].w;
      });
      setBadge(7);
      hintEl.textContent = 'Burst into 7 separate drops · Click to melt back together';
    }

    function runFloodSequence(silent = false) {
      clearTimers();
      mode = 'flood';
      typingScale.target = 0;
      bubbles.forEach((b) => {
        b.visible = false;
        b.scale.x = 0;
        b.scale.target = 0;
      });

      // Step 1: omg, ok, so arrive stacked
      [0, 1, 2].forEach((i) => {
        timers.push(
          setTimeout(() => {
            const b = bubbles[i];
            b.visible = true;
            b.x.x = arrivalPositions[i].x - 10;
            b.y.x = arrivalPositions[i].y;
            b.w.x = arrivalPositions[i].w;
            b.x.target = arrivalPositions[i].x;
            b.y.target = arrivalPositions[i].y;
            b.w.target = arrivalPositions[i].w;
            b.scale.target = 1;
            setBadge(i + 1);
            if (!silent) SoundFX.pop(0.95 + i * 0.1);
          }, i * 360)
        );
      });

      // Step 2: Liquid merge first 3 into "omg ok so •••"
      timers.push(
        setTimeout(() => {
          [0, 1, 2].forEach((i) => {
            bubbles[i].x.target = mergedPositions[i].x;
            bubbles[i].y.target = mergedPositions[i].y;
            bubbles[i].w.target = mergedPositions[i].w;
          });
          typingX.x = 104;
          typingX.target = 108;
          typingScale.target = 1;
          setBadge(1);
        }, 1350)
      );

      // Step 3: Remaining 4 words arrive below-right & melt smoothly into the merged capsule!
      [3, 4, 5, 6].forEach((i, stepIdx) => {
        timers.push(
          setTimeout(() => {
            const b = bubbles[i];
            b.visible = true;
            b.x.x = mergedPositions[i].x + 12;
            b.y.x = 122;
            b.w.x = wordWidths[i];
            b.scale.x = 0.2;
            b.scale.target = 1;
            b.x.target = mergedPositions[i].x;
            b.y.target = 114;
            b.w.target = wordWidths[i];
            typingX.target = mergedPositions[i].x + mergedPositions[i].w - 18;
            if (i === 6) typingScale.target = 0;
            if (!silent) SoundFX.pop(1.05 + stepIdx * 0.06);

            // Absorb into main pill 240ms after landing
            timers.push(
              setTimeout(() => {
                b.y.target = mergedPositions[i].y;
                b.w.target = mergedPositions[i].w;
                if (i === 6) {
                  mode = 'merged';
                  hintEl.textContent = 'Merged into 1 bubble · Click to burst into 7 liquid drops';
                }
              }, 240)
            );
          }, 2150 + stepIdx * 430)
        );
      });
    }

    hitBtn.addEventListener('click', () => {
      userTouched = true;
      clearTimers();
      if (mode === 'split') {
        showMergedAll();
        SoundFX.pop(0.88);
        announce('Merged 7 messages into one liquid bubble');
      } else {
        showSplitAll();
        SoundFX.pop(1.22);
        announce('Burst message into 7 separate bubbles');
      }
    });

    btnReplay.addEventListener('click', () => {
      userTouched = true;
      runFloodSequence(false);
    });

    // Start with the signature arrival flood
    runFloodSequence(true);

    let lastTs = performance.now();
    let idleTimer = 0;
    function loop(now) {
      const dt = (now - lastTs) / 1000;
      lastTs = now;

      const hitRect = hitBtn.getBoundingClientRect();
      const sx = hitRect.width ? hitRect.width / SVG_W : 1;
      const sy = hitRect.height ? hitRect.height / SVG_H : 1;

      bubbles.forEach((b) => {
        const bx = b.x.step(dt);
        const by = b.y.step(dt);
        const bw = b.w.step(dt);
        const bs = clamp(b.scale.step(dt), 0, 1.3);

        if (bs < 0.02) {
          b.rect.setAttribute('opacity', '0');
          b.textNode.style.opacity = '0';
          return;
        }
        const cx = bx + bw * 0.5;
        const cy = by + BUBBLE_H * 0.5;
        const wScaled = bw * bs;
        const hScaled = BUBBLE_H * bs;

        b.rect.setAttribute('opacity', '1');
        b.rect.setAttribute('x', (cx - wScaled * 0.5).toFixed(2));
        b.rect.setAttribute('y', (cy - hScaled * 0.5).toFixed(2));
        b.rect.setAttribute('width', Math.max(1, wScaled).toFixed(2));
        b.rect.setAttribute('height', Math.max(1, hScaled).toFixed(2));

        // Position crisp text overlay identically in CSS space
        b.textNode.style.opacity = String(clamp(bs, 0, 1));
        b.textNode.style.width = `${(bw * sx).toFixed(1)}px`;
        b.textNode.style.height = `${(BUBBLE_H * sy).toFixed(1)}px`;
        b.textNode.style.transform = `translate3d(${(bx * sx).toFixed(2)}px, ${(by * sy).toFixed(2)}px, 0) scale(${bs.toFixed(3)})`;
      });

      // Typing indicator pill
      const tx = typingX.step(dt);
      const ts = clamp(typingScale.step(dt), 0, 1.2);
      if (ts < 0.02) {
        typingRect.setAttribute('opacity', '0');
        typingNode.style.opacity = '0';
      } else {
        const tw = 46 * ts;
        const th = BUBBLE_H * ts;
        typingRect.setAttribute('opacity', '1');
        typingRect.setAttribute('x', (tx + 23 - tw * 0.5).toFixed(2));
        typingRect.setAttribute('y', (71 + BUBBLE_H * 0.5 - th * 0.5).toFixed(2));
        typingRect.setAttribute('width', tw.toFixed(2));
        typingRect.setAttribute('height', th.toFixed(2));
        typingNode.style.opacity = String(clamp(ts, 0, 1));
        typingNode.style.width = `${(46 * sx).toFixed(1)}px`;
        typingNode.style.height = `${(BUBBLE_H * sy).toFixed(1)}px`;
        typingNode.style.transform = `translate3d(${(tx * sx).toFixed(2)}px, ${(71 * sy).toFixed(2)}px, 0)`;
      }

      // Idle choreography alternates merged -> burst -> merged
      if (state.autoDemo && !userTouched && mode !== 'flood') {
        idleTimer += dt;
        if (idleTimer > 3.6) {
          idleTimer = 0;
          if (mode === 'merged') showSplitAll();
          else showMergedAll();
        }
      }

      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* ========================================================================
     07. ELASTIC "DROP FILE TO UPLOAD" PILL (MAGNETIC DOME + TRAVELING BULGE)
     ======================================================================== */
  function initElasticUpload() {
    const stage = document.getElementById('uploadStage');
    const fileCard = document.getElementById('uploadFileCard');
    const pillWrap = document.getElementById('uploadPillWrap');
    const outerPath = document.getElementById('uploadOuterPath');
    const innerClipPath = document.getElementById('uploadInnerClipPath');
    const dashedPath = document.getElementById('uploadDashedPath');
    const innerBase = document.getElementById('uploadInnerBase');
    const divider = document.getElementById('uploadDivider');
    const progressFill = document.getElementById('uploadProgressFill');
    const swallowedDoc = document.getElementById('uploadSwallowedDoc');
    const labelText = document.getElementById('uploadLabelText');
    const pctFloat = document.getElementById('uploadPctFloat');
    const hintEl = document.getElementById('uploadHint');
    const btnDemo = document.getElementById('btnUploadDemo');

    // ViewBox 460 x 156, pill centered at y=78
    const CY = 78;
    const widthSpring = new Spring(344, 240, 22);
    const domeHeightSpring = new Spring(0, 260, 21);
    const domeXSpring = new Spring(118, 220, 22);
    const bulgeAmpSpring = new Spring(0, 260, 22);
    const bulgeXSpring = new Spring(130, 240, 24);

    let phase = 'idle'; // 'idle' | 'hover' | 'uploading' | 'done'
    let fileName = 'Q3-report.pdf';
    let isDragging = false;
    let dragX = 0;
    let dragY = 0;
    let dragStartPointerX = 0;
    let dragStartPointerY = 0;
    let userTouched = false;
    let uploadAnimStart = 0;

    // Build smooth dynamic elastic capsule SVG path with optional magnetic top dome + symmetric traveling swallow bulge
    function buildUploadCapsulePath(halfW, halfH, domeH, domeX, bulgeA, bulgeX) {
      const cx = 230;
      const x0 = cx - halfW;
      const x1 = cx + halfW;
      const r = halfH;
      const leftFlat = x0 + r;
      const rightFlat = x1 - r;
      const topY = CY - halfH;
      const botY = CY + halfH;

      const steps = 42;
      const domeSigma = 30;
      const bulgeSigma = 38;

      function dispTop(x) {
        let dy = 0;
        if (domeH > 0.2) {
          dy -= domeH * Math.exp(-Math.pow((x - domeX) / domeSigma, 2));
        }
        if (bulgeA > 0.2) {
          dy -= bulgeA * Math.exp(-Math.pow((x - bulgeX) / bulgeSigma, 2));
        }
        return dy;
      }

      function dispBot(x) {
        let dy = 0;
        if (bulgeA > 0.2) {
          dy += bulgeA * Math.exp(-Math.pow((x - bulgeX) / bulgeSigma, 2));
        }
        return dy;
      }

      let d = `M ${leftFlat.toFixed(1)} ${(topY + dispTop(leftFlat)).toFixed(2)}`;
      for (let i = 1; i <= steps; i++) {
        const x = lerp(leftFlat, rightFlat, i / steps);
        d += ` L ${x.toFixed(1)} ${(topY + dispTop(x)).toFixed(2)}`;
      }
      // Right smooth rounded cap
      d += ` A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${rightFlat.toFixed(1)} ${(botY + dispBot(rightFlat)).toFixed(2)}`;

      for (let i = steps - 1; i >= 0; i--) {
        const x = lerp(leftFlat, rightFlat, i / steps);
        d += ` L ${x.toFixed(1)} ${(botY + dispBot(x)).toFixed(2)}`;
      }
      // Left smooth rounded cap
      d += ` A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${leftFlat.toFixed(1)} ${(topY + dispTop(leftFlat)).toFixed(2)} Z`;
      return d;
    }

    function setHoverState(active, hoverSvgX = 118, proximity = 1) {
      if (phase === 'uploading' || phase === 'done') return;
      phase = active ? 'hover' : 'idle';
      pillWrap.classList.toggle('is-hover', active);
      domeHeightSpring.target = active ? 25 * clamp(proximity, 0.35, 1) : 0;
      domeXSpring.target = clamp(hoverSvgX, 108, 352);
      innerBase.setAttribute('fill', active ? '#e2f4ea' : '#ebeae6');
      dashedPath.setAttribute('opacity', active ? '1' : '0');
      labelText.textContent = active ? 'Release to upload' : 'Drop file to upload';
    }

    function startUpload(customFileName = 'Q3-report.pdf') {
      if (phase === 'uploading') return;
      fileName = customFileName;
      phase = 'uploading';
      pillWrap.classList.remove('is-hover', 'is-done');
      pillWrap.classList.add('is-uploading');
      fileCard.classList.add('is-swallowed');
      domeHeightSpring.target = 0;
      dashedPath.setAttribute('opacity', '0');
      divider.setAttribute('opacity', '0');
      innerBase.setAttribute('fill', '#eeede9');
      progressFill.setAttribute('opacity', '1');
      swallowedDoc.setAttribute('opacity', '0.94');
      labelText.textContent = fileName;
      pctFloat.classList.add('is-visible');
      pctFloat.classList.remove('is-warm');
      hintEl.textContent = `Uploading ${fileName}… Watch the capsule stretch around the passing file`;
      SoundFX.pop(1.05);
      announce(`Uploading ${fileName}`);

      uploadAnimStart = performance.now();
    }

    function resetUpload() {
      phase = 'idle';
      pillWrap.classList.remove('is-hover', 'is-uploading', 'is-done');
      fileCard.classList.remove('is-swallowed');
      dragX = 0;
      dragY = 0;
      fileCard.style.transform = 'translate3d(0, 0, 0) rotate(-6deg)';
      widthSpring.target = 344;
      domeHeightSpring.target = 0;
      bulgeAmpSpring.target = 0;
      innerBase.setAttribute('fill', '#ebeae6');
      divider.setAttribute('opacity', '1');
      progressFill.setAttribute('opacity', '0');
      progressFill.setAttribute('width', '0');
      swallowedDoc.setAttribute('opacity', '0');
      dashedPath.setAttribute('opacity', '0');
      pctFloat.classList.remove('is-visible', 'is-warm');
      labelText.textContent = 'Drop file to upload';
      hintEl.textContent = 'Drag Q3-report.pdf over the pill (or drop any file from your device)';
    }

    // Pointer-capture drag on simulated Q3-report.pdf card
    fileCard.addEventListener('pointerdown', (e) => {
      if (phase === 'uploading' || e.button !== 0) return;
      if (phase === 'done') resetUpload();
      userTouched = true;
      isDragging = true;
      dragStartPointerX = e.clientX - dragX;
      dragStartPointerY = e.clientY - dragY;
      fileCard.classList.add('is-dragging');
      fileCard.setPointerCapture(e.pointerId);
    });

    fileCard.addEventListener('pointermove', (e) => {
      if (!isDragging || !fileCard.hasPointerCapture(e.pointerId)) return;
      dragX = clamp(e.clientX - dragStartPointerX, -150, 260);
      dragY = clamp(e.clientY - dragStartPointerY, -35, 175);
      fileCard.style.transform = `translate3d(${dragX}px, ${dragY}px, 0) rotate(${clamp(-6 + dragX * 0.04, -14, 14).toFixed(1)}deg) scale(1.04)`;

      // Compute proximity to upload pill in SVG space
      const pillRect = pillWrap.getBoundingClientRect();
      const cardRect = fileCard.getBoundingClientRect();
      const cardCx = cardRect.left + cardRect.width / 2;
      const cardCy = cardRect.top + cardRect.height / 2;
      const distY = Math.abs(cardCy - (pillRect.top + pillRect.height / 2));
      const inX = cardCx > pillRect.left + 20 && cardCx < pillRect.right - 20;

      if (inX && distY < 135) {
        const svgX = ((cardCx - pillRect.left) / pillRect.width) * 460;
        const prox = clamp(1 - distY / 135, 0.35, 1);
        setHoverState(true, svgX, prox);
      } else {
        setHoverState(false);
      }
    });

    function endCardDrag() {
      if (!isDragging) return;
      isDragging = false;
      fileCard.classList.remove('is-dragging');
      if (phase === 'hover') {
        startUpload('Q3-report.pdf');
      } else if (Math.hypot(dragX, dragY) < 6) {
        // Single-click accessibility fallback: run smooth simulated drop!
        runSimulatedDrop(true);
      } else {
        // Spring card back to resting perch
        dragX = 0;
        dragY = 0;
        fileCard.style.transform = 'translate3d(0, 0, 0) rotate(-6deg)';
        setHoverState(false);
      }
    }
    fileCard.addEventListener('pointerup', endCardDrag);
    fileCard.addEventListener('lostpointercapture', endCardDrag);

    fileCard.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        userTouched = true;
        runSimulatedDrop(true);
      }
    });

    pillWrap.addEventListener('click', () => {
      userTouched = true;
      if (phase === 'done') resetUpload();
      else if (phase === 'idle') runSimulatedDrop(true);
    });
    pillWrap.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pillWrap.click();
      }
    });

    // Real OS File Drag-and-Drop support!
    stage.addEventListener('dragover', (e) => {
      e.preventDefault();
      userTouched = true;
      if (phase === 'done') resetUpload();
      const pillRect = pillWrap.getBoundingClientRect();
      const svgX = ((e.clientX - pillRect.left) / Math.max(1, pillRect.width)) * 460;
      setHoverState(true, svgX, 1);
    });
    stage.addEventListener('dragleave', (e) => {
      if (!stage.contains(e.relatedTarget)) setHoverState(false);
    });
    stage.addEventListener('drop', (e) => {
      e.preventDefault();
      userTouched = true;
      const dropped = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      startUpload(dropped ? dropped.name.slice(0, 22) : 'Q3-report.pdf');
    });

    function runSimulatedDrop(fromUser = true) {
      if (fromUser) userTouched = true;
      if (phase === 'uploading') return;
      if (phase === 'done') resetUpload();

      const start = performance.now();
      const approachDur = state.reducedMotion ? 80 : 620;
      function animApproach(now) {
        const t = easeInOutCubic((now - start) / approachDur);
        const curX = lerp(0, 12, t);
        const curY = lerp(0, 62, t);
        fileCard.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) rotate(${lerp(-6, 0, t).toFixed(1)}deg)`;
        if (t > 0.25) {
          setHoverState(true, lerp(116, 134, t), smoothstep(0.25, 0.95, t));
        }
        if (t < 1) {
          requestAnimationFrame(animApproach);
        } else {
          setTimeout(() => startUpload('Q3-report.pdf'), 220);
        }
      }
      requestAnimationFrame(animApproach);
    }

    btnDemo.addEventListener('click', () => runSimulatedDrop(true));

    let lastTs = performance.now();
    let idleTimer = 0;

    function loop(now) {
      const dt = (now - lastTs) / 1000;
      lastTs = now;

      // Drive swallowing pass-through bulge wave during upload
      if (phase === 'uploading') {
        const dur = state.reducedMotion ? 450 : 2150;
        const p = clamp((now - uploadAnimStart) / dur, 0, 1);
        const easedP = easeInOutCubic(p);

        const travelX = lerp(124, 336, easedP);
        // Bulge smoothly enters, holds strong while file passes inside, then eases out at right edge
        const bulgeEnv = Math.sin(clamp(p, 0, 1) * Math.PI);
        bulgeAmpSpring.target = 20 * Math.pow(bulgeEnv, 0.55);
        bulgeXSpring.target = travelX;

        // Move swallowed PDF icon inside capsule
        swallowedDoc.setAttribute('transform', `translate(${travelX.toFixed(1)}, ${CY})`);
        swallowedDoc.setAttribute('opacity', String((0.92 * Math.sin(p * Math.PI * 0.95 + 0.08)).toFixed(2)));

        // Sweep warm progress wash behind the passing file
        progressFill.setAttribute('x', '58');
        progressFill.setAttribute('width', Math.max(0, travelX - 52).toFixed(1));

        // Update floating percentage right above the traveling bulge crest!
        const pct = Math.round(easedP * 100);
        pctFloat.textContent = `${pct}%`;
        pctFloat.classList.toggle('is-warm', pct >= 55);
        const pillRect = pillWrap.getBoundingClientRect();
        const offsetPx = ((travelX - 230) / 460) * (pillRect.width || 460);
        pctFloat.style.transform = `translate(calc(-50% + ${offsetPx.toFixed(1)}px), 0)`;

        if (p >= 1) {
          phase = 'done';
          pillWrap.classList.remove('is-uploading');
          pillWrap.classList.add('is-done');
          bulgeAmpSpring.target = 0;
          widthSpring.target = 186; // compact emerald pill!
          innerBase.setAttribute('fill', '#119c54');
          progressFill.setAttribute('opacity', '0');
          swallowedDoc.setAttribute('opacity', '0');
          pctFloat.classList.remove('is-visible');
          labelText.textContent = 'Uploaded';
          hintEl.textContent = `${fileName} uploaded! Click the green pill to reset & try again`;
          SoundFX.chime();
          announce(`${fileName} uploaded`);
        }
      }

      const wCur = widthSpring.step(dt);
      const dH = Math.max(0, domeHeightSpring.step(dt));
      const dX = domeXSpring.step(dt);
      const bA = Math.max(0, bulgeAmpSpring.step(dt));
      const bX = bulgeXSpring.step(dt);

      const outerD = buildUploadCapsulePath(wCur * 0.5, 42, dH, dX, bA, bX);
      const innerD = buildUploadCapsulePath(wCur * 0.5 - 7, 35, dH * 0.88, dX, bA * 0.88, bX);
      const dashedD = buildUploadCapsulePath(wCur * 0.5 - 2.5, 39.5, dH * 0.96, dX, 0, bX);

      outerPath.setAttribute('d', outerD);
      innerClipPath.setAttribute('d', innerD);
      dashedPath.setAttribute('d', dashedD);

      if (state.autoDemo && !userTouched && !isDragging && phase !== 'uploading') {
        idleTimer += dt;
        if (phase === 'idle' && idleTimer > 3.0) {
          idleTimer = 0;
          runSimulatedDrop(false);
        } else if (phase === 'done' && idleTimer > 2.8) {
          idleTimer = 0;
          resetUpload();
        }
      }

      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
  }

  /* ========================================================================
     BOOT ALL 7 ANIMATION EXHIBITS
     ======================================================================== */
  initEclipseToggle();
  initZipArchive();
  initThermostat();
  initPullToCorrect();
  initGroceryTote();
  initLiquidBubbles();
  initElasticUpload();
})();
