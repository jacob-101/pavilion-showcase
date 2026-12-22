/* ==========================================================================
   MIZZLE — 3D Raincoat Clothing Rail & Real Pendulum Spring Physics Engine
   ========================================================================== */

(() => {
  const COATS = [
    {
      id: 'berry',
      name: 'Berry Coat',
      subtitle: 'Gloss cherry',
      price: 60,
      img: '/mizzle-assets/coat-1-berry.webp',
    },
    {
      id: 'cloud',
      name: 'Cloud Coat',
      subtitle: 'Sky blue zip',
      price: 62,
      img: '/mizzle-assets/coat-2-cloud.webp',
    },
    {
      id: 'duck',
      name: 'Duck Coat',
      subtitle: 'Sunny yellow',
      price: 64,
      img: '/mizzle-assets/coat-3-duck.webp',
    },
    {
      id: 'pond',
      name: 'Pond Coat',
      subtitle: 'Frog print',
      price: 68,
      img: '/mizzle-assets/coat-4-pond.webp',
    },
    {
      id: 'candy',
      name: 'Candy Coat',
      subtitle: 'Coral stripe',
      price: 66,
      img: '/mizzle-assets/coat-5-candy.webp',
    },
    {
      id: 'mist',
      name: 'Mist Coat',
      subtitle: 'Frosted clear',
      price: 65,
      img: '/mizzle-assets/coat-6-mist.webp',
    },
  ];

  // DOM
  const appEl = document.getElementById('mizzleApp');
  const headerLeftBtn = document.getElementById('headerLeftBtn');
  const headerLeftLabel = document.getElementById('headerLeftLabel');
  const mizzleLogoBtn = document.getElementById('mizzleLogoBtn');
  const bagBtn = document.getElementById('bagBtn');
  const bagCountEl = document.getElementById('bagCount');
  const railHangersEl = document.getElementById('railHangers');
  const overviewNameEl = document.getElementById('overviewName');
  const overviewPriceEl = document.getElementById('overviewPrice');
  const viewCoatBtn = document.getElementById('viewCoatBtn');

  const detailLayer = document.getElementById('detailLayer');
  const detailCoatRig = document.getElementById('detailCoatRig');
  const detailCoatImg = document.getElementById('detailCoatImg');
  const tagPendulum = document.getElementById('tagPendulum');
  const tagPriceEl = document.getElementById('tagPrice');
  const detailTitleEl = document.getElementById('detailTitle');
  const detailSubtitleEl = document.getElementById('detailSubtitle');
  const sizeBtns = Array.from(document.querySelectorAll('#sizeRow .size-btn'));
  const addBagBtn = document.getElementById('addBagBtn');
  const prevCoatBtn = document.getElementById('prevCoatBtn');
  const nextCoatBtn = document.getElementById('nextCoatBtn');
  const carouselCounterEl = document.getElementById('carouselCounter');

  const bagBackdrop = document.getElementById('bagBackdrop');
  const bagDrawer = document.getElementById('bagDrawer');
  const bagCloseBtn = document.getElementById('bagCloseBtn');
  const bagItemsEl = document.getElementById('bagItems');
  const bagSubtotalEl = document.getElementById('bagSubtotal');
  const checkoutBtn = document.getElementById('checkoutBtn');
  const toastEl = document.getElementById('mizzleToast');

  // State
  let mode = 'rail'; // 'rail' | 'detail'
  let focusedIdx = 2; // Duck Coat focused initially just like video
  let selectedSize = '6Y';
  const bag = []; // [{ coatId, size, qty }]

  // Second-order damped pendulum springs for each rail hanger, foreground coat, and price tag
  const railSprings = COATS.map(() => ({ angle: 0, vel: 0 }));
  const heroSpring = { angle: 0, vel: 0 };
  const tagSpring = { angle: 11, vel: 0, target: 9 }; // slight natural angled drape matching reference!

  let lastPointerX = null;
  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-open');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-open'), 2200);
  }

  // --------------------------------------------------------------------------
  // BUILD RAIL SLOTS
  // --------------------------------------------------------------------------
  const slotEls = [];
  const rigEls = [];

  COATS.forEach((coat, idx) => {
    const slot = document.createElement('div');
    slot.className = `rail-slot ${idx === focusedIdx ? 'is-focused' : ''}`;
    slot.setAttribute('role', 'listitem');
    slot.setAttribute('tabindex', '0');
    slot.setAttribute('aria-label', `${coat.name}, $${coat.price}`);

    slot.innerHTML = `
      <div class="rail-hanger-rig">
        <div class="rail-coat-turn">
          <img class="rail-coat-img" src="${coat.img}" alt="${coat.name}" draggable="false" />
        </div>
      </div>
    `;

    const rig = slot.querySelector('.rail-hanger-rig');

    slot.addEventListener('pointerenter', (e) => {
      if (mode !== 'rail') return;
      const vx = lastPointerX !== null ? e.clientX - lastPointerX : 12;
      const impulse = Math.max(-18, Math.min(18, -vx * 0.42));
      railSprings[idx].vel += impulse || (idx % 2 === 0 ? 10 : -10);
      // Gentle ripple to immediate neighbors
      if (idx > 0) railSprings[idx - 1].vel += impulse * 0.25;
      if (idx < COATS.length - 1) railSprings[idx + 1].vel += impulse * 0.25;
      setFocusedCoat(idx);
    });

    slot.addEventListener('click', () => {
      if (mode !== 'rail') return;
      setFocusedCoat(idx);
      openDetail(idx);
    });

    slot.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setFocusedCoat(idx);
        openDetail(idx);
      }
    });

    railHangersEl.appendChild(slot);
    slotEls.push(slot);
    rigEls.push(rig);
  });

  window.addEventListener('pointermove', (e) => {
    if (lastPointerX !== null && mode === 'detail') {
      const dx = e.clientX - lastPointerX;
      // Subtle ambient air current on the hanging price tag
      tagSpring.vel += Math.max(-1.6, Math.min(1.6, -dx * 0.035));
    }
    lastPointerX = e.clientX;
  });

  // --------------------------------------------------------------------------
  // FOCUS & PARTING ON THE RAIL
  // --------------------------------------------------------------------------
  function updateRailLayout() {
    slotEls.forEach((slot, idx) => {
      const isFocused = idx === focusedIdx;
      const isPulled = mode === 'detail' && idx === focusedIdx;
      slot.classList.toggle('is-focused', isFocused);
      slot.classList.toggle('is-pulled', isPulled);

      // Part neighbors cleanly around the front-facing hovered coat on desktop
      if (window.innerWidth > 960) {
        let shiftX = 0;
        if (mode === 'rail') {
          if (idx < focusedIdx) shiftX = idx === 0 ? -8 : -18;
          else if (idx > focusedIdx) shiftX = idx === COATS.length - 1 ? 8 : 18;
        }
        slot.style.transform = `translateX(${shiftX}px)`;
      } else {
        slot.style.transform = '';
      }
    });

    const coat = COATS[focusedIdx];
    overviewNameEl.textContent = coat.name;
    overviewPriceEl.textContent = `$${coat.price}`;
  }

  function setFocusedCoat(idx) {
    focusedIdx = (idx + COATS.length) % COATS.length;
    updateRailLayout();
  }

  // --------------------------------------------------------------------------
  // DETAIL VIEW TRANSITIONS
  // --------------------------------------------------------------------------
  function syncDetailUI(animateSwap = false, dir = 1) {
    const coat = COATS[focusedIdx];

    if (animateSwap) {
      detailCoatRig.classList.add('is-swapping');
      heroSpring.vel += dir * -26;
      tagSpring.vel += dir * 32;
      setTimeout(() => {
        detailCoatImg.src = coat.img;
        detailCoatImg.alt = coat.name;
        detailCoatRig.classList.remove('is-swapping');
      }, 150);
    } else {
      detailCoatImg.src = coat.img;
      detailCoatImg.alt = coat.name;
    }

    detailTitleEl.textContent = coat.name;
    detailSubtitleEl.textContent = coat.subtitle;
    tagPriceEl.textContent = `$${coat.price}`;
    carouselCounterEl.textContent = `${String(focusedIdx + 1).padStart(2, '0')} / ${String(COATS.length).padStart(2, '0')}`;

    updateSizeAndCta();
  }

  function openDetail(idx) {
    focusedIdx = idx;
    mode = 'detail';
    appEl.classList.add('is-detail');
    detailLayer.setAttribute('aria-hidden', 'false');
    headerLeftLabel.textContent = 'BACK TO RAIL';
    headerLeftBtn.setAttribute('aria-label', 'Back to rail');

    // Natural pull-off-rack pendulum swing
    heroSpring.angle = -7;
    heroSpring.vel = 22;
    tagSpring.angle = 20;
    tagSpring.vel = -26;

    updateRailLayout();
    syncDetailUI(false, 1);
  }

  function closeDetail() {
    if (mode !== 'detail') return;
    mode = 'rail';
    appEl.classList.remove('is-detail');
    detailLayer.setAttribute('aria-hidden', 'true');
    headerLeftLabel.textContent = 'COLLECTION 04';
    headerLeftBtn.setAttribute('aria-label', 'Collection 04');
    railSprings[focusedIdx].vel = 16;
    updateRailLayout();
  }

  headerLeftBtn.addEventListener('click', () => {
    if (mode === 'detail') closeDetail();
  });

  mizzleLogoBtn.addEventListener('click', () => {
    if (mode === 'detail') closeDetail();
  });

  viewCoatBtn.addEventListener('click', () => openDetail(focusedIdx));

  prevCoatBtn.addEventListener('click', () => {
    focusedIdx = (focusedIdx - 1 + COATS.length) % COATS.length;
    updateRailLayout();
    syncDetailUI(true, -1);
  });

  nextCoatBtn.addEventListener('click', () => {
    focusedIdx = (focusedIdx + 1) % COATS.length;
    updateRailLayout();
    syncDetailUI(true, 1);
  });

  // Interactive grab & swing on the foreground detail coat!
  let draggingHero = false;
  let heroDragStartX = 0;
  detailCoatRig.addEventListener('pointerdown', (e) => {
    draggingHero = true;
    heroDragStartX = e.clientX;
    detailCoatRig.setPointerCapture(e.pointerId);
  });
  detailCoatRig.addEventListener('pointermove', (e) => {
    if (!draggingHero) return;
    const dx = e.clientX - heroDragStartX;
    heroDragStartX = e.clientX;
    heroSpring.vel += Math.max(-14, Math.min(14, -dx * 0.32));
    tagSpring.vel += Math.max(-18, Math.min(18, dx * 0.42));
  });
  detailCoatRig.addEventListener('pointerup', () => {
    draggingHero = false;
  });

  // --------------------------------------------------------------------------
  // SIZE SELECTION & BAG STATE
  // --------------------------------------------------------------------------
  function isCurrentInBag() {
    const coat = COATS[focusedIdx];
    return bag.some((item) => item.coatId === coat.id && item.size === selectedSize);
  }

  function updateSizeAndCta() {
    sizeBtns.forEach((btn) => {
      const active = btn.dataset.size === selectedSize;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-checked', String(active));
    });

    const inBag = isCurrentInBag();
    addBagBtn.classList.toggle('is-in-bag', inBag);
    addBagBtn.textContent = inBag ? 'IN THE BAG' : 'ADD TO BAG';
  }

  sizeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedSize = btn.dataset.size;
      tagSpring.vel += 8;
      updateSizeAndCta();
    });
  });

  function updateBagHeader(bump = false) {
    const totalQty = bag.reduce((sum, item) => sum + item.qty, 0);
    bagCountEl.textContent = String(totalQty).padStart(2, '0');
    bagBtn.classList.toggle('has-items', totalQty > 0);
    if (bump) {
      bagBtn.classList.remove('is-bump');
      void bagBtn.offsetWidth;
      bagBtn.classList.add('is-bump');
    }
  }

  addBagBtn.addEventListener('click', () => {
    const coat = COATS[focusedIdx];
    const existing = bag.find((item) => item.coatId === coat.id && item.size === selectedSize);
    if (existing) {
      openBagDrawer();
      return;
    }
    bag.push({ coatId: coat.id, size: selectedSize, qty: 1 });
    heroSpring.vel += -10;
    tagSpring.vel += 18;
    updateBagHeader(true);
    updateSizeAndCta();
    renderBagDrawer();
    showToast(`Added ${coat.name} (${selectedSize}) to bag`);
  });

  // --------------------------------------------------------------------------
  // SHOPPING BAG DRAWER
  // --------------------------------------------------------------------------
  function renderBagDrawer() {
    if (!bag.length) {
      bagItemsEl.innerHTML = `<div class="bag-empty">Your bag is empty.<br/>Pick a raincoat off the rail!</div>`;
      bagSubtotalEl.textContent = '$0';
      return;
    }

    let subtotal = 0;
    bagItemsEl.innerHTML = '';

    bag.forEach((entry, i) => {
      const coat = COATS.find((c) => c.id === entry.coatId);
      const lineTotal = coat.price * entry.qty;
      subtotal += lineTotal;

      const row = document.createElement('div');
      row.className = 'bag-item';
      row.innerHTML = `
        <img src="${coat.img}" alt="${coat.name}" />
        <div>
          <div class="bag-item-name">${coat.name}</div>
          <div class="bag-item-meta">${coat.subtitle} · Size ${entry.size}</div>
          <div class="bag-qty-row">
            <button class="qty-btn" type="button" data-act="dec" aria-label="Decrease quantity">−</button>
            <span class="bag-item-price">${entry.qty}</span>
            <button class="qty-btn" type="button" data-act="inc" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <div class="bag-item-price">$${lineTotal}</div>
      `;

      row.querySelector('[data-act="dec"]').addEventListener('click', () => {
        entry.qty -= 1;
        if (entry.qty <= 0) bag.splice(i, 1);
        updateBagHeader(false);
        updateSizeAndCta();
        renderBagDrawer();
      });
      row.querySelector('[data-act="inc"]').addEventListener('click', () => {
        entry.qty += 1;
        updateBagHeader(true);
        renderBagDrawer();
      });

      bagItemsEl.appendChild(row);
    });

    bagSubtotalEl.textContent = `$${subtotal}`;
  }

  function openBagDrawer() {
    renderBagDrawer();
    bagBackdrop.classList.add('is-open');
    bagDrawer.classList.add('is-open');
    bagBackdrop.setAttribute('aria-hidden', 'false');
  }

  function closeBagDrawer() {
    bagBackdrop.classList.remove('is-open');
    bagDrawer.classList.remove('is-open');
    bagBackdrop.setAttribute('aria-hidden', 'true');
  }

  bagBtn.addEventListener('click', openBagDrawer);
  bagCloseBtn.addEventListener('click', closeBagDrawer);
  bagBackdrop.addEventListener('click', closeBagDrawer);

  checkoutBtn.addEventListener('click', () => {
    if (!bag.length) {
      showToast('Add a coat to your bag first!');
      return;
    }
    const count = bag.reduce((s, x) => s + x.qty, 0);
    bag.length = 0;
    updateBagHeader(false);
    updateSizeAndCta();
    renderBagDrawer();
    closeBagDrawer();
    showToast(`Splash ready! Demo order placed for ${count} coat${count > 1 ? 's' : ''}.`);
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (bagDrawer.classList.contains('is-open')) {
      if (e.key === 'Escape') closeBagDrawer();
      return;
    }
    if (e.key === 'Escape' && mode === 'detail') {
      closeDetail();
    } else if (e.key === 'ArrowRight') {
      focusedIdx = (focusedIdx + 1) % COATS.length;
      updateRailLayout();
      if (mode === 'detail') syncDetailUI(true, 1);
      else railSprings[focusedIdx].vel += -14;
    } else if (e.key === 'ArrowLeft') {
      focusedIdx = (focusedIdx - 1 + COATS.length) % COATS.length;
      updateRailLayout();
      if (mode === 'detail') syncDetailUI(true, -1);
      else railSprings[focusedIdx].vel += 14;
    }
  });

  window.addEventListener('resize', updateRailLayout);

  // --------------------------------------------------------------------------
  // 60FPS DAMPED SPRING PENDULUM ENGINE
  // --------------------------------------------------------------------------
  let lastTs = performance.now();
  function stepSpring(s, target, stiffness, damping, dt) {
    const force = (target - s.angle) * stiffness;
    s.vel += force * dt;
    s.vel *= Math.exp(-damping * dt);
    s.angle += s.vel * dt;
  }

  function physicsLoop(now) {
    const dt = Math.min(0.04, (now - lastTs) / 1000);
    lastTs = now;

    // Rail coat hangers
    for (let i = 0; i < railSprings.length; i++) {
      const s = railSprings[i];
      stepSpring(s, 0, 120, 4.4, dt);
      const clamped = Math.max(-16, Math.min(16, s.angle));
      rigEls[i].style.transform = `rotateZ(${clamped.toFixed(2)}deg)`;
    }

    // Detail coat pendulum + gentle living micro-sway
    const ambient = Math.sin(now * 0.0014) * 0.9;
    stepSpring(heroSpring, ambient, 72, 3.6, dt);
    const hClamped = Math.max(-16, Math.min(16, heroSpring.angle));
    detailCoatRig.style.transform = `rotateZ(${hClamped.toFixed(2)}deg)`;

    // Hanging price tag independent spring
    const tagAmbient = tagSpring.target + Math.sin(now * 0.002 + 1.2) * 1.4;
    stepSpring(tagSpring, tagAmbient, 65, 2.8, dt);
    const tClamped = Math.max(-24, Math.min(32, tagSpring.angle));
    tagPendulum.style.transform = `rotateZ(${tClamped.toFixed(2)}deg)`;

    requestAnimationFrame(physicsLoop);
  }

  // Initial state & gentle arrival sway
  updateRailLayout();
  railSprings[focusedIdx].vel = 11;
  requestAnimationFrame(physicsLoop);
})();
