/* ==========================================================================
   Matteo Motion Lab — Extended Pack B (Exhibits 21–32) + Category Filtering
   12 Interactive Micro-Interactions Completing the 32-Animation Studio
   ========================================================================== */

(() => {
  'use strict';

  const MatteoLab = window.MatteoLab;
  if (!MatteoLab) return;

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ========================================================================
     21. HOLD-TO-FILL STREAK RING (STREAKS)
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'streak',
    num: '21',
    shortTitle: 'Streak Ring',
    title: 'Hold-to-Fill Streak Ring',
    tag: 'Press & Hold · Radial Sweep',
    category: 'elastic',
    desc: 'Press and hold the habit orb to sweep the glowing amber streak ring closed. Crossing 100% triggers a spring bounce and rolls the daily streak counter upward.',
    actionLabel: 'Complete habit',
    stageClass: 'stage-streak',
    stageHtml: `
      <button class="streak-btn" id="streakBtn" type="button" aria-label="Press and hold to log daily streak">
        <svg class="streak-svg" viewBox="0 0 196 196" aria-hidden="true">
          <circle cx="98" cy="98" r="88" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="8" />
          <circle id="streakArc" cx="98" cy="98" r="88" fill="none" stroke="#f97316" stroke-width="8" stroke-linecap="round" stroke-dasharray="552.92" stroke-dashoffset="552.92" />
        </svg>
        <span class="streak-num" id="streakNum">14</span>
        <span class="streak-sub" id="streakSub">DAY STREAK</span>
      </button>
      <div class="stage-overlay-bar">
        <span class="stage-chip">Press &amp; hold the circle for 0.8s (or click action button)</span>
      </div>
    `,
    init({ stage, actionBtn, isVisible }) {
      const btn = stage.querySelector('#streakBtn');
      const arc = stage.querySelector('#streakArc');
      const numEl = stage.querySelector('#streakNum');
      const subEl = stage.querySelector('#streakSub');
      const CIRC = 552.92;

      let count = 14;
      let prog = 0;
      let holding = false;
      let completedHold = false;

      function complete() {
        completedHold = true;
        holding = false;
        count++;
        numEl.textContent = String(count);
        subEl.textContent = 'LOGGED ✓';
        btn.classList.remove('is-holding');
        btn.classList.add('is-pop');
        arc.style.stroke = '#22c55e';
        setTimeout(() => {
          btn.classList.remove('is-pop');
          subEl.textContent = 'DAY STREAK';
          arc.style.stroke = '#f97316';
          prog = 0;
          completedHold = false;
        }, 1000);
      }

      btn.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || completedHold) return;
        holding = true;
        btn.classList.add('is-holding');
        btn.setPointerCapture(e.pointerId);
      });
      const release = () => {
        holding = false;
        btn.classList.remove('is-holding');
      };
      btn.addEventListener('pointerup', release);
      btn.addEventListener('lostpointercapture', release);

      actionBtn.addEventListener('click', () => {
        if (completedHold) return;
        prog = 0.05;
        holding = true;
        btn.classList.add('is-holding');
      });

      function tick() {
        if (isVisible()) {
          if (holding && !completedHold) {
            prog = clamp(prog + 0.025, 0, 1);
            if (prog >= 1) complete();
          } else if (!completedHold && prog > 0) {
            prog = Math.max(0, prog - 0.05);
          }
          arc.style.strokeDashoffset = String((CIRC * (1 - prog)).toFixed(1));
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    },
  });

  /* ========================================================================
     22. SWIPE-UP NEON FLOOD BUY CARD (WEALTHSIMPLE)
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'buyflood',
    num: '22',
    shortTitle: 'Neon Buy Flood',
    title: 'Swipe-Up Neon Flood Buy Card',
    tag: 'Circular Wipe · Neon Lime',
    category: 'elastic',
    desc: 'Drag the pill upward (or click it) to submit a market order — triggering an incandescent neon-lime radial flood across the dark canvas with crisp confirmation typography.',
    actionLabel: 'Submit order',
    stageClass: 'stage-buyflood',
    stageHtml: `
      <div class="bf-card">
        <span class="bf-ticker">NVDA · MARKET BUY</span>
        <div class="bf-amount">$1,250.00</div>
        <div class="bf-swipe-track" id="bfSwipe" role="button" tabindex="0" aria-label="Swipe up or click to buy">
          <span>↑ Swipe up to buy</span>
        </div>
      </div>
      <div class="bf-flood-layer" id="bfFlood">
        <div style="font-size:42px;font-weight:800;line-height:1">✓</div>
        <div style="font-size:22px;font-weight:800;letter-spacing:-0.03em">Order Filled</div>
        <div style="font-size:13px;font-weight:600;opacity:0.72">$1,250.00 NVDA · Instant Execution</div>
        <button class="meta-btn" type="button" id="bfReset" style="margin-top:10px;background:#0b1106;color:#c4ff3d;border-color:#0b1106">Trade again</button>
      </div>
      <div class="stage-overlay-bar">
        <span class="stage-chip">Drag pill upward or click to trigger radial neon flood</span>
      </div>
    `,
    init({ stage, actionBtn }) {
      const swipe = stage.querySelector('#bfSwipe');
      const resetBtn = stage.querySelector('#bfReset');
      let dragging = false, startY = 0, dy = 0;

      function triggerFlood() {
        stage.classList.add('is-filled');
        swipe.style.transform = '';
      }
      function reset() {
        stage.classList.remove('is-filled');
        swipe.style.transform = '';
      }

      swipe.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        dragging = true;
        startY = e.clientY;
        dy = 0;
        swipe.setPointerCapture(e.pointerId);
      });
      swipe.addEventListener('pointermove', (e) => {
        if (!dragging || !swipe.hasPointerCapture(e.pointerId)) return;
        dy = clamp(e.clientY - startY, -90, 8);
        swipe.style.transform = `translateY(${dy}px) scale(${(1 + Math.abs(dy) * 0.0014).toFixed(3)})`;
      });
      const end = () => {
        if (!dragging) return;
        dragging = false;
        if (dy < -36 || Math.abs(dy) < 5) triggerFlood();
        else swipe.style.transform = '';
      };
      swipe.addEventListener('pointerup', end);
      swipe.addEventListener('lostpointercapture', end);
      resetBtn.addEventListener('click', reset);
      actionBtn.addEventListener('click', () => (stage.classList.contains('is-filled') ? reset() : triggerFlood()));
    },
  });

  /* ========================================================================
     23. SPINNING VINYL RIPPLE REFLECTION (RIPPLE PLAYER)
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'vinyl',
    num: '23',
    shortTitle: 'Vinyl Ripple',
    title: 'Spinning Vinyl Ripple Reflection',
    tag: 'Audio Surface · Acoustic Rings',
    category: 'tactile-3d',
    desc: 'A micro-grooved vinyl record spins above a dark mirrored pool, emitting synced warm acoustic ripples across its reflection plane. Tap the vinyl to pause or spin back up.',
    actionLabel: 'Play / Pause',
    stageClass: 'stage-vinyl',
    stageHtml: `
      <button class="vinyl-disc-btn" id="vinylBtn" type="button" aria-label="Toggle vinyl playback">
        <span class="vinyl-label"><span class="vinyl-spindle"></span></span>
      </button>
      <div class="vinyl-ripple-pool" aria-hidden="true">
        <span class="vinyl-ring"></span>
        <span class="vinyl-ring"></span>
        <span class="vinyl-ring"></span>
      </div>
      <div class="stage-overlay-bar">
        <span class="stage-chip" id="vinylChip">Spinning · Tap record to pause acoustic ripples</span>
      </div>
    `,
    init({ stage, actionBtn }) {
      const btn = stage.querySelector('#vinylBtn');
      const chip = stage.querySelector('#vinylChip');
      function toggle() {
        const paused = btn.classList.toggle('is-paused');
        stage.classList.toggle('is-paused', paused);
        chip.textContent = paused ? 'Paused · Tap record to resume spin' : 'Spinning · Tap record to pause acoustic ripples';
      }
      btn.addEventListener('click', toggle);
      actionBtn.addEventListener('click', toggle);
    },
  });

  /* ========================================================================
     24. INK-IN-WATER SWIRL PALETTE (SWIRL)
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'swirl',
    num: '24',
    shortTitle: 'Ink Swirl',
    title: 'Ink-in-Water Swirl Palette',
    tag: 'Fluid Canvas · Pigment Advection',
    category: 'fluid-canvas',
    desc: 'A sunlit watercolor bowl where dragging your pointer stirs cobalt, vermilion, and golden ochre ink ribbons into swirling fluid curls.',
    actionLabel: 'Drop fresh ink',
    stageClass: 'stage-swirl',
    stageHtml: `
      <canvas class="swirl-canvas" id="swirlCanvas" style="background:#f6f4ef"></canvas>
      <div class="stage-overlay-bar stage-overlay-light">
        <span class="stage-chip stage-chip-light">Drag through the water bowl to swirl pigments</span>
      </div>
    `,
    init({ stage, actionBtn, isVisible }) {
      const canvas = stage.querySelector('#swirlCanvas');
      const ctx = canvas.getContext('2d');
      const PALETTE = ['#2563eb', '#f97316', '#e11d48', '#0d9488', '#eab308'];
      let particles = [];
      let pointer = { x: 0, y: 0, vx: 0, vy: 0, active: false };

      function seedInk() {
        particles = [];
        for (let i = 0; i < 160; i++) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 18 + Math.random() * 88;
          particles.push({
            x: 0.5 + Math.cos(ang) * (rad / 420),
            y: 0.5 + Math.sin(ang) * (rad / 380),
            vx: (Math.random() - 0.5) * 0.001,
            vy: (Math.random() - 0.5) * 0.001,
            r: 8 + Math.random() * 18,
            col: PALETTE[i % PALETTE.length],
          });
        }
      }

      function resize() {
        const r = stage.getBoundingClientRect();
        if (r.width < 10) return;
        canvas.width = r.width;
        canvas.height = r.height;
      }
      window.addEventListener('resize', resize);
      resize();
      seedInk();

      canvas.addEventListener('pointerdown', (e) => {
        pointer.active = true;
        const r = canvas.getBoundingClientRect();
        pointer.x = (e.clientX - r.left) / r.width;
        pointer.y = (e.clientY - r.top) / r.height;
        canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!pointer.active) return;
        const r = canvas.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width;
        const ny = (e.clientY - r.top) / r.height;
        pointer.vx = nx - pointer.x;
        pointer.vy = ny - pointer.y;
        pointer.x = nx;
        pointer.y = ny;
      });
      const stop = () => { pointer.active = false; };
      canvas.addEventListener('pointerup', stop);
      canvas.addEventListener('lostpointercapture', stop);
      actionBtn.addEventListener('click', seedInk);

      let t = 0;
      function tick() {
        if (isVisible() && canvas.width > 10) {
          t += 0.015;
          const w = canvas.width, h = canvas.height;
          ctx.fillStyle = 'rgba(246, 244, 239, 0.14)';
          ctx.fillRect(0, 0, w, h);

          // Porcelain bowl rim
          const bowlR = Math.min(w, h) * 0.39;
          ctx.save();
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, bowlR, 0, Math.PI * 2);
          ctx.clip();

          particles.forEach((p) => {
            // Curl-like gentle vortex drift
            const dxC = p.x - 0.5, dyC = p.y - 0.5;
            p.vx += (-dyC * 0.0005 + Math.sin(p.y * 8 + t) * 0.00018);
            p.vy += (dxC * 0.0005 + Math.cos(p.x * 8 - t) * 0.00018);

            if (pointer.active) {
              const dp = Math.hypot(p.x - pointer.x, p.y - pointer.y);
              if (dp < 0.24) {
                const inf = 1 - dp / 0.24;
                p.vx += pointer.vx * inf * 0.32;
                p.vy += pointer.vy * inf * 0.32;
              }
            }
            p.vx *= 0.94;
            p.vy *= 0.94;
            p.x = clamp(p.x + p.vx, 0.12, 0.88);
            p.y = clamp(p.y + p.vy, 0.12, 0.88);

            ctx.fillStyle = p.col;
            ctx.globalAlpha = 0.22;
            ctx.beginPath();
            ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.restore();

          ctx.globalAlpha = 1;
          ctx.strokeStyle = 'rgba(180, 174, 162, 0.55)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, bowlR, 0, Math.PI * 2);
          ctx.stroke();
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    },
  });

  /* ========================================================================
     25. BOUNCY 3D CLOUD COMPANION (DOT)
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'cloud',
    num: '25',
    shortTitle: 'Cloud Buddy',
    title: 'Bouncy 3D Cloud Companion',
    tag: 'Character UI · Gaze Tracking',
    category: 'tactile-3d',
    desc: 'Tap the sculpted cloud companion to bloom the sky vivid azure, bounce its puffy silhouette with spring squash, and cycle playful replies while its blinking eyes track your cursor.',
    actionLabel: 'Say hi',
    stageClass: 'stage-cloud',
    stageHtml: `
      <div class="cloud-speech" id="cloudSpeech">Hey! Move your cursor around</div>
      <button class="cloud-buddy" id="cloudBuddy" type="button" aria-label="Interact with cloud companion">
        <svg class="cloud-puffs" viewBox="0 0 180 118" fill="none">
          <defs>
            <radialGradient id="cloudGrad" cx="38%" cy="28%" r="72%">
              <stop offset="0%" stop-color="#ffffff" />
              <stop offset="68%" stop-color="#eef5ff" />
              <stop offset="100%" stop-color="#c9def8" />
            </radialGradient>
          </defs>
          <path d="M44 98 H138 C156 98 168 85 168 70 C168 56 157 44 143 43 C139 24 121 12 100 12 C82 12 66 22 60 37 C56 35 51 34 46 34 C27 34 12 49 12 67 C12 85 26 98 44 98 Z" fill="url(#cloudGrad)" />
        </svg>
        <span class="cloud-eyes" id="cloudEyes">
          <span class="cloud-eye"></span>
          <span class="cloud-eye"></span>
        </span>
      </button>
      <div class="stage-overlay-bar stage-overlay-light">
        <span class="stage-chip stage-chip-light">Move pointer for eye-tracking · Tap cloud to bloom sky</span>
      </div>
    `,
    init({ stage, actionBtn }) {
      const buddy = stage.querySelector('#cloudBuddy');
      const eyesWrap = stage.querySelector('#cloudEyes');
      const eyes = Array.from(eyesWrap.querySelectorAll('.cloud-eye'));
      const speech = stage.querySelector('#cloudSpeech');
      const LINES = [
        'Sky bloomed blue!',
        '60fps spring physics feels cozy',
        'Watching your cursor closely 👀',
        'Tap again for calm overcast',
      ];
      let lineIdx = 0;

      stage.addEventListener('pointermove', (e) => {
        const r = buddy.getBoundingClientRect();
        const dx = clamp((e.clientX - (r.left + r.width / 2)) / 26, -7, 7);
        const dy = clamp((e.clientY - (r.top + r.height / 2)) / 26, -5, 5);
        eyesWrap.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px))`;
      });

      function poke() {
        stage.classList.toggle('is-bloom');
        speech.textContent = LINES[lineIdx % LINES.length];
        lineIdx++;
        buddy.animate(
          [
            { transform: 'scale(1)' },
            { transform: 'scale(1.14, 0.88) translateY(6px)' },
            { transform: 'scale(0.94, 1.08) translateY(-10px)' },
            { transform: 'scale(1)' },
          ],
          { duration: 480, easing: 'cubic-bezier(0.22, 1.25, 0.36, 1)' }
        );
      }

      buddy.addEventListener('click', poke);
      actionBtn.addEventListener('click', poke);

      setInterval(() => {
        eyes.forEach((e) => e.classList.add('is-blink'));
        setTimeout(() => eyes.forEach((e) => e.classList.remove('is-blink')), 130);
      }, 3400);
    },
  });

  /* ========================================================================
     26. MAGNETIC GLASS DOCK WAVE (MACOS LIQUID DOCK)
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'dock',
    num: '26',
    shortTitle: 'Glass Dock',
    title: 'Magnetic Glass Dock Wave',
    tag: 'Liquid Glass · Cosine Magnification',
    category: 'liquid-glass',
    desc: 'Glide across the frosted glass dock to trigger smooth cosine-bell icon magnification and vertical lift. Click any app tile for a playful spring-bounce launch.',
    actionLabel: 'Bounce wave',
    stageClass: 'stage-dock',
    stageHtml: `
      <div class="dock-active-label" id="dockLabel">Hover across the dock</div>
      <div class="mac-dock" id="macDock"></div>
      <div class="stage-overlay-bar stage-overlay-light">
        <span class="stage-chip stage-chip-light">Sweep pointer across icons for magnetic magnification</span>
      </div>
    `,
    init({ stage, actionBtn }) {
      const dock = stage.querySelector('#macDock');
      const label = stage.querySelector('#dockLabel');
      const APPS = [
        { name: 'Finder', ico: '☺', bg: 'linear-gradient(155deg,#38bdf8,#1d4ed8)' },
        { name: 'Safari', ico: '◎', bg: 'linear-gradient(155deg,#60a5fa,#2563eb)' },
        { name: 'Messages', ico: '💬', bg: 'linear-gradient(155deg,#4ade80,#16a34a)' },
        { name: 'Studio', ico: '✦', bg: 'linear-gradient(155deg,#fb923c,#ea580c)' },
        { name: 'Music', ico: '♫', bg: 'linear-gradient(155deg,#fb7185,#e11d48)' },
        { name: 'Notes', ico: '✎', bg: 'linear-gradient(155deg,#facc15,#ca8a04)' },
      ];

      const icons = APPS.map((a) => {
        const b = document.createElement('button');
        b.className = 'dock-icon';
        b.type = 'button';
        b.style.background = a.bg;
        b.textContent = a.ico;
        b.setAttribute('aria-label', a.name);
        b.addEventListener('click', () => {
          label.textContent = `Launching ${a.name}…`;
          b.animate(
            [{ transform: 'translateY(0) scale(1.2)' }, { transform: 'translateY(-26px) scale(1.25)' }, { transform: 'translateY(0) scale(1.15)' }],
            { duration: 480, easing: 'cubic-bezier(0.22, 1.3, 0.36, 1)' }
          );
        });
        dock.appendChild(b);
        return { el: b, name: a.name };
      });

      dock.addEventListener('pointermove', (e) => {
        let closest = null, bestD = 999;
        icons.forEach((ic) => {
          const r = ic.el.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const dist = Math.abs(e.clientX - cx);
          if (dist < bestD) { bestD = dist; closest = ic.name; }
          const influence = Math.max(0, Math.cos(clamp(dist / 120, 0, 1) * (Math.PI / 2)));
          const sc = 1 + influence * 0.56;
          const lift = -influence * 18;
          ic.el.style.transform = `translateY(${lift.toFixed(1)}px) scale(${sc.toFixed(3)})`;
        });
        if (closest) label.textContent = closest;
      });
      dock.addEventListener('pointerleave', () => {
        icons.forEach((ic) => { ic.el.style.transform = ''; });
        label.textContent = 'Hover across the dock';
      });
      actionBtn.addEventListener('click', () => {
        icons.forEach((ic, i) => {
          setTimeout(() => {
            ic.el.animate(
              [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-20px) scale(1.28)' }, { transform: 'translateY(0) scale(1)' }],
              { duration: 420, easing: 'cubic-bezier(0.22, 1.25, 0.36, 1)' }
            );
          }, i * 65);
        });
      });
    },
  });

  /* ========================================================================
     27. 3D GOLD-FOIL PASSPORT / FLIGHT ROUTE (LUFTHAVEN)
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'passport',
    num: '27',
    shortTitle: '3D Passport',
    title: '3D Gold-Foil Flight Passport',
    tag: '3D Perspective · Hinged Book',
    category: 'tactile-3d',
    desc: 'A navy-leather gold-foil passport that swings open in 3D perspective on click, revealing an animated great-circle route map from San Francisco to Tokyo.',
    actionLabel: 'Open / Close',
    stageClass: 'stage-passport',
    stageHtml: `
      <div class="passport-book" id="passportBook" role="button" tabindex="0" aria-label="Open 3D flight passport">
        <div class="passport-page">
          <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700;color:#7a7262;letter-spacing:0.08em">
            <span>YEAR IN FLIGHT</span><span>2026</span>
          </div>
          <svg viewBox="0 0 174 118" fill="none" style="width:100%">
            <rect width="174" height="118" rx="10" fill="#f1ece0"/>
            <path d="M22 82 Q88 18 152 64" stroke="#1b2a4a" stroke-width="2" stroke-dasharray="4 4"/>
            <circle cx="22" cy="82" r="4" fill="#1b2a4a"/>
            <circle cx="152" cy="64" r="4" fill="#d97706"/>
            <text x="16" y="100" fill="#1b2a4a" font-size="10" font-weight="700" font-family="Inter">SFO</text>
            <text x="136" y="84" fill="#d97706" font-size="10" font-weight="700" font-family="Inter">NRT</text>
          </svg>
          <div>
            <div style="font-size:16px;font-weight:800;color:#14161a">48,290 km</div>
            <div style="font-size:11px;color:#7a7262">14 flights · 6 countries</div>
          </div>
        </div>
        <div class="passport-cover">
          <div style="font-size:10px;letter-spacing:0.24em;opacity:0.8">HORIZON AIR</div>
          <div style="width:54px;height:54px;border-radius:50%;border:1.5px solid #e9c97b;display:flex;align-items:center;justify-content:center;font-size:24px">✈</div>
          <div style="font-family:Newsreader,Georgia,serif;font-size:21px;font-weight:600">PASSPORT</div>
        </div>
      </div>
      <div class="stage-overlay-bar stage-overlay-light">
        <span class="stage-chip stage-chip-light">Click passport to swing open the 3D leather cover</span>
      </div>
    `,
    init({ stage, actionBtn }) {
      const book = stage.querySelector('#passportBook');
      const toggle = () => book.classList.toggle('is-open');
      book.addEventListener('click', toggle);
      book.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
      actionBtn.addEventListener('click', toggle);
    },
  });

  /* ========================================================================
     28. MECHANICAL SPLIT-FLAP DEPARTURE BOARD
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'flap',
    num: '28',
    shortTitle: 'Split-Flap',
    title: 'Mechanical Split-Flap Board',
    tag: 'Hardware · 3D Hinged Flaps',
    category: 'hardware',
    desc: 'Electromechanical departure tiles physically clatter through intermediate glyphs in staggered waves whenever you switch destinations.',
    actionLabel: 'Next flight',
    stageClass: 'stage-flap',
    stageHtml: `
      <div class="flap-row" id="flapRow1"></div>
      <div class="flap-row" id="flapRow2"></div>
      <div class="stage-overlay-bar">
        <span class="stage-chip">Click board or action button to clatter to the next flight</span>
      </div>
    `,
    init({ stage, actionBtn }) {
      const row1 = stage.querySelector('#flapRow1');
      const row2 = stage.querySelector('#flapRow2');
      const CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      const FLIGHTS = [
        ['TOKYO     ', 'GATE 14 ON'],
        ['ZURICH    ', 'BOARDING  '],
        ['KYOTO     ', 'GATE 08 OK'],
        ['MILAN     ', 'DEPARTED  '],
      ];
      let fIdx = 0;

      const makeRow = (el, len, accentFrom = 99) =>
        Array.from({ length: len }, (_, i) => {
          const tile = document.createElement('span');
          tile.className = 'flap-tile' + (i >= accentFrom ? ' is-accent' : '');
          tile.textContent = ' ';
          el.appendChild(tile);
          return tile;
        });

      const r1Tiles = makeRow(row1, 10, 99);
      const r2Tiles = makeRow(row2, 10, 5);

      function flipTile(tile, targetChar, delay) {
        setTimeout(() => {
          let steps = 4 + Math.floor(Math.random() * 4);
          const iv = setInterval(() => {
            tile.classList.add('is-flipping');
            setTimeout(() => {
              tile.textContent = steps <= 1 ? targetChar : CHARS[Math.floor(Math.random() * CHARS.length)];
              tile.classList.remove('is-flipping');
            }, 55);
            steps--;
            if (steps <= 0) clearInterval(iv);
          }, 95);
        }, delay);
      }

      function showFlight(idx) {
        const [a, b] = FLIGHTS[idx % FLIGHTS.length];
        r1Tiles.forEach((t, i) => flipTile(t, a[i] || ' ', i * 45));
        r2Tiles.forEach((t, i) => flipTile(t, b[i] || ' ', 120 + i * 45));
      }

      stage.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        fIdx = (fIdx + 1) % FLIGHTS.length;
        showFlight(fIdx);
      });
      actionBtn.addEventListener('click', () => {
        fIdx = (fIdx + 1) % FLIGHTS.length;
        showFlight(fIdx);
      });
      showFlight(0);
    },
  });

  /* ========================================================================
     29. LONG-PRESS RADIAL REACTION FAN
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'radial',
    num: '29',
    shortTitle: 'Radial Fan',
    title: 'Long-Press Radial Action Fan',
    tag: 'Spring Arc · Quick Actions',
    category: 'tactile-3d',
    desc: 'Tap or press the pin card to dim and recess it while four tactile floating actions bloom outward in a curved radial arc around the card.',
    actionLabel: 'Bloom fan',
    stageClass: 'stage-radial',
    stageHtml: `
      <div class="radial-wrap" id="radialWrap">
        <button class="radial-pin" id="radialPin" type="button" aria-expanded="false">
          <span style="font-size:10px;font-weight:700;opacity:0.8;letter-spacing:0.12em">COLLECTION</span>
          <strong style="font-size:19px;margin-top:4px;line-height:1.1">Warm Terracotta Study</strong>
        </button>
        <button class="radial-action" type="button" data-ang="-145" data-name="Saved to board" title="Save">★</button>
        <button class="radial-action" type="button" data-ang="-110" data-name="Liked study" title="Like">♥</button>
        <button class="radial-action" type="button" data-ang="-70" data-name="Link copied" title="Share">↗</button>
        <button class="radial-action" type="button" data-ang="-35" data-name="Remixed" title="Remix">✦</button>
      </div>
      <div class="stage-overlay-bar stage-overlay-light">
        <span class="stage-chip stage-chip-light" id="radialChip">Click pin card to bloom radial quick actions</span>
      </div>
    `,
    init({ stage, actionBtn }) {
      const wrap = stage.querySelector('#radialWrap');
      const pin = stage.querySelector('#radialPin');
      const acts = Array.from(wrap.querySelectorAll('.radial-action'));
      const chip = stage.querySelector('#radialChip');

      function setOpen(open) {
        wrap.classList.toggle('is-open', open);
        pin.setAttribute('aria-expanded', String(open));
        acts.forEach((a, i) => {
          const deg = Number(a.dataset.ang);
          const rad = (deg * Math.PI) / 180;
          const dist = 114;
          a.style.transitionDelay = `${i * 38}ms`;
          a.style.transform = open
            ? `translate(${(Math.cos(rad) * dist).toFixed(1)}px, ${(Math.sin(rad) * dist).toFixed(1)}px) scale(1)`
            : 'translate(0, 0) scale(0.4)';
        });
      }

      pin.addEventListener('click', () => setOpen(!wrap.classList.contains('is-open')));
      actionBtn.addEventListener('click', () => setOpen(!wrap.classList.contains('is-open')));
      acts.forEach((a) => {
        a.addEventListener('click', () => {
          chip.textContent = `${a.dataset.name}!`;
          setOpen(false);
        });
      });
    },
  });

  /* ========================================================================
     30. DUST-DISINTEGRATE MESSAGE DELETE & SPOILER
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'dust',
    num: '30',
    shortTitle: 'Dust Delete',
    title: 'Dust-Disintegrate Message Delete',
    tag: 'Canvas Particles · Spoiler Tap',
    category: 'fluid-canvas',
    desc: 'Tap the blurred spoiler text inside the message bubble to reveal the hidden secret, then trigger Dust Delete to shatter the bubble into 220 drifting luminous particles.',
    actionLabel: 'Dust delete / Restore',
    stageClass: 'stage-dust',
    stageHtml: `
      <canvas class="dust-canvas" id="dustCanvas"></canvas>
      <div class="dust-msg-card" id="dustCard">
        <div style="font-size:14.5px;line-height:1.45">
          Top secret drop tonight: <span class="dust-spoiler is-hidden" id="dustSpoiler" role="button" tabindex="0">32 live animations</span> 🚀
        </div>
        <div style="margin-top:10px;display:flex;justify-content:flex-end">
          <button class="meta-btn" id="dustDelBtn" type="button" style="height:26px;font-size:11px;background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.28)">Delete as dust</button>
        </div>
      </div>
      <div class="stage-overlay-bar">
        <span class="stage-chip" id="dustChip">Tap blurred spoiler to reveal · Click Delete to disintegrate</span>
      </div>
    `,
    init({ stage, actionBtn }) {
      const canvas = stage.querySelector('#dustCanvas');
      const ctx = canvas.getContext('2d');
      const card = stage.querySelector('#dustCard');
      const spoiler = stage.querySelector('#dustSpoiler');
      const delBtn = stage.querySelector('#dustDelBtn');
      const chip = stage.querySelector('#dustChip');
      let specks = [];

      spoiler.addEventListener('click', () => spoiler.classList.toggle('is-hidden'));

      function disintegrate() {
        const sr = stage.getBoundingClientRect();
        const cr = card.getBoundingClientRect();
        canvas.width = sr.width;
        canvas.height = sr.height;
        const ox = cr.left - sr.left;
        const oy = cr.top - sr.top;

        specks = [];
        for (let i = 0; i < 220; i++) {
          specks.push({
            x: ox + Math.random() * cr.width,
            y: oy + Math.random() * cr.height,
            vx: 0.4 + Math.random() * 2.4,
            vy: (Math.random() - 0.65) * 1.8,
            size: 1.5 + Math.random() * 2.6,
            alpha: 0.95,
            col: Math.random() > 0.3 ? '#60a5fa' : '#ffffff',
          });
        }
        card.classList.add('is-gone');
        chip.textContent = 'Message disintegrated into dust · Click Restore';
      }

      function restore() {
        card.classList.remove('is-gone');
        spoiler.classList.add('is-hidden');
        chip.textContent = 'Tap blurred spoiler to reveal · Click Delete to disintegrate';
      }

      delBtn.addEventListener('click', disintegrate);
      actionBtn.addEventListener('click', () => (card.classList.contains('is-gone') ? restore() : disintegrate()));

      function tick() {
        if (specks.length > 0) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          specks.forEach((p) => {
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.99;
            p.alpha -= 0.017;
            ctx.fillStyle = p.col;
            ctx.globalAlpha = Math.max(0, p.alpha);
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.globalAlpha = 1;
          specks = specks.filter((p) => p.alpha > 0.02);
          if (specks.length === 0) ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    },
  });

  /* ========================================================================
     31. ELASTIC RUBBER-BAND STEPPER COUNTER
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'stepper',
    num: '31',
    shortTitle: 'Elastic Stepper',
    title: 'Elastic Rubber-Band Stepper',
    tag: 'Spring Drag · Rubber Resistance',
    category: 'elastic',
    desc: 'Tap minus/plus or grab and pull the entire obsidian capsule horizontally like taut rubber — it stretches toward your pull with damped spring recoil as numbers tick smoothly.',
    actionLabel: 'Bump +5',
    stageClass: 'stage-stepper',
    stageHtml: `
      <div class="elastic-stepper" id="elasticStepper" role="spinbutton" tabindex="0" aria-valuenow="12" aria-label="Elastic stepper counter">
        <button class="es-btn" id="esMinus" type="button" aria-label="Decrease">−</button>
        <span class="es-count" id="esCount">12</span>
        <button class="es-btn" id="esPlus" type="button" aria-label="Increase">+</button>
      </div>
      <div class="stage-overlay-bar">
        <span class="stage-chip">Pull the capsule left or right like rubber, or tap − / +</span>
      </div>
    `,
    init({ stage, actionBtn, isVisible }) {
      const el = stage.querySelector('#elasticStepper');
      const countEl = stage.querySelector('#esCount');
      const minus = stage.querySelector('#esMinus');
      const plus = stage.querySelector('#esPlus');

      let count = 12;
      let x = 0, tx = 0, vx = 0;
      let dragging = false, startX = 0, stepped = false;

      function setCount(n) {
        count = clamp(n, 0, 99);
        countEl.textContent = String(count);
        el.setAttribute('aria-valuenow', String(count));
      }

      minus.addEventListener('click', (e) => { e.stopPropagation(); setCount(count - 1); vx = -14; });
      plus.addEventListener('click', (e) => { e.stopPropagation(); setCount(count + 1); vx = 14; });
      actionBtn.addEventListener('click', () => { setCount(count + 5); vx = 22; });

      el.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button') || e.button !== 0) return;
        dragging = true;
        stepped = false;
        startX = e.clientX;
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove', (e) => {
        if (!dragging || !el.hasPointerCapture(e.pointerId)) return;
        const dx = e.clientX - startX;
        tx = clamp(dx * 0.42, -38, 38);
        if (!stepped && Math.abs(dx) > 46) {
          stepped = true;
          setCount(count + (dx > 0 ? 1 : -1));
        }
      });
      const stop = () => {
        dragging = false;
        tx = 0;
      };
      el.addEventListener('pointerup', stop);
      el.addEventListener('lostpointercapture', stop);

      function tick() {
        if (isVisible()) {
          vx = (vx + (tx - x) * 0.24) * 0.72;
          x += vx;
          const stretch = 1 + Math.abs(x) * 0.004;
          el.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) scaleX(${stretch.toFixed(3)}) scaleY(${(1 / Math.sqrt(stretch)).toFixed(3)})`;
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    },
  });

  /* ========================================================================
     32. PRECISION HALF-STAR SCRUB RATING (LETTERBOXD)
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'stars',
    num: '32',
    shortTitle: 'Half-Star Scrub',
    title: 'Precision Half-Star Scrub Rating',
    tag: 'Gesture Scrub · Spring Pop',
    category: 'hardware',
    desc: 'Drag smoothly across the five stars to rate in precise 0.5-star increments with individual star spring pops, golden fill clipping, and live critic verdict copy.',
    actionLabel: 'Cycle rating',
    stageClass: 'stage-stars',
    stageHtml: `
      <div class="stars-movie">SOLARIS · 2026 DIRECTOR’S CUT</div>
      <div class="stars-bar" id="starsBar" role="slider" tabindex="0" aria-valuemin="0.5" aria-valuemax="5" aria-valuenow="4.5" aria-label="Half-star movie rating"></div>
      <div class="stars-verdict" id="starsVerdict">4.5 ★ · Masterpiece</div>
      <div class="stage-overlay-bar">
        <span class="stage-chip">Drag smoothly across the stars for half-star precision</span>
      </div>
    `,
    init({ card, stage, actionBtn }) {
      card.classList.add('exhibit-wide');
      const bar = stage.querySelector('#starsBar');
      const verdict = stage.querySelector('#starsVerdict');
      const LABELS = {
        0.5: 'Skip it', 1: 'Rough watch', 1.5: 'Has moments', 2: 'Decent', 2.5: 'Solid',
        3: 'Good stuff', 3.5: 'Really great', 4: 'Loved it', 4.5: 'Masterpiece', 5: 'All-time classic',
      };

      const units = Array.from({ length: 5 }, (_, i) => {
        const u = document.createElement('div');
        u.className = 'star-unit';
        const cid = `starClip-${i}`;
        u.innerHTML = `
          <svg viewBox="0 0 36 36" width="40" height="40">
            <defs><clipPath id="${cid}"><rect x="0" y="0" width="36" height="36"/></clipPath></defs>
            <path d="M18 3l4.6 9.3 10.3 1.5-7.4 7.2 1.8 10.2L18 26.4 8.7 31.2l1.8-10.2-7.4-7.2 10.3-1.5z" fill="#2c3442"/>
            <path clip-path="url(#${cid})" d="M18 3l4.6 9.3 10.3 1.5-7.4 7.2 1.8 10.2L18 26.4 8.7 31.2l1.8-10.2-7.4-7.2 10.3-1.5z" fill="#00e054"/>
          </svg>
        `;
        bar.appendChild(u);
        return { el: u, rect: u.querySelector('rect') };
      });

      let rating = 4.5;
      function setRating(val) {
        const snapped = clamp(Math.round(val * 2) / 2, 0.5, 5);
        if (snapped === rating && bar.dataset.init) return;
        bar.dataset.init = '1';
        rating = snapped;
        bar.setAttribute('aria-valuenow', String(rating));
        verdict.textContent = `${rating.toFixed(1)} ★ · ${LABELS[rating] || 'Rated'}`;
        units.forEach((u, i) => {
          const fill = clamp(rating - i, 0, 1);
          u.rect.setAttribute('width', String((fill * 36).toFixed(1)));
          u.el.classList.toggle('is-pop', i + 1 === Math.ceil(rating));
          setTimeout(() => u.el.classList.remove('is-pop'), 240);
        });
      }

      function xToRating(e) {
        const r = bar.getBoundingClientRect();
        return ((e.clientX - r.left) / r.width) * 5;
      }

      bar.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        bar.setPointerCapture(e.pointerId);
        setRating(xToRating(e));
      });
      bar.addEventListener('pointermove', (e) => {
        if (!bar.hasPointerCapture(e.pointerId)) return;
        setRating(xToRating(e));
      });
      bar.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); setRating(rating + 0.5); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); setRating(rating - 0.5); }
      });
      actionBtn.addEventListener('click', () => setRating(rating >= 5 ? 1 : rating + 0.5));
      setRating(4.5);
    },
  });

  /* ========================================================================
     CATEGORY FILTER WIRING ACROSS ALL 32 EXHIBITS
     ======================================================================== */
  const catBar = document.getElementById('categoryBar');
  if (catBar) {
    const catBtns = Array.from(catBar.querySelectorAll('.cat-btn'));
    const allCards = Array.from(document.querySelectorAll('.exhibit-card'));

    // Tag counts dynamically
    catBtns.forEach((btn) => {
      const cat = btn.dataset.cat;
      const count = cat === 'all'
        ? allCards.length
        : allCards.filter((c) => (c.dataset.category || '').split(' ').includes(cat)).length;
      const badge = btn.querySelector('.cat-count');
      if (badge) badge.textContent = String(count);

      btn.addEventListener('click', () => {
        catBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        const grid = document.getElementById('exhibitsGrid');
        let firstMatch = null;
        allCards.forEach((c) => {
          const match = cat === 'all' || (c.dataset.category || '').split(' ').includes(cat);
          c.classList.toggle('is-filtered-out', !match);
          if (match && !firstMatch) firstMatch = c;
        });
        if (grid && grid.dataset.view === 'focus' && firstMatch) {
          allCards.forEach((c) => c.classList.toggle('is-spotlight-active', c === firstMatch));
        }
      });
    });
  }
})();
