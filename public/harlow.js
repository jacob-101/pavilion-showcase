/* ==========================================================================
   Harlow Robotics — Series A Offer & Cap Table Simulator
   - Procedural 60fps Volumetric Amber Light Ribbon Canvas Backdrop
   - 100% Exact Dilution & Exit Math across 3 independent editable offers
   - Draggable "yours" ownership divider, raise slider, valuation stepper,
     pool selector, investor toggles, and draggable semi-circular exit gauge
   ========================================================================== */

(() => {
  // --------------------------------------------------------------------------
  // 1. VOLUMETRIC AMBER LIGHT RIBBON BACKDROP (PURE CODE CANVAS)
  // --------------------------------------------------------------------------
  const canvas = document.getElementById('lightCanvas');
  const ctx = canvas.getContext('2d');
  let cw = 0;
  let ch = 0;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = window.innerWidth;
    ch = window.innerHeight;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function renderLightBackdrop(timeMs) {
    const t = timeMs * 0.00025;
    // Deep warm obsidian base
    ctx.fillStyle = '#070302';
    ctx.fillRect(0, 0, cw, ch);

    // Sweeping giant curved volumetric amber arc (center off-screen bottom-left)
    const cx = cw * 0.04 + Math.sin(t) * 14;
    const cy = ch * 0.72 + Math.cos(t * 0.8) * 10;
    const baseR = Math.max(cw, ch) * 0.76;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // Wide ambient copper-amber atmospheric glow
    const atm = ctx.createRadialGradient(cx, cy, baseR * 0.15, cx, cy, baseR * 1.38);
    atm.addColorStop(0.0, 'rgba(30, 8, 2, 0)');
    atm.addColorStop(0.45, 'rgba(135, 42, 10, 0.36)');
    atm.addColorStop(0.68, 'rgba(218, 86, 22, 0.56)');
    atm.addColorStop(0.82, 'rgba(120, 34, 8, 0.24)');
    atm.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = atm;
    ctx.fillRect(0, 0, cw, ch);

    // Layered concentric volumetric silk light bands sweeping top-left -> bottom-right
    const bands = [
      { rOff: -0.26, width: baseR * 0.22, color: 'rgba(138, 42, 10, 0.24)' },
      { rOff: -0.14, width: baseR * 0.16, color: 'rgba(186, 66, 16, 0.34)' },
      { rOff: -0.05, width: baseR * 0.11, color: 'rgba(232, 96, 28, 0.42)' },
      { rOff: 0.02,  width: baseR * 0.055, color: 'rgba(255, 148, 66, 0.52)' },
      { rOff: 0.055, width: baseR * 0.022, color: 'rgba(255, 206, 142, 0.68)' },
      { rOff: 0.068, width: baseR * 0.008, color: 'rgba(255, 244, 224, 0.88)' },
      { rOff: 0.10,  width: baseR * 0.035, color: 'rgba(220, 86, 22, 0.3)' },
      { rOff: 0.18,  width: baseR * 0.07, color: 'rgba(128, 36, 10, 0.22)' },
    ];

    for (let i = 0; i < bands.length; i++) {
      const b = bands[i];
      const wobble = Math.sin(t * 1.4 + i * 0.9) * 5;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * (0.94 + b.rOff) + wobble, -Math.PI * 0.62, Math.PI * 0.28);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Secondary crisp specular highlight ribbon near top-left edge & bottom-right exit
    const streak1 = ctx.createLinearGradient(cw * 0.12, 0, cw * 0.86, ch);
    streak1.addColorStop(0.0, 'rgba(255, 226, 185, 0.26)');
    streak1.addColorStop(0.45, 'rgba(255, 150, 66, 0.12)');
    streak1.addColorStop(1.0, 'rgba(255, 212, 155, 0.22)');
    ctx.beginPath();
    ctx.arc(cx, cy, baseR * 1.01, -Math.PI * 0.58, Math.PI * 0.22);
    ctx.strokeStyle = streak1;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.restore();
    requestAnimationFrame(renderLightBackdrop);
  }
  requestAnimationFrame(renderLightBackdrop);

  // --------------------------------------------------------------------------
  // 2. CAP TABLE STATE & EXACT FORMULA
  // Existing pre-round ownership (100%):
  //   You = 46%, Owen = 34% (Together = 80%), Team = 12%, Angels = 8%
  // Post-round:
  //   postMoney = preMoney + raise
  //   newInvestorsPct = raise / postMoney
  //   retainedFactor  = 1 - newInvestorsPct - poolPct
  //   youPct    = 0.46 * retainedFactor
  //   owenPct   = 0.34 * retainedFactor
  //   teamPct   = 0.12 * retainedFactor + poolPct
  //   angelsPct = 0.08 * retainedFactor
  // --------------------------------------------------------------------------
  const ARR = 2; // $2M yearly sales
  const LEAD_ICONS = {
    northgate: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M5 17C5 11.5 9.5 7 15 7H19V11H15C11.7 11 9 13.7 9 17H5Z" fill="#EA5823"/><path d="M11 17C11 14.8 12.8 13 15 13H19V17H11Z" fill="#EA5823"/></svg>`,
    tidewater: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M4 14.5C5.6 12.2 7.8 12.2 9.4 14.5C11 12.2 13.2 12.2 14.8 14.5C16.4 12.2 18.6 12.2 20 14.5" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10.5C7.8 8.3 10.2 8.3 12 10.5C13.8 8.3 16.2 8.3 18 10.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity="0.7"/></svg>`,
    fulton: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M12 4L21 19H3L12 4Z" fill="#fff"/><path d="M12 11L16 19H8L12 11Z" fill="#1b1c20"/></svg>`,
  };

  function makeInitialOffers() {
    return {
      northgate: {
        id: 'northgate',
        name: 'Northgate',
        iconClass: 'icon-northgate',
        raise: 8,
        preMoney: 32,
        pool: 5,
        alderOn: true,
        grantOn: true,
        exitVal: 100,
      },
      tidewater: {
        id: 'tidewater',
        name: 'Tidewater',
        iconClass: 'icon-tidewater',
        raise: 10,
        preMoney: 50,
        pool: 5,
        alderOn: true,
        grantOn: true,
        exitVal: 100,
      },
      fulton: {
        id: 'fulton',
        name: 'Fulton',
        iconClass: 'icon-fulton',
        raise: 10,
        preMoney: 30,
        pool: 5,
        alderOn: true,
        grantOn: true,
        exitVal: 100,
      },
    };
  }

  let offers = makeInitialOffers();
  let activeOfferId = 'northgate';
  let displayUnit = 'dollars'; // 'dollars' | 'share'

  function calcMetrics(offer) {
    const postMoney = offer.preMoney + offer.raise;
    const invPct = offer.raise / postMoney;
    const poolPct = offer.pool / 100;
    const retained = Math.max(0.05, 1 - invPct - poolPct);

    const youPct = 0.46 * retained;
    const owenPct = 0.34 * retained;
    const foundersPct = youPct + owenPct;
    const teamPct = 0.12 * retained + poolPct;
    const angelsPct = 0.08 * retained;

    const coInvestors = (offer.alderOn ? 2 : 0) + (offer.grantOn ? 1 : 0);
    const leadCheck = Math.max(0.5, offer.raise - coInvestors);

    return {
      postMoney,
      invPct,
      youPct,
      owenPct,
      foundersPct,
      teamPct,
      angelsPct,
      leadCheck,
    };
  }

  function fmtPct(frac) {
    const v = Math.round(frac * 1000) / 10;
    return Number.isInteger(v) ? `${v}%` : `${v.toFixed(1)}%`;
  }

  function fmtM(millions) {
    const r = Math.round(millions * 10) / 10;
    if (Math.abs(r - Math.round(r)) < 0.05) return `$${Math.round(r)}M`;
    return `$${r.toFixed(1)}M`;
  }

  // --------------------------------------------------------------------------
  // 3. DOM REFERENCES
  // --------------------------------------------------------------------------
  const mainHeadline = document.getElementById('mainHeadline');
  const mainSub = document.getElementById('mainSub');
  const unitShareBtn = document.getElementById('unitShareBtn');
  const unitDollarsBtn = document.getElementById('unitDollarsBtn');
  const offerBtns = Array.from(document.querySelectorAll('#offersRow .offer-pill'));
  const offerPctEls = {
    northgate: document.getElementById('offerPctNorthgate'),
    tidewater: document.getElementById('offerPctTidewater'),
    fulton: document.getElementById('offerPctFulton'),
  };

  const equityBarWrap = document.getElementById('equityBarWrap');
  const segYou = document.getElementById('segYou');
  const segOwen = document.getElementById('segOwen');
  const segTeam = document.getElementById('segTeam');
  const segAngels = document.getElementById('segAngels');
  const segInvestors = document.getElementById('segInvestors');
  const yoursHandle = document.getElementById('yoursHandle');
  const yoursBadge = document.getElementById('yoursBadge');
  const halfMark = document.getElementById('halfMark');

  const shYou = document.getElementById('shYou');
  const shOwen = document.getElementById('shOwen');
  const shTeam = document.getElementById('shTeam');
  const shAngels = document.getElementById('shAngels');
  const valYou = document.getElementById('valYou');
  const valOwen = document.getElementById('valOwen');
  const valTeam = document.getElementById('valTeam');
  const valAngels = document.getElementById('valAngels');
  const valInvestors = document.getElementById('valInvestors');

  const raiseSlider = document.getElementById('raiseSlider');
  const raiseSliderFill = document.getElementById('raiseSliderFill');
  const raiseValEl = document.getElementById('raiseVal');
  const valMinusBtn = document.getElementById('valMinusBtn');
  const valPlusBtn = document.getElementById('valPlusBtn');
  const companyValText = document.getElementById('companyValText');
  const multipleText = document.getElementById('multipleText');
  const poolBtns = Array.from(document.querySelectorAll('#poolSeg .pool-btn'));

  const leadIconWrap = document.getElementById('leadIconWrap');
  const leadNameEl = document.getElementById('leadName');
  const leadCheckEl = document.getElementById('leadCheck');
  const alderRow = document.getElementById('alderRow');
  const alderCheckEl = document.getElementById('alderCheck');
  const alderToggle = document.getElementById('alderToggle');
  const grantRow = document.getElementById('grantRow');
  const grantCheckEl = document.getElementById('grantCheck');
  const grantToggle = document.getElementById('grantToggle');

  const exitGaugeWrap = document.getElementById('exitGaugeWrap');
  const gaugeTicksG = document.getElementById('gaugeTicks');
  const gaugeKnob = document.getElementById('gaugeKnob');
  const gaugeKnobGlow = document.getElementById('gaugeKnobGlow');
  const exitValText = document.getElementById('exitValText');
  const payoutYou = document.getElementById('payoutYou');
  const payoutOwen = document.getElementById('payoutOwen');
  const payoutInv = document.getElementById('payoutInv');

  const startOverBtn = document.getElementById('startOverBtn');
  const sendOfferBtn = document.getElementById('sendOfferBtn');
  const toastEl = document.getElementById('harlowToast');

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-open');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-open'), 2400);
  }

  // --------------------------------------------------------------------------
  // 4. BUILD 48-TICK SEMI-CIRCULAR EXIT GAUGE SVG
  // --------------------------------------------------------------------------
  const GAUGE_TICKS = 48;
  const GCX = 120;
  const GCY = 114;
  const GR_INNER = 80;
  const GR_OUTER = 94;
  const GR_KNOB = 72;
  const MIN_EXIT = 40;
  const MAX_EXIT = 300;
  const gaugeTickEls = [];

  for (let i = 0; i < GAUGE_TICKS; i++) {
    const frac = i / (GAUGE_TICKS - 1);
    const angle = Math.PI + frac * Math.PI; // 180deg (left) -> 360deg (right)
    const x1 = GCX + GR_INNER * Math.cos(angle);
    const y1 = GCY + GR_INNER * Math.sin(angle);
    const x2 = GCX + GR_OUTER * Math.cos(angle);
    const y2 = GCY + GR_OUTER * Math.sin(angle);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x1.toFixed(2));
    line.setAttribute('y1', y1.toFixed(2));
    line.setAttribute('x2', x2.toFixed(2));
    line.setAttribute('y2', y2.toFixed(2));
    line.setAttribute('class', 'gauge-tick');
    gaugeTicksG.appendChild(line);
    gaugeTickEls.push(line);
  }

  // --------------------------------------------------------------------------
  // 5. FULL RENDER SYNC
  // --------------------------------------------------------------------------
  function render() {
    const offer = offers[activeOfferId];
    const m = calcMetrics(offer);

    // Update all 3 top offer card percentages
    Object.values(offers).forEach((o) => {
      const om = calcMetrics(o);
      offerPctEls[o.id].textContent = fmtPct(om.foundersPct);
    });
    offerBtns.forEach((btn) => {
      const sel = btn.dataset.offer === activeOfferId;
      btn.classList.toggle('is-selected', sel);
      btn.setAttribute('aria-checked', String(sel));
    });

    // Headline & dynamic subcopy (switches cleanly below 50% ownership!)
    const keepStr = fmtPct(m.foundersPct);
    mainHeadline.textContent = `You and Owen keep ${keepStr}.`;
    if (m.foundersPct < 0.5) {
      mainSub.textContent = 'Less than half, so together you could be outvoted.';
      mainSub.classList.add('is-warning');
    } else {
      mainSub.textContent = `Together you own 80% today. This round sells ${fmtPct(m.invPct)} for ${fmtM(offer.raise)}.`;
      mainSub.classList.remove('is-warning');
    }

    // Unit toggle
    unitShareBtn.classList.toggle('is-active', displayUnit === 'share');
    unitDollarsBtn.classList.toggle('is-active', displayUnit === 'dollars');
    unitShareBtn.setAttribute('aria-checked', String(displayUnit === 'share'));
    unitDollarsBtn.setAttribute('aria-checked', String(displayUnit === 'dollars'));

    // Equity segments
    segYou.style.flex = `${(m.youPct * 100).toFixed(3)} 0 0%`;
    segOwen.style.flex = `${(m.owenPct * 100).toFixed(3)} 0 0%`;
    segTeam.style.flex = `${(m.teamPct * 100).toFixed(3)} 0 0%`;
    segAngels.style.flex = `${(m.angelsPct * 100).toFixed(3)} 0 0%`;
    segInvestors.style.flex = `${(m.invPct * 100).toFixed(3)} 0 0%`;

    const foundersLeftPct = m.foundersPct * 100;
    yoursHandle.style.left = `${foundersLeftPct.toFixed(2)}%`;
    yoursHandle.setAttribute('aria-valuenow', String(Math.round(foundersLeftPct)));
    yoursBadge.textContent = `${keepStr} yours`;
    halfMark.style.opacity = Math.abs(foundersLeftPct - 50) < 7 ? '0.28' : '1';

    // Align stakeholder labels beneath their bars on desktop
    if (window.innerWidth > 900) {
      shYou.style.left = '0%';
      shOwen.style.left = `${(m.youPct * 100 + 0.5).toFixed(2)}%`;
      shTeam.style.left = `${(m.foundersPct * 100 + 0.6).toFixed(2)}%`;
      shAngels.style.left = `${((m.foundersPct + m.teamPct) * 100 + 0.8).toFixed(2)}%`;
    }

    if (displayUnit === 'dollars') {
      valYou.textContent = fmtM(m.postMoney * m.youPct);
      valOwen.textContent = fmtM(m.postMoney * m.owenPct);
      valTeam.textContent = fmtM(m.postMoney * m.teamPct);
      valAngels.textContent = fmtM(m.postMoney * m.angelsPct);
      valInvestors.textContent = fmtM(offer.raise);
    } else {
      valYou.textContent = fmtPct(m.youPct);
      valOwen.textContent = fmtPct(m.owenPct);
      valTeam.textContent = fmtPct(m.teamPct);
      valAngels.textContent = fmtPct(m.angelsPct);
      valInvestors.textContent = fmtPct(m.invPct);
    }

    // Card 1: The Round
    raiseSlider.value = String(offer.raise);
    raiseValEl.textContent = fmtM(offer.raise);
    const sliderFrac = (offer.raise - Number(raiseSlider.min)) / (Number(raiseSlider.max) - Number(raiseSlider.min));
    raiseSliderFill.style.width = `${Math.max(0, Math.min(100, sliderFrac * 100)).toFixed(1)}%`;

    companyValText.textContent = `$${offer.preMoney}M`;
    const mult = offer.preMoney / ARR;
    const multStr = Number.isInteger(mult) ? String(mult) : mult.toFixed(1);
    multipleText.textContent = `${multStr} times yearly sales of $${ARR}M`;

    poolBtns.forEach((btn) => {
      const act = Number(btn.dataset.pool) === offer.pool;
      btn.classList.toggle('is-active', act);
      btn.setAttribute('aria-checked', String(act));
    });

    // Card 2: Who is paying
    leadIconWrap.className = `inv-badge ${offer.iconClass}`;
    leadIconWrap.innerHTML = LEAD_ICONS[offer.id];
    leadNameEl.textContent = offer.name;
    leadCheckEl.textContent = fmtM(m.leadCheck);

    alderRow.classList.toggle('is-off', !offer.alderOn);
    alderToggle.classList.toggle('is-on', offer.alderOn);
    alderToggle.setAttribute('aria-checked', String(offer.alderOn));
    alderCheckEl.textContent = offer.alderOn ? '$2M' : '$0M';

    grantRow.classList.toggle('is-off', !offer.grantOn);
    grantToggle.classList.toggle('is-on', offer.grantOn);
    grantToggle.setAttribute('aria-checked', String(offer.grantOn));
    grantCheckEl.textContent = offer.grantOn ? '$1M' : '$0M';

    // Card 3: Exit Gauge
    // Non-linear perceptual feel so $100M sits gracefully around ~62% of arc just like the reference!
    const exitNorm = (Math.log(offer.exitVal) - Math.log(MIN_EXIT)) / (Math.log(MAX_EXIT) - Math.log(MIN_EXIT));
    const clampedNorm = Math.max(0, Math.min(1, exitNorm));
    const litCount = Math.round(clampedNorm * GAUGE_TICKS);
    gaugeTickEls.forEach((el, idx) => el.classList.toggle('is-lit', idx < litCount));

    const knobAngle = Math.PI + clampedNorm * Math.PI;
    const kx = GCX + GR_KNOB * Math.cos(knobAngle);
    const ky = GCY + GR_KNOB * Math.sin(knobAngle);
    gaugeKnob.setAttribute('cx', kx.toFixed(2));
    gaugeKnob.setAttribute('cy', ky.toFixed(2));
    gaugeKnobGlow.setAttribute('cx', kx.toFixed(2));
    gaugeKnobGlow.setAttribute('cy', ky.toFixed(2));

    exitValText.textContent = `$${Math.round(offer.exitVal)}M`;
    payoutYou.textContent = fmtM(offer.exitVal * m.youPct);
    payoutOwen.textContent = fmtM(offer.exitVal * m.owenPct);
    payoutInv.textContent = fmtM(offer.exitVal * m.invPct);

    // Footer CTA
    sendOfferBtn.textContent = `Send to ${offer.name}`;
  }

  // --------------------------------------------------------------------------
  // 6. INTERACTIONS
  // --------------------------------------------------------------------------
  unitShareBtn.addEventListener('click', () => {
    displayUnit = 'share';
    render();
  });
  unitDollarsBtn.addEventListener('click', () => {
    displayUnit = 'dollars';
    render();
  });

  offerBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeOfferId = btn.dataset.offer;
      render();
    });
  });

  raiseSlider.addEventListener('input', () => {
    const offer = offers[activeOfferId];
    const minNeeded = (offer.alderOn ? 2 : 0) + (offer.grantOn ? 1 : 0) + 0.5;
    offer.raise = Math.max(minNeeded, parseFloat(raiseSlider.value));
    render();
  });

  valMinusBtn.addEventListener('click', () => {
    const offer = offers[activeOfferId];
    offer.preMoney = Math.max(12, offer.preMoney - 2);
    render();
  });
  valPlusBtn.addEventListener('click', () => {
    const offer = offers[activeOfferId];
    offer.preMoney = Math.min(100, offer.preMoney + 2);
    render();
  });

  poolBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      offers[activeOfferId].pool = Number(btn.dataset.pool);
      render();
    });
  });

  alderToggle.addEventListener('click', () => {
    const offer = offers[activeOfferId];
    offer.alderOn = !offer.alderOn;
    const minNeeded = (offer.alderOn ? 2 : 0) + (offer.grantOn ? 1 : 0) + 0.5;
    if (offer.raise < minNeeded) offer.raise = minNeeded;
    render();
  });

  grantToggle.addEventListener('click', () => {
    const offer = offers[activeOfferId];
    offer.grantOn = !offer.grantOn;
    const minNeeded = (offer.alderOn ? 2 : 0) + (offer.grantOn ? 1 : 0) + 0.5;
    if (offer.raise < minNeeded) offer.raise = minNeeded;
    render();
  });

  // Dragging the glowing white "60% yours" divider solves for exact raise amount!
  let draggingDivider = false;
  function updateFromDividerPointer(clientX) {
    const rect = equityBarWrap.getBoundingClientRect();
    const offer = offers[activeOfferId];
    const poolPct = offer.pool / 100;
    const rawFrac = (clientX - rect.left) / rect.width;
    const minFounders = 0.36;
    const maxFounders = 0.80 * (1 - poolPct - 0.05);
    const targetFounders = Math.max(minFounders, Math.min(maxFounders, rawFrac));
    const retained = targetFounders / 0.80;
    const invPct = Math.max(0.05, Math.min(0.65, 1 - poolPct - retained));
    const rawRaise = (offer.preMoney * invPct) / (1 - invPct);
    const minNeeded = (offer.alderOn ? 2 : 0) + (offer.grantOn ? 1 : 0) + 0.5;
    const snapped = Math.round(rawRaise * 2) / 2;
    offer.raise = Math.max(minNeeded, Math.min(24, snapped));
    render();
  }

  yoursHandle.addEventListener('pointerdown', (e) => {
    draggingDivider = true;
    yoursHandle.classList.add('is-dragging');
    yoursHandle.setPointerCapture(e.pointerId);
    updateFromDividerPointer(e.clientX);
  });
  yoursHandle.addEventListener('pointermove', (e) => {
    if (draggingDivider) updateFromDividerPointer(e.clientX);
  });
  yoursHandle.addEventListener('pointerup', () => {
    draggingDivider = false;
    yoursHandle.classList.remove('is-dragging');
  });

  // Keyboard support for divider slider
  yoursHandle.addEventListener('keydown', (e) => {
    const offer = offers[activeOfferId];
    const minNeeded = (offer.alderOn ? 2 : 0) + (offer.grantOn ? 1 : 0) + 0.5;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      offer.raise = Math.min(24, offer.raise + 0.5);
      render();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      offer.raise = Math.max(minNeeded, offer.raise - 0.5);
      render();
    }
  });

  // Dragging / clicking the semi-circular Exit Gauge
  let draggingGauge = false;
  function updateGaugeFromPointer(clientX, clientY) {
    const svg = exitGaugeWrap.querySelector('svg');
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + (GCX / 240) * rect.width;
    const cy = rect.top + (GCY / 132) * rect.height;
    let angle = Math.atan2(clientY - cy, clientX - cx); // -PI..PI; top half is -PI..0
    if (angle > 0) {
      angle = angle > Math.PI / 2 ? -Math.PI : 0;
    }
    const norm = Math.max(0, Math.min(1, (angle + Math.PI) / Math.PI));
    const exitM = Math.exp(Math.log(MIN_EXIT) + norm * (Math.log(MAX_EXIT) - Math.log(MIN_EXIT)));
    offers[activeOfferId].exitVal = Math.max(MIN_EXIT, Math.min(MAX_EXIT, Math.round(exitM)));
    render();
  }

  exitGaugeWrap.addEventListener('pointerdown', (e) => {
    draggingGauge = true;
    exitGaugeWrap.setPointerCapture(e.pointerId);
    updateGaugeFromPointer(e.clientX, e.clientY);
  });
  exitGaugeWrap.addEventListener('pointermove', (e) => {
    if (draggingGauge) updateGaugeFromPointer(e.clientX, e.clientY);
  });
  exitGaugeWrap.addEventListener('pointerup', () => {
    draggingGauge = false;
  });

  // Footer Actions
  startOverBtn.addEventListener('click', () => {
    offers = makeInitialOffers();
    activeOfferId = 'northgate';
    displayUnit = 'dollars';
    render();
    showToast('Reset all three offers to starting terms');
  });

  sendOfferBtn.addEventListener('click', () => {
    const offer = offers[activeOfferId];
    const m = calcMetrics(offer);
    showToast(`Term sheet sent to ${offer.name} (${fmtM(offer.raise)} at $${offer.preMoney}M pre · ${fmtPct(m.foundersPct)} kept)`);
  });

  window.addEventListener('resize', render);
  render();
})();
