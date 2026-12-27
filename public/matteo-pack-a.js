/* ==========================================================================
   Matteo Motion Lab — Extended Pack A (Exhibits 08–20)
   13 Interactive Liquid Glass, Tactile Hardware & Canvas Fluid Studies
   ========================================================================== */

(() => {
  'use strict';

  const grid = document.getElementById('exhibitsGrid');
  const pillsNav = document.getElementById('exhibitPills');
  if (!grid || !pillsNav) return;

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  // Shared visibility observer so off-screen canvases cost 0% CPU/GPU
  const visibleMap = new WeakMap();
  const visObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => visibleMap.set(entry.target, entry.isIntersecting));
    },
    { rootMargin: '120px 0px' }
  );

  // Expose helper registry for Pack A & Pack B
  const MatteoLab = (window.MatteoLab = {
    exhibits: [],
    isAutoDemo: () => {
      const dot = document.getElementById('autoDot');
      return dot ? dot.classList.contains('is-live') : true;
    },
    mountExhibit(cfg) {
      const card = document.createElement('article');
      card.className = 'exhibit-card';
      card.id = `exhibit-${cfg.id}`;
      card.dataset.exhibit = cfg.id;
      card.dataset.category = cfg.category;

      card.innerHTML = `
        <div class="stage-frame ${cfg.stageClass}" id="stage-${cfg.id}">
          ${cfg.stageHtml}
        </div>
        <footer class="exhibit-meta">
          <div class="meta-main">
            <div class="meta-title-row">
              <span class="meta-index">${cfg.num}</span>
              <h2 class="meta-title">${cfg.title}</h2>
              <span class="meta-tag">${cfg.tag}</span>
            </div>
            <p class="meta-desc">${cfg.desc}</p>
          </div>
          <div class="meta-actions">
            <button class="meta-btn" type="button" id="act-${cfg.id}">${cfg.actionLabel}</button>
          </div>
        </footer>
      `;

      grid.appendChild(card);
      visibleMap.set(card, true);
      visObserver.observe(card);

      // Quick-jump pill
      const pill = document.createElement('button');
      pill.className = 'exhibit-pill';
      pill.type = 'button';
      pill.dataset.target = card.id;
      pill.textContent = `${cfg.num} · ${cfg.shortTitle || cfg.title}`;
      pill.addEventListener('click', () => {
        if (card.classList.contains('is-filtered-out')) {
          const allCatBtn = document.querySelector('#categoryBar .cat-btn[data-cat="all"]');
          if (allCatBtn) allCatBtn.click();
        }
        document.querySelectorAll('.exhibit-pill').forEach((p) => p.classList.toggle('is-active', p === pill));
        document.querySelectorAll('.exhibit-card').forEach((c) => c.classList.toggle('is-spotlight-active', c.id === card.id));
        if (grid.dataset.view === 'grid') {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          window.dispatchEvent(new Event('resize'));
        }
      });
      pillsNav.appendChild(pill);

      const stage = card.querySelector(`#stage-${cfg.id}`);
      const actionBtn = card.querySelector(`#act-${cfg.id}`);
      const ctx = {
        card,
        stage,
        actionBtn,
        isVisible: () => visibleMap.get(card) !== false,
      };
      if (typeof cfg.init === 'function') {
        cfg.init(ctx);
      }
      MatteoLab.exhibits.push({ cfg, card, pill });
    },
  });

  /* ========================================================================
     08. LIQUID GLASS SURFACE REFRACTING DROPLET (Matteo #iOS26 Study)
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'glass-lens',
    num: '08',
    shortTitle: 'Liquid Lens',
    title: 'Liquid Glass Refracting Lens',
    tag: 'Liquid Glass · Velocity Squash',
    category: 'liquid-glass',
    desc: 'Inspired by @matteodotsui’s viral iOS 26 Liquid Glass clip. Drag the prismatic glass droplet across typography and stripes — it stretches along its motion vector with jelly inertia and chromatic rim refraction.',
    actionLabel: 'Orbital glide',
    stageClass: 'stage-glass-lens',
    stageHtml: `
      <div class="gl-poster-bg">
        <div class="gl-stripes"></div>
        <div class="gl-type-hero">LIQUID<br/>GLASS</div>
        <div class="gl-type-sub">Refractive Specular Surface</div>
      </div>
      <div class="gl-droplet" id="glDroplet" role="button" tabindex="0" aria-label="Draggable liquid glass lens"></div>
      <div class="stage-overlay-bar stage-overlay-light">
        <span class="stage-chip stage-chip-light">Drag the liquid glass droplet around the canvas</span>
      </div>
    `,
    init({ stage, actionBtn, isVisible }) {
      const droplet = stage.querySelector('#glDroplet');
      let x = 0, y = 0, tx = 0, ty = 0, vx = 0, vy = 0;
      let dragging = false, offX = 0, offY = 0, userMoved = false;
      let phase = 0;

      droplet.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        userMoved = true;
        dragging = true;
        droplet.classList.add('is-dragging');
        droplet.setPointerCapture(e.pointerId);
        const r = stage.getBoundingClientRect();
        offX = e.clientX - r.left - r.width / 2 - x;
        offY = e.clientY - r.top - r.height / 2 - y;
      });
      droplet.addEventListener('pointermove', (e) => {
        if (!dragging || !droplet.hasPointerCapture(e.pointerId)) return;
        const r = stage.getBoundingClientRect();
        tx = clamp(e.clientX - r.left - r.width / 2 - offX, -r.width * 0.36, r.width * 0.36);
        ty = clamp(e.clientY - r.top - r.height / 2 - offY, -r.height * 0.34, r.height * 0.34);
      });
      const stopDrag = () => {
        dragging = false;
        droplet.classList.remove('is-dragging');
      };
      droplet.addEventListener('pointerup', stopDrag);
      droplet.addEventListener('lostpointercapture', stopDrag);

      actionBtn.addEventListener('click', () => {
        userMoved = false;
        phase = 0;
      });

      function tick() {
        if (isVisible()) {
          if (!dragging && !userMoved && MatteoLab.isAutoDemo()) {
            phase += 0.024;
            tx = Math.cos(phase) * 96;
            ty = Math.sin(phase * 1.5) * 56;
          }
          const ax = (tx - x) * 0.16;
          const ay = (ty - y) * 0.16;
          vx = (vx + ax) * 0.78;
          vy = (vy + ay) * 0.78;
          x += vx;
          y += vy;

          const speed = Math.hypot(vx, vy);
          const ang = Math.atan2(vy, vx);
          const stretch = 1 + clamp(speed * 0.018, 0, 0.24);
          const squash = 1 / Math.sqrt(stretch);
          droplet.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${ang.toFixed(3)}rad) scale(${stretch.toFixed(3)}, ${squash.toFixed(3)}) rotate(${(-ang).toFixed(3)}rad)`;
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    },
  });

  /* ========================================================================
     09. LIQUID GLASS TAB BAR (TAB GLASS)
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'tabglass',
    num: '09',
    shortTitle: 'Tab Glass',
    title: 'Liquid Glass Tab Bar',
    tag: 'Liquid Glass · Mercury Pill',
    category: 'liquid-glass',
    desc: 'A thick prismatic liquid-glass capsule stretches like mercury as it springs between tabs, dynamically elongating mid-flight proportional to velocity before snapping cleanly around the destination icon.',
    actionLabel: 'Cycle tabs',
    stageClass: 'stage-tabglass',
    stageHtml: `
      <div class="tg-preview-card" id="tgPreview">
        <span class="tg-preview-kicker" id="tgKicker">HOME · LIVE</span>
        <div class="tg-preview-title" id="tgTitle">Good Evening</div>
        <div class="tg-preview-sub" id="tgSub">4 spatial scenes ready for playback</div>
      </div>
      <div class="tg-bar" id="tgBar" role="tablist" aria-label="Liquid glass tab bar">
        <div class="tg-pill" id="tgPill" aria-hidden="true"></div>
        <button class="tg-tab-btn is-active" type="button" role="tab" aria-selected="true" data-idx="0"><span>⌂</span><span>Home</span></button>
        <button class="tg-tab-btn" type="button" role="tab" aria-selected="false" data-idx="1"><span>⌕</span><span>Search</span></button>
        <button class="tg-tab-btn" type="button" role="tab" aria-selected="false" data-idx="2"><span>◎</span><span>Radio</span></button>
        <button class="tg-tab-btn" type="button" role="tab" aria-selected="false" data-idx="3"><span>▦</span><span>Library</span></button>
      </div>
      <div class="stage-overlay-bar stage-overlay-light">
        <span class="stage-chip stage-chip-light">Tap any tab to watch the glass lens stretch mid-glide</span>
      </div>
    `,
    init({ stage, actionBtn, isVisible }) {
      const bar = stage.querySelector('#tgBar');
      const pill = stage.querySelector('#tgPill');
      const btns = Array.from(bar.querySelectorAll('.tg-tab-btn'));
      const kicker = stage.querySelector('#tgKicker');
      const title = stage.querySelector('#tgTitle');
      const sub = stage.querySelector('#tgSub');
      const card = stage.querySelector('#tgPreview');

      const TABS = [
        ['HOME · LIVE', 'Good Evening', '4 spatial scenes ready for playback'],
        ['SEARCH · INSTANT', 'Explore Motion', '32 tactile components indexed'],
        ['RADIO · LOSSLESS', 'Ambient FM', 'Streaming at 96 kHz spatial audio'],
        ['LIBRARY · PINNED', 'Saved Studies', '14 prototypes synced across devices'],
      ];

      let active = 0;
      let curX = 0, velX = 0, targetX = 0;
      let pillBaseW = 82;

      function syncMetrics() {
        const w = bar.clientWidth - 12;
        if (w > 20) {
          pillBaseW = w / 4;
          targetX = active * pillBaseW;
        }
      }

      function selectTab(idx) {
        active = idx % 4;
        syncMetrics();
        btns.forEach((b, i) => {
          b.classList.toggle('is-active', i === active);
          b.setAttribute('aria-selected', String(i === active));
        });
        kicker.textContent = TABS[active][0];
        title.textContent = TABS[active][1];
        sub.textContent = TABS[active][2];
        card.style.transform = 'scale(0.97)';
        setTimeout(() => { card.style.transform = 'scale(1)'; }, 110);
      }

      btns.forEach((b, i) => b.addEventListener('click', () => selectTab(i)));
      actionBtn.addEventListener('click', () => selectTab(active + 1));
      window.addEventListener('resize', syncMetrics);
      syncMetrics();

      function tick() {
        if (isVisible()) {
          const force = (targetX - curX) * 0.2;
          velX = (velX + force) * 0.72;
          curX += velX;
          const stretchW = pillBaseW + clamp(Math.abs(velX) * 1.45, 0, 34);
          const offset = velX < 0 ? -(stretchW - pillBaseW) * 0.65 : -(stretchW - pillBaseW) * 0.35;
          pill.style.width = `${stretchW.toFixed(1)}px`;
          pill.style.transform = `translate3d(${(curX + offset).toFixed(1)}px, 0, 0) scaleY(${(1 - clamp(Math.abs(velX) * 0.004, 0, 0.12)).toFixed(3)})`;
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    },
  });

  /* ========================================================================
     10. LIQUID GLASS VOICE RECORDER
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'recorder',
    num: '10',
    shortTitle: 'Glass Recorder',
    title: 'Liquid Glass Voice Recorder',
    tag: 'Liquid Glass · Live Waveform',
    category: 'liquid-glass',
    desc: 'A translucent crimson record orb expands into a luminous glass capsule with reactive multi-band voice bars, live timer readout, and elastic scale-bulge when held.',
    actionLabel: 'Record / Stop',
    stageClass: 'stage-recorder',
    stageHtml: `
      <button class="rec-shell" id="recShell" type="button" aria-pressed="false" aria-label="Toggle voice recording">
        <span class="rec-core" aria-hidden="true"></span>
        <span class="rec-bars" id="recBars" aria-hidden="true"></span>
        <span class="rec-timer" id="recTimer">0:00</span>
      </button>
      <div class="stage-overlay-bar">
        <span class="stage-chip" id="recChip">Tap the glass orb to morph into live voice recorder</span>
      </div>
    `,
    init({ stage, actionBtn, isVisible }) {
      const shell = stage.querySelector('#recShell');
      const barsWrap = stage.querySelector('#recBars');
      const timerEl = stage.querySelector('#recTimer');
      const chip = stage.querySelector('#recChip');

      const bars = [];
      for (let i = 0; i < 16; i++) {
        const s = document.createElement('span');
        barsWrap.appendChild(s);
        bars.push(s);
      }

      let recording = false;
      let startTs = 0;
      let tPhase = 0;

      function toggle() {
        recording = !recording;
        shell.classList.toggle('is-recording', recording);
        shell.setAttribute('aria-pressed', String(recording));
        if (recording) {
          startTs = performance.now();
          chip.textContent = 'Recording voice memo… Tap to stop & collapse';
        } else {
          chip.textContent = 'Saved memo · Tap the glass orb to record again';
        }
      }

      shell.addEventListener('click', toggle);
      actionBtn.addEventListener('click', toggle);

      function tick(now) {
        if (isVisible() && recording) {
          tPhase += 0.16;
          const sec = Math.floor((now - startTs) / 1000);
          timerEl.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
          bars.forEach((b, idx) => {
            const wave = Math.sin(tPhase + idx * 0.55) * 0.5 + 0.5;
            const env = Math.sin((idx / (bars.length - 1)) * Math.PI);
            const h = 5 + (wave * 0.72 + Math.random() * 0.28) * 30 * (0.35 + env * 0.65);
            b.style.height = `${h.toFixed(1)}px`;
          });
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    },
  });

  /* ========================================================================
     11. LUMEN — 5 LIQUID-LIGHT GLASS TUBES
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'lumen',
    num: '11',
    shortTitle: 'Lumen Tubes',
    title: 'Lumen — Liquid-Light Glass Tubes',
    tag: 'Liquid Glass · Smart Home',
    category: 'liquid-glass',
    desc: 'Five frosted cylindrical glass tubes filled with glowing liquid light. Drag vertically inside any tube to pour room brightness, or switch ambient scenes (Dawn, Read, Sleep) in one tap.',
    actionLabel: 'Next scene',
    stageClass: 'stage-lumen',
    stageHtml: `
      <div class="lumen-presets" role="radiogroup" aria-label="Lighting scenes">
        <button class="lumen-preset-btn is-active" type="button" data-scene="dawn">Dawn</button>
        <button class="lumen-preset-btn" type="button" data-scene="read">Read</button>
        <button class="lumen-preset-btn" type="button" data-scene="sleep">Sleep</button>
      </div>
      <div class="lumen-tubes" id="lumenTubes"></div>
      <div class="stage-overlay-bar">
        <span class="stage-chip">Drag vertically on any glass tube to adjust brightness</span>
      </div>
    `,
    init({ stage, actionBtn }) {
      const wrap = stage.querySelector('#lumenTubes');
      const presetBtns = Array.from(stage.querySelectorAll('.lumen-preset-btn'));
      const ROOMS = ['Kitchen', 'Living', 'Studio', 'Porch', 'Hall'];
      const SCENES = {
        dawn: { vals: [78, 62, 86, 44, 58], grad: 'linear-gradient(180deg, #ffd79e 0%, #fb923c 55%, #ea580c 100%)', glow: '0 0 24px rgba(251,146,60,0.65)' },
        read: { vals: [92, 88, 96, 30, 64], grad: 'linear-gradient(180deg, #ffffff 0%, #fef0c7 55%, #f59e0b 100%)', glow: '0 0 26px rgba(254,240,199,0.65)' },
        sleep: { vals: [18, 26, 14, 42, 22], grad: 'linear-gradient(180deg, #93c5fd 0%, #3b82f6 55%, #1d4ed8 100%)', glow: '0 0 22px rgba(59,130,246,0.62)' },
      };
      const sceneKeys = ['dawn', 'read', 'sleep'];
      let sceneIdx = 0;

      const tubeCtrls = ROOMS.map((room, i) => {
        const col = document.createElement('div');
        col.className = 'lumen-col';
        col.innerHTML = `
          <div class="lumen-tube" role="slider" tabindex="0" aria-label="${room} brightness" aria-valuemin="0" aria-valuemax="100" aria-valuenow="70">
            <div class="lumen-liquid"></div>
          </div>
          <span class="lumen-name">${room}</span>
          <span class="lumen-pct">70%</span>
        `;
        const tube = col.querySelector('.lumen-tube');
        const liq = col.querySelector('.lumen-liquid');
        const pctEl = col.querySelector('.lumen-pct');

        let val = SCENES.dawn.vals[i];
        function setVal(v) {
          val = Math.round(clamp(v, 4, 100));
          liq.style.height = `calc(${val}% - 6px)`;
          pctEl.textContent = `${val}%`;
          tube.setAttribute('aria-valuenow', String(val));
        }

        function pointerToVal(e) {
          const r = tube.getBoundingClientRect();
          return ((r.bottom - e.clientY) / r.height) * 100;
        }
        tube.addEventListener('pointerdown', (e) => {
          if (e.button !== 0) return;
          tube.setPointerCapture(e.pointerId);
          setVal(pointerToVal(e));
        });
        tube.addEventListener('pointermove', (e) => {
          if (!tube.hasPointerCapture(e.pointerId)) return;
          setVal(pointerToVal(e));
        });
        tube.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowUp') { e.preventDefault(); setVal(val + 8); }
          if (e.key === 'ArrowDown') { e.preventDefault(); setVal(val - 8); }
        });

        wrap.appendChild(col);
        return { liq, setVal };
      });

      function applyScene(name) {
        const s = SCENES[name];
        sceneIdx = sceneKeys.indexOf(name);
        presetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.scene === name));
        tubeCtrls.forEach((t, i) => {
          t.liq.style.background = s.grad;
          t.liq.style.boxShadow = s.glow;
          t.setVal(s.vals[i]);
        });
      }

      presetBtns.forEach((b) => b.addEventListener('click', () => applyScene(b.dataset.scene)));
      actionBtn.addEventListener('click', () => applyScene(sceneKeys[(sceneIdx + 1) % sceneKeys.length]));
      applyScene('dawn');
    },
  });

  /* ========================================================================
     12. PRISM — REAL LIGHT RAINBOW COLOR PICKER
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'prism',
    num: '12',
    shortTitle: 'Prism Picker',
    title: 'Prism — Optical Light Color Picker',
    tag: 'Optics · Real Refraction',
    category: 'fluid-canvas',
    desc: 'Rotate the triangular glass crystal to steer a crisp beam of white light into a spectral rainbow fanning across an optical slit — picking exact live HSL/HEX colors straight from refracted light.',
    actionLabel: 'Sweep spectrum',
    stageClass: 'stage-prism',
    stageHtml: `
      <canvas class="prism-canvas" id="prismCanvas"></canvas>
      <button class="prism-swatch-pill" id="prismSwatchBtn" type="button" title="Copy color">
        <span class="prism-swatch-dot" id="prismDot"></span>
        <span id="prismHex">#38BDF8</span>
      </button>
      <div class="stage-overlay-bar">
        <span class="stage-chip">Drag horizontally to rotate the glass prism &amp; tune the slit color</span>
      </div>
    `,
    init({ stage, actionBtn, isVisible }) {
      const canvas = stage.querySelector('#prismCanvas');
      const ctx = canvas.getContext('2d');
      const dot = stage.querySelector('#prismDot');
      const hexLabel = stage.querySelector('#prismHex');
      const swatchBtn = stage.querySelector('#prismSwatchBtn');

      let angle = 0.08;
      let targetAngle = 0.08;
      let dragging = false;
      let lastX = 0;
      let currentHex = '#38BDF8';

      function hslToHex(h, s, l) {
        s /= 100; l /= 100;
        const a = s * Math.min(l, 1 - l);
        const f = (n) => {
          const k = (n + h / 30) % 12;
          const c = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
          return Math.round(255 * c).toString(16).padStart(2, '0');
        };
        return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
      }

      function resize() {
        const r = stage.getBoundingClientRect();
        if (r.width < 10) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(r.width * dpr);
        canvas.height = Math.floor(r.height * dpr);
      }

      canvas.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        dragging = true;
        lastX = e.clientX;
        canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!dragging || !canvas.hasPointerCapture(e.pointerId)) return;
        targetAngle = clamp(targetAngle + (e.clientX - lastX) * 0.008, -0.58, 0.58);
        lastX = e.clientX;
      });
      const stop = () => { dragging = false; };
      canvas.addEventListener('pointerup', stop);
      canvas.addEventListener('lostpointercapture', stop);

      actionBtn.addEventListener('click', () => {
        targetAngle = targetAngle > 0.25 ? -0.45 : targetAngle + 0.28;
      });
      swatchBtn.addEventListener('click', () => {
        if (navigator.clipboard) navigator.clipboard.writeText(currentHex).catch(() => {});
        hexLabel.textContent = 'Copied!';
        setTimeout(() => { hexLabel.textContent = currentHex; }, 850);
      });

      window.addEventListener('resize', resize);
      resize();

      function tick() {
        if (isVisible()) {
          angle = lerp(angle, targetAngle, 0.14);
          const w = canvas.width;
          const h = canvas.height;
          if (w > 10) {
            ctx.clearRect(0, 0, w, h);
            const cx = w * 0.44;
            const cy = h * 0.5;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);

            // Incoming white optical beam from left
            ctx.save();
            ctx.strokeStyle = 'rgba(255,255,255,0.92)';
            ctx.lineWidth = 4 * dpr;
            ctx.shadowColor = 'rgba(255,255,255,0.85)';
            ctx.shadowBlur = 18 * dpr;
            ctx.beginPath();
            ctx.moveTo(0, cy + 40 * dpr);
            ctx.lineTo(cx - 28 * dpr, cy);
            ctx.stroke();
            ctx.restore();

            // Spectral dispersion fan exiting right side of prism
            const fanCenterY = cy + angle * 170 * dpr;
            const slitX = w * 0.85;
            const slitY = cy;
            const spectrum = [
              { hue: 0, off: -64 }, { hue: 32, off: -42 }, { hue: 56, off: -22 },
              { hue: 130, off: 0 }, { hue: 196, off: 22 }, { hue: 245, off: 44 }, { hue: 286, off: 66 },
            ];
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            spectrum.forEach((ray) => {
              const targetY = fanCenterY + ray.off * dpr;
              const g = ctx.createLinearGradient(cx + 18 * dpr, cy, slitX + 40 * dpr, targetY);
              g.addColorStop(0, `hsla(${ray.hue}, 96%, 64%, 0.72)`);
              g.addColorStop(1, `hsla(${ray.hue}, 96%, 58%, 0.12)`);
              ctx.strokeStyle = g;
              ctx.lineWidth = 18 * dpr;
              ctx.beginPath();
              ctx.moveTo(cx + 12 * dpr, cy);
              ctx.lineTo(w, targetY);
              ctx.stroke();
            });
            ctx.restore();

            // Compute picked hue at slit position
            const slitOffset = (slitY - fanCenterY) / (66 * dpr);
            const pickedHue = Math.round(clamp((slitOffset * 0.5 + 0.5) * 290, 0, 320));
            currentHex = hslToHex(pickedHue, 92, 58);
            dot.style.background = currentHex;
            if (hexLabel.textContent !== 'Copied!') hexLabel.textContent = currentHex;

            // Optical slit indicator on right
            ctx.save();
            ctx.strokeStyle = 'rgba(255,255,255,0.22)';
            ctx.lineWidth = 2 * dpr;
            ctx.beginPath();
            ctx.moveTo(slitX, 36 * dpr);
            ctx.lineTo(slitX, slitY - 16 * dpr);
            ctx.moveTo(slitX, slitY + 16 * dpr);
            ctx.lineTo(slitX, h - 54 * dpr);
            ctx.stroke();

            ctx.fillStyle = currentHex;
            ctx.shadowColor = currentHex;
            ctx.shadowBlur = 22 * dpr;
            ctx.beginPath();
            ctx.arc(slitX, slitY, 8 * dpr, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Faceted Glass Triangular Prism
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(angle);
            const rTri = 68 * dpr;
            ctx.beginPath();
            for (let i = 0; i < 3; i++) {
              const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
              const px = Math.cos(a) * rTri;
              const py = Math.sin(a) * rTri;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            const pg = ctx.createLinearGradient(-rTri, -rTri, rTri, rTri);
            pg.addColorStop(0, 'rgba(255,255,255,0.34)');
            pg.addColorStop(0.5, 'rgba(180,215,255,0.12)');
            pg.addColorStop(1, 'rgba(255,255,255,0.28)');
            ctx.fillStyle = pg;
            ctx.fill();
            ctx.lineWidth = 2 * dpr;
            ctx.strokeStyle = 'rgba(255,255,255,0.72)';
            ctx.stroke();
            ctx.restore();
          }
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    },
  });

  /* ========================================================================
     13. SUBSCRIPTION STRING CUTTER
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'strings',
    num: '13',
    shortTitle: 'String Cutter',
    title: 'Subscription String Cutter',
    tag: 'Slash Gesture · Gravity Drop',
    category: 'tactile-3d',
    desc: 'Every recurring subscription hangs on a tensioned string above a cancel basket. Swipe a glowing blade across any string (or tap a tag) to sever it and watch your monthly savings climb.',
    actionLabel: 'Restore strings',
    stageClass: 'stage-strings',
    stageHtml: `
      <canvas class="strings-canvas" id="stringsCanvas"></canvas>
      <div class="strings-rack" id="stringsRack"></div>
      <div class="sub-basket">
        <span class="sub-basket-label">Cancel Basket · Saved</span>
        <span class="sub-saved" id="subSaved">$0 / mo</span>
      </div>
      <div class="stage-overlay-bar stage-overlay-light">
        <span class="stage-chip stage-chip-light">Swipe across any string or click a card to cancel</span>
      </div>
    `,
    init({ stage, actionBtn }) {
      const rack = stage.querySelector('#stringsRack');
      const savedEl = stage.querySelector('#subSaved');
      const canvas = stage.querySelector('#stringsCanvas');
      const ctx = canvas.getContext('2d');

      const SUBS = [
        { name: 'Stream+', price: 18, color: '#e11d48', ico: '▶' },
        { name: 'Cloud 2TB', price: 10, color: '#2563eb', ico: '☁' },
        { name: 'Pro Suite', price: 24, color: '#059669', ico: '✦' },
        { name: 'Hi-Fi', price: 12, color: '#d97706', ico: '♫' },
      ];

      let saved = 0;
      const pendants = SUBS.map((s) => {
        const el = document.createElement('div');
        el.className = 'sub-pendant';
        el.innerHTML = `
          <div class="sub-string" title="Cut string"></div>
          <button class="sub-tag" type="button" aria-label="Cancel ${s.name} ($${s.price}/mo)">
            <span class="sub-icon" style="background:${s.color}">${s.ico}</span>
            <span class="sub-name">${s.name}</span>
            <span class="sub-price">$${s.price}/mo</span>
          </button>
        `;
        const cut = () => {
          if (el.classList.contains('is-cut')) return;
          el.classList.add('is-cut');
          saved += s.price;
          savedEl.textContent = `$${saved} / mo`;
        };
        el.querySelector('.sub-tag').addEventListener('click', cut);
        el.querySelector('.sub-string').addEventListener('click', cut);
        rack.appendChild(el);
        return { el, cut };
      });

      // Glowing slash blade trail on pointer drag
      let trail = [];
      let slashing = false;
      function syncSize() {
        const r = stage.getBoundingClientRect();
        canvas.width = r.width;
        canvas.height = r.height;
      }
      syncSize();
      window.addEventListener('resize', syncSize);

      stage.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        slashing = true;
        trail = [];
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', (e) => {
        if (!slashing) return;
        const r = stage.getBoundingClientRect();
        const px = e.clientX - r.left;
        const py = e.clientY - r.top;
        trail.push({ x: px, y: py, life: 1 });
        if (trail.length > 14) trail.shift();

        // Hit-test against strings
        pendants.forEach((p) => {
          const sr = p.el.querySelector('.sub-string').getBoundingClientRect();
          if (e.clientX >= sr.left - 18 && e.clientX <= sr.right + 18 && e.clientY >= sr.top && e.clientY <= sr.bottom + 10) {
            p.cut();
          }
        });
      });
      const endSlash = () => { slashing = false; };
      stage.addEventListener('pointerup', endSlash);
      stage.addEventListener('lostpointercapture', endSlash);

      actionBtn.addEventListener('click', () => {
        saved = 0;
        savedEl.textContent = '$0 / mo';
        pendants.forEach((p) => p.el.classList.remove('is-cut'));
      });

      function drawSlash() {
        if (trail.length > 0) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.save();
          ctx.lineCap = 'round';
          for (let i = 1; i < trail.length; i++) {
            const p0 = trail[i - 1], p1 = trail[i];
            ctx.strokeStyle = `rgba(239, 68, 68, ${(p1.life * 0.85).toFixed(2)})`;
            ctx.lineWidth = p1.life * 5;
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }
          ctx.restore();
          trail.forEach((pt) => { pt.life -= 0.08; });
          trail = trail.filter((pt) => pt.life > 0.04);
          if (trail.length === 0) ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        requestAnimationFrame(drawSlash);
      }
      requestAnimationFrame(drawSlash);
    },
  });

  /* ========================================================================
     14. GOLDEN-RATIO SPIRAL CLOCK (GOLDEN CLOCK)
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'clock',
    num: '14',
    shortTitle: 'Golden Clock',
    title: 'Golden-Ratio Spiral Clock',
    tag: 'Horology · Logarithmic Spiral',
    category: 'fluid-canvas',
    desc: 'An architectural timepiece where numerals spiral inward along a golden-ratio logarithmic curve while the glowing second hand contracts smoothly as it sweeps around the minute.',
    actionLabel: 'Time warp 6×',
    stageClass: 'stage-clock',
    stageHtml: `
      <canvas class="clock-canvas" id="clockCanvas"></canvas>
      <div class="stage-overlay-bar">
        <span class="stage-chip" id="clockChip">Live golden-ratio sweep · Click action for 6× time warp</span>
      </div>
    `,
    init({ stage, actionBtn, isVisible }) {
      const canvas = stage.querySelector('#clockCanvas');
      const ctx = canvas.getContext('2d');
      const chip = stage.querySelector('#clockChip');
      let warp = 1;
      let virtualOffset = 0;

      actionBtn.addEventListener('click', () => {
        warp = warp === 1 ? 6 : 1;
        actionBtn.textContent = warp === 1 ? 'Time warp 6×' : 'Real time 1×';
        chip.textContent = warp === 1 ? 'Live golden-ratio sweep' : '6× logarithmic spiral warp active';
      });

      function resize() {
        const r = stage.getBoundingClientRect();
        if (r.width < 10) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(r.width * dpr);
        canvas.height = Math.floor(r.height * dpr);
      }
      window.addEventListener('resize', resize);
      resize();

      let last = performance.now();
      function tick(now) {
        const dt = (now - last) / 1000;
        last = now;
        if (warp > 1) virtualOffset += dt * (warp - 1);

        if (isVisible() && canvas.width > 10) {
          const w = canvas.width, h = canvas.height;
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const cx = w / 2, cy = h / 2;
          const maxR = Math.min(w, h) * 0.37;
          ctx.clearRect(0, 0, w, h);

          // Draw golden logarithmic guide spiral
          ctx.save();
          ctx.strokeStyle = 'rgba(232, 198, 132, 0.24)';
          ctx.lineWidth = 1.4 * dpr;
          ctx.beginPath();
          for (let i = 0; i <= 180; i++) {
            const t = i / 180;
            const ang = -Math.PI / 2 + t * Math.PI * 2;
            const r = maxR * Math.pow(0.46, t);
            const px = cx + Math.cos(ang) * r;
            const py = cy + Math.sin(ang) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          // 12 numerals spiraling inward
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          for (let n = 1; n <= 12; n++) {
            const t = n / 12;
            const ang = -Math.PI / 2 + t * Math.PI * 2;
            const r = maxR * Math.pow(0.46, t);
            const px = cx + Math.cos(ang) * r;
            const py = cy + Math.sin(ang) * r;
            const fs = Math.max(9, (18 - t * 8) * dpr);
            ctx.font = `600 ${fs.toFixed(1)}px Inter, sans-serif`;
            ctx.fillStyle = `rgba(246, 232, 204, ${(0.95 - t * 0.42).toFixed(2)})`;
            ctx.fillText(String(n), px, py);
          }

          const d = new Date(Date.now() + virtualOffset * 1000);
          const secs = d.getSeconds() + d.getMilliseconds() / 1000;
          const mins = d.getMinutes() + secs / 60;
          const hrs = (d.getHours() % 12) + mins / 60;

          // Hour & minute hands
          const drawHand = (ang, len, lw, col) => {
            ctx.strokeStyle = col;
            ctx.lineWidth = lw * dpr;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
            ctx.stroke();
          };
          drawHand(-Math.PI / 2 + (hrs / 12) * Math.PI * 2, maxR * 0.44, 4, '#f3e5c8');
          drawHand(-Math.PI / 2 + (mins / 60) * Math.PI * 2, maxR * 0.66, 2.5, 'rgba(243,229,200,0.8)');

          // Golden-ratio shrinking sweeping second hand!
          const sFrac = (secs % 60) / 60;
          const sAng = -Math.PI / 2 + sFrac * Math.PI * 2;
          const sLen = maxR * Math.pow(0.46, sFrac);
          ctx.shadowColor = 'rgba(251, 191, 36, 0.85)';
          ctx.shadowBlur = 14 * dpr;
          drawHand(sAng, sLen, 2.2, '#fbbf24');

          // Glowing orb at tip tracking the spiral
          ctx.fillStyle = '#fef3c7';
          ctx.beginPath();
          ctx.arc(cx + Math.cos(sAng) * sLen, cy + Math.sin(sAng) * sLen, 4 * dpr, 0, Math.PI * 2);
          ctx.fill();

          // Center pinion
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(cx, cy, 4.5 * dpr, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    },
  });

  /* ========================================================================
     15. LIQUID BATTERY NEON DROP (LIQUID)
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'battery',
    num: '15',
    shortTitle: 'Liquid Battery',
    title: 'Liquid Neon Battery Drop',
    tag: 'Fluid Canvas · Neon Meniscus',
    category: 'fluid-canvas',
    desc: 'Glowing neon droplets fall from a top notch and fill a glass battery chamber with sloshing liquid waves — shifting dynamically from crimson low-charge through warm amber to electric emerald.',
    actionLabel: 'Drop charge +20%',
    stageClass: 'stage-battery',
    stageHtml: `
      <canvas class="battery-canvas" id="batteryCanvas"></canvas>
      <div class="stage-overlay-bar">
        <span class="stage-chip" id="batChip">Tap stage to drip neon charge into the glass cell</span>
      </div>
    `,
    init({ stage, actionBtn, isVisible }) {
      const canvas = stage.querySelector('#batteryCanvas');
      const ctx = canvas.getContext('2d');
      const chip = stage.querySelector('#batChip');

      let charge = 0.24;
      let displayCharge = 0.24;
      let wavePhase = 0;
      let drops = [];

      function spawnDrop(boost = 0.16) {
        if (charge >= 0.99) charge = 0.12;
        drops.push({ y: 0.1, vy: 0, boost });
      }

      canvas.addEventListener('click', () => spawnDrop(0.18));
      actionBtn.addEventListener('click', () => spawnDrop(0.22));

      function resize() {
        const r = stage.getBoundingClientRect();
        if (r.width < 10) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(r.width * dpr);
        canvas.height = Math.floor(r.height * dpr);
      }
      window.addEventListener('resize', resize);
      resize();

      function chargeColor(c) {
        if (c < 0.35) return { main: '#f43f5e', glow: 'rgba(244,63,94,0.65)', top: '#fda4af' };
        if (c < 0.7) return { main: '#f59e0b', glow: 'rgba(245,158,11,0.65)', top: '#fde68a' };
        return { main: '#10b981', glow: 'rgba(16,185,129,0.7)', top: '#6ee7b7' };
      }

      let autoClock = 0;
      function tick() {
        if (isVisible() && canvas.width > 10) {
          const w = canvas.width, h = canvas.height;
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          ctx.clearRect(0, 0, w, h);

          autoClock++;
          if (MatteoLab.isAutoDemo() && autoClock % 95 === 0) spawnDrop(0.14);

          wavePhase += 0.08;
          displayCharge = lerp(displayCharge, charge, 0.09);
          const col = chargeColor(displayCharge);

          // Top Dynamic Island emitter notch
          ctx.fillStyle = '#040507';
          ctx.beginPath();
          ctx.roundRect(w * 0.5 - 52 * dpr, 16 * dpr, 104 * dpr, 24 * dpr, 12 * dpr);
          ctx.fill();

          // Battery glass vessel centered
          const bw = 132 * dpr, bh = 216 * dpr;
          const bx = w * 0.5 - bw * 0.5, by = h * 0.5 - bh * 0.44;
          const levelY = by + bh - displayCharge * (bh - 14 * dpr) - 6 * dpr;

          // Update & draw falling glowing droplets
          drops.forEach((d) => {
            d.vy += 0.0022;
            d.y += d.vy;
            const dy = d.y * h;
            ctx.save();
            ctx.fillStyle = col.main;
            ctx.shadowColor = col.glow;
            ctx.shadowBlur = 16 * dpr;
            ctx.beginPath();
            ctx.ellipse(w * 0.5, dy, 6.5 * dpr, 11 * dpr, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            if (dy >= levelY) {
              charge = clamp(charge + d.boost, 0.12, 1);
              d.hit = true;
            }
          });
          drops = drops.filter((d) => !d.hit);

          // Clip inside glass cell & draw sloshing neon liquid
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(bx + 4 * dpr, by + 4 * dpr, bw - 8 * dpr, bh - 8 * dpr, 26 * dpr);
          ctx.clip();

          ctx.fillStyle = col.main;
          ctx.shadowColor = col.glow;
          ctx.shadowBlur = 24 * dpr;
          ctx.beginPath();
          ctx.moveTo(bx, by + bh);
          for (let x = 0; x <= bw; x += 4 * dpr) {
            const wy = levelY + Math.sin(x * 0.045 + wavePhase) * 5 * dpr + Math.cos(x * 0.025 - wavePhase * 1.3) * 2.5 * dpr;
            ctx.lineTo(bx + x, wy);
          }
          ctx.lineTo(bx + bw, by + bh);
          ctx.closePath();
          ctx.fill();

          // Glowing bright meniscus crest
          ctx.strokeStyle = col.top;
          ctx.lineWidth = 2.5 * dpr;
          ctx.beginPath();
          for (let x = 0; x <= bw; x += 4 * dpr) {
            const wy = levelY + Math.sin(x * 0.045 + wavePhase) * 5 * dpr;
            if (x === 0) ctx.moveTo(bx + x, wy);
            else ctx.lineTo(bx + x, wy);
          }
          ctx.stroke();
          ctx.restore();

          // Glass outer shell & specular tube reflection
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 2.2 * dpr;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, 30 * dpr);
          ctx.stroke();

          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.beginPath();
          ctx.roundRect(bx + 12 * dpr, by + 16 * dpr, 10 * dpr, bh - 32 * dpr, 6 * dpr);
          ctx.fill();

          // Percentage digit readout
          const pct = Math.round(displayCharge * 100);
          ctx.font = `700 ${34 * dpr}px Inter, sans-serif`;
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = 'rgba(0,0,0,0.45)';
          ctx.shadowBlur = 10 * dpr;
          ctx.fillText(`${pct}%`, w * 0.5, by + bh * 0.52);
          ctx.shadowBlur = 0;
          chip.textContent = `Battery ${pct}% · Click stage to drop neon charge`;
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    },
  });

  /* ========================================================================
     16. DYNAMIC ISLAND LIVE MORPH (ISLAND)
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'island',
    num: '16',
    shortTitle: 'Dynamic Island',
    title: 'Dynamic Island Live Morph',
    tag: 'Spring Morph · 6 Live States',
    category: 'elastic',
    desc: 'One obsidian pill springs fluidly across six real-time live activities: Idle, Now Playing with synced EQ, Timer countdown, Incoming Call, Ride ETA, and AirDrop transfer.',
    actionLabel: 'Next activity',
    stageClass: 'stage-island',
    stageHtml: `
      <div class="di-pill" id="diPill" data-mode="music" aria-live="polite">
        <div class="di-body" id="diBody"></div>
      </div>
      <div class="di-modes" id="diModes">
        <button class="di-mode-btn" type="button" data-mode="idle">Idle</button>
        <button class="di-mode-btn is-active" type="button" data-mode="music">Music</button>
        <button class="di-mode-btn" type="button" data-mode="timer">Timer</button>
        <button class="di-mode-btn" type="button" data-mode="call">Call</button>
        <button class="di-mode-btn" type="button" data-mode="ride">Ride</button>
        <button class="di-mode-btn" type="button" data-mode="airdrop">AirDrop</button>
      </div>
      <div class="stage-overlay-bar stage-overlay-light">
        <span class="stage-chip stage-chip-light">Tap any activity pill to spring-morph the island</span>
      </div>
    `,
    init({ stage, actionBtn }) {
      const pill = stage.querySelector('#diPill');
      const body = stage.querySelector('#diBody');
      const btns = Array.from(stage.querySelectorAll('.di-mode-btn'));
      const modes = ['idle', 'music', 'timer', 'call', 'ride', 'airdrop'];
      let idx = 1;
      let timerSec = 264;

      const render = (m) => {
        pill.dataset.mode = m;
        btns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === m));
        if (m === 'idle') {
          body.innerHTML = `<span style="width:10px;height:10px;border-radius:50%;background:#1e293b"></span><span style="width:10px;height:10px;border-radius:50%;background:#1e3a5f"></span>`;
        } else if (m === 'music') {
          body.innerHTML = `<span style="display:flex;align-items:center;gap:10px"><span style="width:34px;height:34px;border-radius:9px;background:linear-gradient(135deg,#38bdf8,#6366f1);display:inline-flex;align-items:center;justify-content:center">♪</span><span><strong style="display:block;font-size:12.5px">Midnight Satin</strong><span style="font-size:10.5px;color:#94a3b8">Matteo FM</span></span></span><span class="di-eq"><i></i><i></i><i></i><i></i></span>`;
        } else if (m === 'timer') {
          const mm = Math.floor(timerSec / 60), ss = String(timerSec % 60).padStart(2, '0');
          body.innerHTML = `<span style="color:#fbbf24;font-size:12px;font-weight:700">◔ Timer</span><span id="diClock" style="font-size:20px;font-weight:700;color:#fbbf24;font-variant-numeric:tabular-nums">${mm}:${ss}</span>`;
        } else if (m === 'call') {
          body.innerHTML = `<span style="display:flex;align-items:center;gap:10px"><span style="width:36px;height:36px;border-radius:50%;background:#334155;display:inline-flex;align-items:center;justify-content:center;font-weight:700">M</span><span><strong style="display:block;font-size:13px">Matteo</strong><span style="font-size:10.5px;color:#94a3b8">iPhone · Calling</span></span></span><span style="display:flex;gap:7px"><span style="width:32px;height:32px;border-radius:50%;background:#ef4444;display:inline-flex;align-items:center;justify-content:center">✕</span><span style="width:32px;height:32px;border-radius:50%;background:#22c55e;display:inline-flex;align-items:center;justify-content:center">✓</span></span>`;
        } else if (m === 'ride') {
          body.innerHTML = `<span><strong style="display:block;font-size:12.5px">Driver arriving</strong><span style="font-size:10.5px;color:#94a3b8">Silver Model Y · 7KTX</span></span><span style="font-size:14px;font-weight:800;color:#38bdf8">2 min</span>`;
        } else if (m === 'airdrop') {
          body.innerHTML = `<span style="display:flex;align-items:center;gap:10px"><span style="width:30px;height:30px;border-radius:50%;border:2.5px solid #38bdf8;border-top-color:transparent;display:inline-block"></span><span style="font-size:12.5px;font-weight:600">Archive.zip</span></span><span style="font-size:12px;color:#38bdf8;font-weight:700">84%</span>`;
        }
      };

      btns.forEach((b) => b.addEventListener('click', () => {
        idx = modes.indexOf(b.dataset.mode);
        render(b.dataset.mode);
      }));
      actionBtn.addEventListener('click', () => {
        idx = (idx + 1) % modes.length;
        render(modes[idx]);
      });

      setInterval(() => {
        if (pill.dataset.mode === 'timer') {
          timerSec = timerSec > 1 ? timerSec - 1 : 264;
          const clk = body.querySelector('#diClock');
          if (clk) clk.textContent = `${Math.floor(timerSec / 60)}:${String(timerSec % 60).padStart(2, '0')}`;
        }
      }, 1000);
      render('music');
    },
  });

  /* ========================================================================
     17. HINOKI BATH WATER CAUSTIC RIPPLE
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'hinoki',
    num: '17',
    shortTitle: 'Hinoki Water',
    title: 'Hinoki Bath Caustic Ripples',
    tag: 'Fluid Canvas · Caustic Rings',
    category: 'fluid-canvas',
    desc: 'Warm cedar planks submerged beneath calm spring water. Tap or glide across the surface to emit expanding concentric caustic rings that refract light across the hinoki wood grain.',
    actionLabel: 'Drop pebble',
    stageClass: 'stage-hinoki',
    stageHtml: `
      <canvas class="hinoki-canvas" id="hinokiCanvas"></canvas>
      <div class="stage-overlay-bar">
        <span class="stage-chip">Click or drag across the water to send glowing caustic ripples</span>
      </div>
    `,
    init({ stage, actionBtn, isVisible }) {
      const canvas = stage.querySelector('#hinokiCanvas');
      const ctx = canvas.getContext('2d');
      let ripples = [];

      function addRipple(nx, ny) {
        ripples.push({ x: nx, y: ny, r: 4, maxR: 260, alpha: 0.9 });
      }

      function resize() {
        const r = stage.getBoundingClientRect();
        if (r.width < 10) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(r.width * dpr);
        canvas.height = Math.floor(r.height * dpr);
      }
      window.addEventListener('resize', resize);
      resize();

      let down = false;
      canvas.addEventListener('pointerdown', (e) => {
        down = true;
        const r = canvas.getBoundingClientRect();
        addRipple((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!down) return;
        const r = canvas.getBoundingClientRect();
        if (Math.random() < 0.35) addRipple((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
      });
      window.addEventListener('pointerup', () => { down = false; });
      actionBtn.addEventListener('click', () => addRipple(0.35 + Math.random() * 0.3, 0.35 + Math.random() * 0.3));

      let frame = 0;
      function tick() {
        if (isVisible() && canvas.width > 10) {
          const w = canvas.width, h = canvas.height;
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          frame++;
          if (MatteoLab.isAutoDemo() && frame % 110 === 0) {
            addRipple(0.3 + Math.random() * 0.4, 0.32 + Math.random() * 0.34);
          }

          // Warm hinoki cypress wood slats backdrop
          const plankCount = 7;
          const ph = h / plankCount;
          for (let i = 0; i < plankCount; i++) {
            const g = ctx.createLinearGradient(0, i * ph, w, (i + 1) * ph);
            const shade = i % 2 === 0 ? '#c89b66' : '#bd8f5a';
            const shade2 = i % 2 === 0 ? '#b2834e' : '#a97a46';
            g.addColorStop(0, shade);
            g.addColorStop(1, shade2);
            ctx.fillStyle = g;
            ctx.fillRect(0, i * ph, w, ph);
            ctx.fillStyle = 'rgba(72, 46, 20, 0.25)';
            ctx.fillRect(0, i * ph, w, 1.5 * dpr);
          }

          // Soft sunlit aqua tint glaze
          const waterG = ctx.createRadialGradient(w * 0.3, h * 0.25, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
          waterG.addColorStop(0, 'rgba(186, 240, 242, 0.26)');
          waterG.addColorStop(1, 'rgba(26, 62, 72, 0.34)');
          ctx.fillStyle = waterG;
          ctx.fillRect(0, 0, w, h);

          // Expanding luminous caustic rings
          ripples.forEach((rp) => {
            rp.r += 2.6 * dpr;
            rp.alpha *= 0.978;
            const cx = rp.x * w, cy = rp.y * h;
            ctx.save();
            ctx.strokeStyle = `rgba(255, 252, 238, ${(rp.alpha * 0.85).toFixed(3)})`;
            ctx.lineWidth = 3 * dpr;
            ctx.shadowColor = 'rgba(255, 248, 224, 0.85)';
            ctx.shadowBlur = 10 * dpr;
            ctx.beginPath();
            ctx.arc(cx, cy, rp.r, 0, Math.PI * 2);
            ctx.stroke();

            if (rp.r > 22 * dpr) {
              ctx.strokeStyle = `rgba(180, 245, 255, ${(rp.alpha * 0.45).toFixed(3)})`;
              ctx.lineWidth = 1.6 * dpr;
              ctx.beginPath();
              ctx.arc(cx, cy, rp.r - 18 * dpr, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.restore();
          });
          ripples = ripples.filter((rp) => rp.alpha > 0.025 && rp.r < Math.max(w, h));
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    },
  });

  /* ========================================================================
     18. FLOE — FROSTED ICE WIPE-TO-THAW MUSIC CARD
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'floe',
    num: '18',
    shortTitle: 'Floe Frost',
    title: 'Floe — Wipe-to-Thaw Frost Cover',
    tag: 'Interactive Mask · Ice Thaw',
    category: 'fluid-canvas',
    desc: 'An album player frozen beneath crystalline winter frost. Rub across the frosted glass with your pointer to melt clear crystal windows revealing the glowing track art beneath.',
    actionLabel: 'Refreeze frost',
    stageClass: 'stage-floe',
    stageHtml: `
      <div class="floe-under">
        <div class="floe-art">❄</div>
        <div class="floe-title">Subzero Reverie</div>
        <div class="floe-artist">Nordic Ambient · 03:42</div>
      </div>
      <canvas class="floe-frost-canvas" id="floeCanvas"></canvas>
      <div class="stage-overlay-bar">
        <span class="stage-chip">Rub across the icy frost to melt &amp; reveal the album art</span>
      </div>
    `,
    init({ stage, actionBtn }) {
      const canvas = stage.querySelector('#floeCanvas');
      const ctx = canvas.getContext('2d');

      function drawFrost() {
        const r = stage.getBoundingClientRect();
        if (r.width < 10) return;
        canvas.width = r.width;
        canvas.height = r.height;
        const w = canvas.width, h = canvas.height;

        ctx.globalCompositeOperation = 'source-over';
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, 'rgba(214, 232, 248, 0.94)');
        g.addColorStop(0.5, 'rgba(186, 214, 238, 0.9)');
        g.addColorStop(1, 'rgba(164, 198, 228, 0.94)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        // Crystalline frost facets & snowflakes
        for (let i = 0; i < 180; i++) {
          ctx.fillStyle = `rgba(255,255,255,${(0.14 + Math.random() * 0.35).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.font = '600 13px Inter, sans-serif';
        ctx.fillStyle = 'rgba(30, 58, 92, 0.65)';
        ctx.textAlign = 'center';
        ctx.fillText('WIPE TO THAW', w / 2, h / 2);
      }

      function meltAt(x, y) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        const rad = ctx.createRadialGradient(x, y, 8, x, y, 44);
        rad.addColorStop(0, 'rgba(0,0,0,1)');
        rad.addColorStop(0.65, 'rgba(0,0,0,0.65)');
        rad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rad;
        ctx.beginPath();
        ctx.arc(x, y, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      let wiping = false;
      canvas.addEventListener('pointerdown', (e) => {
        wiping = true;
        canvas.setPointerCapture(e.pointerId);
        const r = canvas.getBoundingClientRect();
        meltAt(e.clientX - r.left, e.clientY - r.top);
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!wiping) return;
        const r = canvas.getBoundingClientRect();
        meltAt(e.clientX - r.left, e.clientY - r.top);
      });
      const stop = () => { wiping = false; };
      canvas.addEventListener('pointerup', stop);
      canvas.addEventListener('lostpointercapture', stop);
      actionBtn.addEventListener('click', drawFrost);

      window.addEventListener('resize', drawFrost);
      drawFrost();
    },
  });

  /* ========================================================================
     19. PEEL-TO-REVEAL TEAR STRIP CARD (PEEL CARD)
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'peel',
    num: '19',
    shortTitle: 'Peel Strip',
    title: 'Peel-to-Reveal Tear Strip Card',
    tag: 'Tactile Paper · Drag Tear',
    category: 'tactile-3d',
    desc: 'A linen envelope sealed by a perforated metallic tear ribbon. Grab and drag the pull strip rightward past 60% to rip it clean off and reveal the gold-embossed invitation hidden inside.',
    actionLabel: 'Peel / Reseal',
    stageClass: 'stage-peel',
    stageHtml: `
      <div class="peel-envelope" id="peelEnv">
        <span class="peel-inner-badge">Horizon Pavilion · VIP</span>
        <div class="peel-inner-title">You’re Invited</div>
        <div class="peel-inner-sub">Private Motion Preview · Dec 25</div>

        <div class="peel-cover" id="peelCover">
          <div class="peel-strip-track">
            <div class="peel-strip-ribbon" id="peelRibbon" role="button" tabindex="0" aria-label="Drag right to tear open paper strip">
              <span>PULL TO OPEN</span><span>⟶</span>
            </div>
          </div>
        </div>
      </div>
      <div class="stage-overlay-bar stage-overlay-light">
        <span class="stage-chip stage-chip-light" id="peelChip">Drag the golden tear strip right to unseal</span>
      </div>
    `,
    init({ stage, actionBtn }) {
      const env = stage.querySelector('#peelEnv');
      const ribbon = stage.querySelector('#peelRibbon');
      const chip = stage.querySelector('#peelChip');
      let dragging = false, startX = 0, dx = 0;

      function setOpened(open) {
        env.classList.toggle('is-opened', open);
        ribbon.style.transform = open ? 'translateX(115%) rotate(6deg)' : 'translateX(0)';
        chip.textContent = open ? 'Envelope unsealed! Click Reseal to wrap again' : 'Drag the golden tear strip right to unseal';
      }

      ribbon.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        dragging = true;
        startX = e.clientX;
        dx = 0;
        ribbon.setPointerCapture(e.pointerId);
      });
      ribbon.addEventListener('pointermove', (e) => {
        if (!dragging || !ribbon.hasPointerCapture(e.pointerId)) return;
        dx = clamp(e.clientX - startX, 0, 260);
        ribbon.style.transform = `translateX(${dx}px) rotate(${(dx * 0.035).toFixed(1)}deg)`;
      });
      const finish = () => {
        if (!dragging) return;
        dragging = false;
        if (dx > 120 || dx < 4) setOpened(true);
        else ribbon.style.transform = 'translateX(0)';
      };
      ribbon.addEventListener('pointerup', finish);
      ribbon.addEventListener('lostpointercapture', finish);
      actionBtn.addEventListener('click', () => setOpened(!env.classList.contains('is-opened')));
    },
  });

  /* ========================================================================
     20. HOLOGRAPHIC FOIL BOOSTER PACK RIP (TOP FIVE)
     ======================================================================== */
  MatteoLab.mountExhibit({
    id: 'holo',
    num: '20',
    shortTitle: 'Holo Pack',
    title: 'Holographic Foil Pack Rip',
    tag: '3D Tilt · Foil Rip & Fan',
    category: 'tactile-3d',
    desc: 'Iridescent foil booster pack with cursor-tracked specular rainbow glare. Click or swipe to rip the sealed pack open, fanning out 3 holographic collectible cards that flip on tap.',
    actionLabel: 'Rip / Reseal',
    stageClass: 'stage-holo',
    stageHtml: `
      <div class="holo-pack-wrap" id="holoWrap">
        <div class="holo-cards-fan">
          <div class="holo-card" data-idx="0" style="background:linear-gradient(150deg,#0ea5e9,#1e3a8a)">
            <span style="font-size:10px;opacity:0.8">RARE · #01</span>
            <strong style="font-size:16px">Solar Eclipse</strong>
          </div>
          <div class="holo-card" data-idx="1" style="background:linear-gradient(150deg,#f59e0b,#b91c1c)">
            <span style="font-size:10px;opacity:0.85">MYTHIC · #00</span>
            <strong style="font-size:16px">Liquid Glass</strong>
          </div>
          <div class="holo-card" data-idx="2" style="background:linear-gradient(150deg,#10b981,#065f46)">
            <span style="font-size:10px;opacity:0.8">FOIL · #05</span>
            <strong style="font-size:16px">Canvas Tote</strong>
          </div>
        </div>
        <div class="holo-pack" id="holoPack" role="button" tabindex="0" aria-label="Rip open holographic foil pack">
          <div class="holo-tear-top"></div>
          <div>
            <div style="font-size:10px;letter-spacing:0.16em;opacity:0.75">EDITION 2026</div>
            <div style="font-size:22px;font-weight:800;letter-spacing:-0.03em;margin-top:4px">MOTION<br/>FOIL PACK</div>
          </div>
          <div style="font-size:11px;opacity:0.8">3 Holo Studies Inside</div>
        </div>
      </div>
      <div class="stage-overlay-bar">
        <span class="stage-chip" id="holoChip">Hover to tilt foil glare · Click pack to rip open</span>
      </div>
    `,
    init({ stage, actionBtn }) {
      const wrap = stage.querySelector('#holoWrap');
      const pack = stage.querySelector('#holoPack');
      const cards = Array.from(wrap.querySelectorAll('.holo-card'));
      const chip = stage.querySelector('#holoChip');

      stage.addEventListener('pointermove', (e) => {
        if (wrap.classList.contains('is-ripped')) return;
        const r = stage.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        pack.style.transform = `rotateY(${(nx * 26).toFixed(1)}deg) rotateX(${(-ny * 22).toFixed(1)}deg)`;
        pack.style.setProperty('--glare-x', `${(nx * 90).toFixed(0)}%`);
      });
      stage.addEventListener('pointerleave', () => {
        if (!wrap.classList.contains('is-ripped')) pack.style.transform = '';
      });

      function toggleRip() {
        const ripped = wrap.classList.toggle('is-ripped');
        pack.style.transform = '';
        cards.forEach((c) => c.classList.remove('is-flipped'));
        chip.textContent = ripped ? 'Tap any foil card to inspect · Click Reseal to repack' : 'Hover to tilt foil glare · Click pack to rip open';
      }

      pack.addEventListener('click', toggleRip);
      actionBtn.addEventListener('click', toggleRip);
      cards.forEach((c) => {
        c.addEventListener('click', (e) => {
          e.stopPropagation();
          c.classList.toggle('is-flipped');
        });
      });
    },
  });
})();
