(() => {
  'use strict';

  /* =========================================================================
     CONSTANTS & MATH HELPERS
     ========================================================================= */
  const W = 420;
  const H = 478;
  const UX = 0.8660254;
  const UY = 0.5;
  const VX = -0.8660254;
  const VY = 0.5;

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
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
  const easeOutBack = (t) => {
    const x = clamp(t, 0, 1);
    const c1 = 1.55;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function parseColor(col) {
    if (col.startsWith('rgb')) {
      const m = col.match(/\d+/g);
      if (m && m.length >= 3) return [Number(m[0]), Number(m[1]), Number(m[2])];
    }
    const h = col.replace('#', '');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function lerpColor(colA, colB, t) {
    const a = parseColor(colA);
    const b = parseColor(colB);
    const k = clamp(t, 0, 1);
    const r = Math.round(lerp(a[0], b[0], k));
    const g = Math.round(lerp(a[1], b[1], k));
    const bl = Math.round(lerp(a[2], b[2], k));
    return `rgb(${r},${g},${bl})`;
  }

  // Smooth 3-stop lighting interpolation: Day (0) -> Warm Sunset (0.45) -> Night (1)
  function triColor(dayHex, sunsetHex, nightHex, dn) {
    const k = clamp(dn, 0, 1);
    if (k < 0.45) {
      return lerpColor(dayHex, sunsetHex, k / 0.45);
    }
    return lerpColor(sunsetHex, nightHex, (k - 0.45) / 0.55);
  }

  function iso(ox, oy, u, v, z = 0) {
    return [ox + u * UX + v * VX, oy + u * UY + v * VY - z];
  }

  function drawPoly(ctx, pts, fill, stroke, lineWidth = 1.75) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  function drawIsoBox(ctx, ox, oy, u0, u1, v0, v1, z0, z1, colors, ink, lw = 1.65) {
    const p = (u, v, z) => iso(ox, oy, u, v, z);
    // Front-left face (v = v1)
    drawPoly(ctx, [p(u0, v1, z0), p(u1, v1, z0), p(u1, v1, z1), p(u0, v1, z1)], colors.left, ink, lw);
    // Front-right face (u = u1)
    drawPoly(ctx, [p(u1, v0, z0), p(u1, v1, z0), p(u1, v1, z1), p(u1, v0, z1)], colors.right, ink, lw);
    // Top face (z = z1)
    drawPoly(ctx, [p(u0, v0, z1), p(u1, v0, z1), p(u1, v1, z1), p(u0, v1, z1)], colors.top, ink, lw);
  }

  /* =========================================================================
     PAINTERLY PROCEDURAL TERRAIN TEXTURE GENERATOR (PRE-BAKED OFFSCREEN)
     ========================================================================= */
  function createOffscreen(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function bakeMeadowLayer({ mode, variant, seed }) {
    const scale = 2;
    const canvas = createOffscreen(W * scale, H * scale);
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    const isNight = mode === 'night';
    const rand = mulberry32(seed);

    // 1. Base meadow gradient with rich sunlit / moonlit diagonal contour shading
    const bg = ctx.createLinearGradient(0, 0, W * 0.85, H);
    if (!isNight) {
      bg.addColorStop(0, '#4CA236');
      bg.addColorStop(0.35, '#3A8E31');
      bg.addColorStop(0.68, '#2C7F2E');
      bg.addColorStop(1, '#58AE3B');
    } else {
      bg.addColorStop(0, '#163D37');
      bg.addColorStop(0.4, '#113031');
      bg.addColorStop(0.75, '#0D262D');
      bg.addColorStop(1, '#123134');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Organic diagonal sunlight/shade bands across the meadow
    for (let i = 0; i < 6; i++) {
      const gx = rand() * W;
      const gy = rand() * H;
      const rad = 110 + rand() * 140;
      const rg = ctx.createRadialGradient(gx, gy, 10, gx, gy, rad);
      if (!isNight) {
        const bright = i % 2 === 0;
        rg.addColorStop(0, bright ? 'rgba(130, 206, 72, 0.34)' : 'rgba(20, 86, 36, 0.32)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
      } else {
        const bright = i % 2 === 0;
        rg.addColorStop(0, bright ? 'rgba(42, 102, 82, 0.25)' : 'rgba(7, 17, 30, 0.35)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
      }
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    }

    // Card 2: Upper-right wheat / golden hill slope
    if (variant === 'wind') {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W, 316);
      ctx.lineTo(0, 74);
      ctx.closePath();
      const wg = ctx.createLinearGradient(80, 0, W, 290);
      if (!isNight) {
        wg.addColorStop(0, '#E3AB42');
        wg.addColorStop(0.45, '#F0C55B');
        wg.addColorStop(1, '#D49530');
      } else {
        wg.addColorStop(0, '#3C435D');
        wg.addColorStop(0.5, '#4A526F');
        wg.addColorStop(1, '#333A54');
      }
      ctx.fillStyle = wg;
      ctx.fill();
      ctx.restore();
    }

    // 2. Thousands of individually painted painterly grass & wheat blades
    const grassCount = 5400;
    const dayGrass = ['#79CA47', '#63B83E', '#4DA235', '#3A8E2E', '#2A762A', '#8DD858', '#1F6327'];
    const nightGrass = ['#22564A', '#1B4942', '#153C39', '#103133', '#2B6251', '#0B242B', '#1F4F44'];
    const dayWheat = ['#F6D46F', '#EBB94E', '#DCA035', '#CA8B26', '#FCE28D', '#D2942F'];
    const nightWheat = ['#4B526F', '#424965', '#3B425D', '#525A78', '#363D57'];

    ctx.lineCap = 'round';
    for (let i = 0; i < grassCount; i++) {
      const x = rand() * (W + 10) - 5;
      const y = rand() * (H + 10) - 5;

      // Skip painting grass over Card 3 concrete road corridor
      if (variant === 'depot') {
        const roadTop = 36 + x * 0.577;
        const roadBot = 248 + x * 0.577;
        if (y > roadTop + 2 && y < roadBot - 2) continue;
      }

      // Skip Card 1 driveway corridor
      if (variant === 'solar') {
        const dLine = 98 + x * 0.577;
        if (x > 210 && y > dLine - 18 && y < dLine + 82) continue;
      }

      let isWheat = false;
      if (variant === 'wind') {
        const borderY = 74 + x * 0.577 + (rand() - 0.5) * 16;
        isWheat = y < borderY;
      }

      const palette = isWheat
        ? isNight ? nightWheat : dayWheat
        : isNight ? nightGrass : dayGrass;

      const col = palette[Math.floor(rand() * palette.length)];
      const len = (isWheat ? 9 : 7.5) + rand() * (isWheat ? 10 : 9.5);
      const lean = (isWheat ? 0.24 : 0.14) + (rand() - 0.5) * 0.42;
      const w = isWheat && isNight ? 0.75 + rand() * 0.65 : 0.85 + rand() * 0.95;

      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + lean * len * 0.45, y - len * 0.55, x + lean * len, y - len);
      ctx.stroke();
    }

    // Soft sunlit sheen patches on grass tips
    if (!isNight) {
      for (let i = 0; i < 420; i++) {
        const x = rand() * W;
        const y = rand() * H;
        if (variant === 'depot') {
          const rt = 36 + x * 0.577;
          const rb = 248 + x * 0.577;
          if (y > rt && y < rb) continue;
        }
        if (variant === 'wind' && y < 74 + x * 0.577) continue;
        ctx.strokeStyle = 'rgba(182, 236, 118, 0.32)';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rand() - 0.4) * 3, y - (5 + rand() * 6));
        ctx.stroke();
      }
    }

    // 3. Variant-specific paved surfaces
    if (variant === 'solar') {
      // Isometric concrete driveway exiting bottom-right
      const p0 = iso(156, 152, 138, 12, 0);
      const p1 = iso(156, 152, 395, 12, 0);
      const p2 = iso(156, 152, 395, 96, 0);
      const p3 = iso(156, 152, 138, 96, 0);
      const drvFill = isNight ? '#445075' : '#DDE3EE';
      const drvEdge = isNight ? '#2F3A59' : '#B9C4D8';
      drawPoly(ctx, [p0, p1, p2, p3], drvFill, null);
      ctx.strokeStyle = drvEdge;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.moveTo(p3[0], p3[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
    }

    if (variant === 'depot') {
      // Generous diagonal concrete depot apron
      const topL = [0, 36];
      const topR = [W, 36 + W * 0.577];
      const botR = [W, 248 + W * 0.577];
      const botL = [0, 248];
      const roadGrad = ctx.createLinearGradient(0, 100, W, 340);
      if (!isNight) {
        roadGrad.addColorStop(0, '#BCC4D2');
        roadGrad.addColorStop(0.5, '#C8D0DD');
        roadGrad.addColorStop(1, '#B3BCCB');
      } else {
        roadGrad.addColorStop(0, '#3C486C');
        roadGrad.addColorStop(0.5, '#46547C');
        roadGrad.addColorStop(1, '#343F60');
      }
      drawPoly(ctx, [topL, topR, botR, botL], roadGrad, null);

      // Subtle concrete speckle grain
      for (let i = 0; i < 450; i++) {
        const rx = rand() * W;
        const ry = 40 + rx * 0.577 + rand() * 204;
        ctx.fillStyle = isNight ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.14)';
        ctx.fillRect(rx, ry, 1.5, 1.5);
      }

      // Crisp road curb borders
      ctx.strokeStyle = isNight ? '#232C47' : '#8F9BB0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(topL[0], topL[1]);
      ctx.lineTo(topR[0], topR[1]);
      ctx.moveTo(botL[0], botL[1]);
      ctx.lineTo(botR[0], botR[1]);
      ctx.stroke();

      // Painted isometric depot bay stall markings
      const bayCol = isNight ? 'rgba(146, 166, 214, 0.34)' : 'rgba(248, 251, 255, 0.8)';
      ctx.strokeStyle = bayCol;
      ctx.lineWidth = 2.1;
      const bOx = 225;
      const bOy = 166;
      const s2 = iso(bOx, bOy, -145, 134, 0);
      const s3 = iso(bOx, bOy, 175, 134, 0);
      const d1a = iso(bOx, bOy, -135, 16, 0);
      const d1b = iso(bOx, bOy, -135, 128, 0);
      const d2a = iso(bOx, bOy, 118, 16, 0);
      const d2b = iso(bOx, bOy, 118, 128, 0);
      ctx.beginPath();
      ctx.moveTo(s2[0], s2[1]);
      ctx.lineTo(s3[0], s3[1]);
      ctx.moveTo(d1a[0], d1a[1]);
      ctx.lineTo(d1b[0], d1b[1]);
      ctx.moveTo(d2a[0], d2a[1]);
      ctx.lineTo(d2b[0], d2b[1]);
      ctx.stroke();

      // Subtle grass overhang blades along both curbs
      const edgePal = isNight ? ['#1A453F', '#23594B'] : ['#4AA034', '#6BBF42', '#35842D'];
      for (let i = 0; i < 240; i++) {
        const gx = rand() * W;
        const onBot = rand() > 0.35;
        const gy = (onBot ? 250 : 36) + gx * 0.577 + (rand() - 0.5) * 6;
        ctx.strokeStyle = edgePal[Math.floor(rand() * edgePal.length)];
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + (rand() - 0.5) * 4, gy - (5 + rand() * 7));
        ctx.stroke();
      }
    }

    return canvas;
  }

  /* =========================================================================
     ISOMETRIC ILLUSTRATIONS (DAY -> SUNSET -> NIGHT)
     ========================================================================= */
  function drawIsoTree(ctx, cx, cy, scale, dn, sway = 0) {
    const ink = triColor('#152238', '#151E32', '#090F1E', dn);
    const trunkCol = triColor('#EAF0F7', '#F2CBB8', '#6B7AA4', dn);
    const crownMain = triColor('#42A34B', '#3A8B45', '#1C5145', dn);
    const crownShade = triColor('#2B7B39', '#256936', '#113834', dn);
    const crownHi = triColor('#57B85B', '#54A356', '#266353', dn);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Cast ground shadow
    ctx.fillStyle = dn > 0.5 ? 'rgba(6, 14, 24, 0.38)' : 'rgba(18, 66, 28, 0.3)';
    ctx.beginPath();
    ctx.ellipse(26, 14, 34, 18, 0.32, 0, Math.PI * 2);
    ctx.fill();

    // Pale Y-shaped trunk
    ctx.fillStyle = trunkCol;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.9;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 4);
    ctx.quadraticCurveTo(-5, -18, -16, -34);
    ctx.lineTo(-9, -37);
    ctx.quadraticCurveTo(0, -24, 2, -22);
    ctx.quadraticCurveTo(5, -26, 14, -38);
    ctx.lineTo(20, -34);
    ctx.quadraticCurveTo(8, -16, 7, 4);
    ctx.quadraticCurveTo(0, 9, -6, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rounded billowing canopy (slight wind sway)
    ctx.save();
    ctx.translate(sway * 1.8, 0);

    const traceCanopy = () => {
      ctx.beginPath();
      ctx.arc(-18, -48, 22, Math.PI * 0.55, Math.PI * 1.65);
      ctx.arc(0, -70, 26, Math.PI * 1.05, Math.PI * 1.98);
      ctx.arc(22, -52, 23, Math.PI * 1.4, Math.PI * 0.58);
      ctx.arc(2, -38, 19, 0.1, Math.PI * 0.92);
      ctx.closePath();
    };

    traceCanopy();
    ctx.fillStyle = crownMain;
    ctx.fill();

    // Soft shaded lower-right lobe and sunlit upper highlight clipped cleanly inside canopy
    ctx.save();
    ctx.clip();
    ctx.fillStyle = crownShade;
    ctx.beginPath();
    ctx.arc(14, -36, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crownHi;
    ctx.beginPath();
    ctx.arc(-12, -68, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Re-trace unified silhouette before stroking so only the outer contour gets inked!
    traceCanopy();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.95;
    ctx.stroke();
    ctx.restore();

    // Tiny companion bush beside trunk
    ctx.beginPath();
    ctx.arc(24, -4, 10, Math.PI, Math.PI * 2);
    ctx.arc(32, -1, 7, Math.PI * 1.2, Math.PI * 0.25);
    ctx.lineTo(14, 1);
    ctx.closePath();
    ctx.fillStyle = crownShade;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.65;
    ctx.stroke();

    ctx.restore();
  }

  function drawLightningIcon(ctx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(size * 0.12, -size * 0.58);
    ctx.lineTo(-size * 0.36, size * 0.06);
    ctx.lineTo(size * 0.02, size * 0.06);
    ctx.lineTo(-size * 0.14, size * 0.58);
    ctx.lineTo(size * 0.38, -size * 0.08);
    ctx.lineTo(0, -size * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* -------------------------------------------------------------------------
     CARD 1: SOLAR HOUSE SCENE
     ------------------------------------------------------------------------- */
  function drawSolarHouseScene(ctx, state) {
    const { dn, time, revealScale, panelCount, hoverEnergy } = state;
    const ink = triColor('#142136', '#161E31', '#090E1D', dn);

    // Top-right isometric tree
    const treeScale = easeOutBack(clamp((revealScale - 0.15) / 0.75, 0, 1));
    if (treeScale > 0.02) {
      const sway = Math.sin(time * 1.7 + 0.5) * 1.2;
      drawIsoTree(ctx, 376, 132, 0.98 * treeScale, dn, sway);
    }

    const hs = easeOutBack(clamp(revealScale, 0, 1));
    if (hs <= 0.02) return;

    const ox = 156;
    const oy = 152;
    const L = 160;
    const D = 102;
    const wallH = 50;
    const roofH = 52;

    ctx.save();
    // Scale smoothly from house footprint center during stipple intro pop-in
    const pivot = iso(ox, oy, L * 0.5, D * 0.5, 0);
    ctx.translate(pivot[0], pivot[1]);
    ctx.scale(hs, hs);
    ctx.translate(-pivot[0], -pivot[1]);

    const p = (u, v, z = 0) => iso(ox, oy, u, v, z);

    // Cast ground shadow on lawn/driveway
    const shCol = dn > 0.5 ? 'rgba(6, 14, 24, 0.42)' : 'rgba(18, 72, 32, 0.34)';
    drawPoly(
      ctx,
      [
        p(0, D, 0),
        p(L, D, 0),
        p(L + 42, D + 14, 0),
        p(L + 36, 12, 0),
        p(L, 0, 0),
      ],
      shCol,
      null
    );

    // House walls
    const wallLeft = triColor('#DCE5F2', '#F2C9B5', '#4E608D', dn);
    const wallRight = triColor('#C5D5E8', '#E2B4A1', '#3B4B75', dn);
    const wallTrim = triColor('#B2C5DF', '#D2A290', '#2E3B61', dn);

    // Front-left main wall (v = D)
    drawPoly(ctx, [p(0, D, 0), p(L, D, 0), p(L, D, wallH), p(0, D, wallH)], wallLeft, ink, 1.8);

    // Lower foundation plinth band
    drawPoly(ctx, [p(0, D, 0), p(L, D, 0), p(L, D, 5), p(0, D, 5)], wallTrim, ink, 1.2);

    // Front-right gable wall (u = L)
    drawPoly(
      ctx,
      [p(L, 0, 0), p(L, D, 0), p(L, D, wallH), p(L, D * 0.5, wallH + roofH), p(L, 0, wallH)],
      wallRight,
      ink,
      1.8
    );

    // Dark blue front door on left wall
    const doorCol = triColor('#2455BF', '#22479E', '#19326A', dn);
    drawPoly(ctx, [p(12, D, 2), p(33, D, 2), p(33, D, 34), p(12, D, 34)], doorCol, ink, 1.6);
    // Tiny door handle dot
    const handle = p(29, D, 17);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(handle[0], handle[1], 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Two windows on left wall + warm interior glow peaking at sunset/dusk (f_10!)
    const duskGlow = Math.exp(-Math.pow((dn - 0.62) / 0.28, 2));
    const winDay = '#C7D7EB';
    const winNight = '#304068';
    const winBase = lerpColor(winDay, winNight, smoothstep(0.15, 0.9, dn));
    const winFill = lerpColor(winBase, '#FFE07A', duskGlow * 0.92);
    drawPoly(ctx, [p(44, D, 13), p(67, D, 13), p(67, D, 34), p(44, D, 34)], winFill, ink, 1.55);
    drawPoly(ctx, [p(76, D, 13), p(98, D, 13), p(98, D, 34), p(76, D, 34)], winFill, ink, 1.55);

    // Attic gable window on right wall
    drawPoly(
      ctx,
      [p(L, 34, wallH + 10), p(L, 60, wallH + 10), p(L, 60, wallH + 26), p(L, 34, wallH + 26)],
      winFill,
      ink,
      1.5
    );

    // Wall-mounted Home Battery Pack near front-bottom corner
    drawIsoBox(
      ctx,
      ox,
      oy,
      106,
      128,
      D,
      D + 11,
      4,
      28,
      {
        left: triColor('#F5F8FD', '#FDE1D0', '#6E7FA8', dn),
        right: triColor('#D6E0EE', '#E4BBA7', '#505F88', dn),
        top: triColor('#FFFFFF', '#FFE8DA', '#8193BD', dn),
      },
      ink,
      1.45
    );
    const batCenter = p(117, D + 11, 16);
    const batBoltCol = dn < 0.6
      ? lerpColor('#2250B8', '#FFAE00', 0.4 + hoverEnergy * 0.5)
      : '#93A7D8';
    drawLightningIcon(ctx, batCenter[0], batCenter[1], 7.5, batBoltCol);

    // Dark conduit line from battery around corner to garage EV charger
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    const c0 = p(128, D + 4, 8);
    const c1 = p(L, D + 2, 8);
    const c2 = p(L + 4, D - 12, 8);
    ctx.beginPath();
    ctx.moveTo(c0[0], c0[1]);
    ctx.lineTo(c1[0], c1[1]);
    ctx.lineTo(c2[0], c2[1]);
    ctx.stroke();

    // Open garage recess on right wall
    const garageDark = triColor('#242D42', '#1F263A', '#0D1322', dn);
    drawPoly(
      ctx,
      [p(L, 12, 0), p(L, 80, 0), p(L, 80, 35), p(L, 12, 35)],
      garageDark,
      ink,
      1.7
    );
    // Garage interior side depth
    drawPoly(
      ctx,
      [p(L - 22, 12, 0), p(L, 12, 0), p(L, 12, 35), p(L - 22, 12, 35)],
      '#1A2233',
      null
    );

    // Parked Isometric White EV Car emerging half-out of the garage!
    const carBodyTop = triColor('#F6F9FE', '#FCE0D1', '#7A8CB5', dn);
    const carBodySide = triColor('#D8E2F0', '#E4BCA8', '#566791', dn);
    const carAccent = triColor('#2655BE', '#23499E', '#1E3C82', dn);
    const carGlass = triColor('#25314B', '#202940', '#11192E', dn);

    // Car subtle shadow on driveway
    drawPoly(ctx, [p(L - 2, 23, 0), p(L + 56, 23, 0), p(L + 56, 72, 0), p(L - 2, 72, 0)], 'rgba(15, 23, 42, 0.22)', null);

    // Car lower body
    drawIsoBox(
      ctx,
      ox,
      oy,
      L - 10,
      L + 48,
      24,
      68,
      4,
      17,
      { top: carBodyTop, left: carBodySide, right: carBodyTop },
      ink,
      1.5
    );
    // Car cabin/windshield sloped upper silhouette
    drawPoly(
      ctx,
      [p(L - 10, 27, 17), p(L + 22, 27, 17), p(L + 22, 65, 17), p(L - 10, 65, 17)],
      carGlass,
      ink,
      1.4
    );
    drawPoly(
      ctx,
      [p(L - 10, 31, 27), p(L + 8, 31, 27), p(L + 8, 61, 27), p(L - 10, 61, 27)],
      carBodyTop,
      ink,
      1.4
    );
    // Sloped front windshield
    drawPoly(
      ctx,
      [p(L + 8, 31, 27), p(L + 25, 27, 17), p(L + 25, 65, 17), p(L + 8, 61, 27)],
      carGlass,
      ink,
      1.45
    );
    // Front blue bumper strip & headlights
    drawPoly(
      ctx,
      [p(L + 48, 25, 5), p(L + 48, 67, 5), p(L + 48, 67, 10), p(L + 48, 25, 10)],
      carAccent,
      ink,
      1.2
    );
    // Headlights
    const hlCol = dn > 0.4 ? '#FFE484' : '#FFFFFF';
    drawPoly(ctx, [p(L + 48, 28, 11), p(L + 48, 37, 11), p(L + 48, 37, 15), p(L + 48, 28, 15)], hlCol, ink, 1);
    drawPoly(ctx, [p(L + 48, 55, 11), p(L + 48, 64, 11), p(L + 48, 64, 15), p(L + 48, 55, 15)], hlCol, ink, 1);

    // Front wheel on visible left side of car
    const fw = p(L + 30, 69, 6);
    ctx.fillStyle = '#1D2538';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(fw[0], fw[1], 7, 8.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8FA6CC';
    ctx.beginPath();
    ctx.ellipse(fw[0] + 0.5, fw[1] + 0.5, 3, 3.8, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Pitched roof overhanging eaves
    const eave = 10;
    const roofBase = triColor('#BDD1EB', '#F3C7B3', '#495D8E', dn);
    const roofEdge = triColor('#9CB6D9', '#DAAC9A', '#354570', dn);

    // Back-right roof fascia rim (gives thick overhang edge)
    const rRidge0 = p(-eave, D * 0.5, wallH + roofH);
    const rRidge1 = p(L + eave, D * 0.5, wallH + roofH);
    const rFront0 = p(-eave, D + eave, wallH - 3);
    const rFront1 = p(L + eave, D + eave, wallH - 3);
    const rBack1 = p(L + eave, -eave, wallH - 3);

    // Thin roof soffit lip on front-left eave
    drawPoly(
      ctx,
      [
        rFront0,
        rFront1,
        [rFront1[0], rFront1[1] + 5],
        [rFront0[0], rFront0[1] + 5],
      ],
      roofEdge,
      ink,
      1.5
    );
    // Right gable fascia trim
    drawPoly(
      ctx,
      [
        rFront1,
        rRidge1,
        rBack1,
        [rBack1[0], rBack1[1] + 5],
        [rRidge1[0], rRidge1[1] + 6],
        [rFront1[0], rFront1[1] + 5],
      ],
      roofEdge,
      ink,
      1.6
    );
    // Main front-left roof slope (facing viewer)
    drawPoly(ctx, [rRidge0, rRidge1, rFront1, rFront0], roofBase, ink, 1.9);

    // SOLAR PANEL ARRAY ON FRONT-LEFT ROOF SLOPE (2 rows x 7 cols = 14 cells)
    const cols = 7;
    const rows = 2;
    const activeCells = clamp(panelCount, 4, 14);
    const uStart = 10;
    const uEnd = L - 8;
    const sStart = 0.14; // normalized down roof slope (0=ridge, 1=eave)
    const sEnd = 0.88;

    const roofPt = (u, s) => {
      const v = lerp(D * 0.5, D + eave, s);
      const z = lerp(wallH + roofH, wallH - 3, s);
      return p(u, v, z + 0.5);
    };

    // Panel outer frame bezel
    drawPoly(
      ctx,
      [roofPt(uStart - 2, sStart - 0.02), roofPt(uEnd + 2, sStart - 0.02), roofPt(uEnd + 2, sEnd + 0.02), roofPt(uStart - 2, sEnd + 0.02)],
      triColor('#1F2D49', '#1D253E', '#0D1732', dn),
      ink,
      1.6
    );

    const activeDayFill = '#FFA700';
    const activeDayGlow = '#FFBE2E';
    const activeSunsetFill = '#3B568F';
    const activeNightFill = '#172C5E';
    const inactiveFill = triColor('#4D6388', '#3B4A6E', '#152345', dn);

    let cellIndex = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const u0 = lerp(uStart, uEnd, c / cols);
        const u1 = lerp(uStart, uEnd, (c + 1) / cols);
        const s0 = lerp(sStart, sEnd, r / rows);
        const s1 = lerp(sStart, sEnd, (r + 1) / rows);

        const isActive = cellIndex < activeCells;
        const pulse = Math.sin(time * 2.4 + c * 0.45 + r * 0.8) * 0.5 + 0.5;
        let fill;
        if (isActive) {
          const sunBase = lerpColor(activeDayFill, activeDayGlow, pulse * 0.45 + hoverEnergy * 0.35);
          fill = triColor(sunBase, activeSunsetFill, activeNightFill, smoothstep(0.18, 0.72, dn));
        } else {
          fill = inactiveFill;
        }
        drawPoly(
          ctx,
          [roofPt(u0, s0), roofPt(u1, s0), roofPt(u1, s1), roofPt(u0, s1)],
          fill,
          ink,
          1.25
        );
        cellIndex++;
      }
    }

    // Subtle sunlit diagonal sheen over active panels during Day
    if (dn < 0.42) {
      ctx.save();
      ctx.globalAlpha = (1 - dn / 0.42) * 0.22;
      drawPoly(
        ctx,
        [roofPt(uStart + 16, sStart), roofPt(uStart + 52, sStart), roofPt(uStart + 32, sEnd), roofPt(uStart - 2, sEnd)],
        '#FFFFFF',
        null
      );
      ctx.restore();
    }

    ctx.restore();
  }

  /* -------------------------------------------------------------------------
     CARD 2: WIND TURBINES SCENE
     ------------------------------------------------------------------------- */
  function drawSingleTurbine(ctx, bx, by, towerH, bladeR, angle, dn, revealScale) {
    const sc = easeOutBack(clamp(revealScale, 0, 1));
    if (sc <= 0.02) return;

    const ink = triColor('#142136', '#161E31', '#090F1E', dn);
    const towerLight = triColor('#F2F6FB', '#F7CEBC', '#7B8CB8', dn);
    const towerShade = triColor('#CED9EA', '#DFAE9C', '#566691', dn);
    const padCol = triColor('#F5F8FC', '#F7D4C4', '#6E7FA9', dn);
    const bladeDayA = '#2156CB';
    const bladeDayB = '#4881F6';
    const bladeNightA = '#F59B0B';
    const bladeNightB = '#FFD449';
    const bladeCol = triColor(bladeDayA, '#375EB8', bladeNightA, dn);
    const bladeHi = triColor(bladeDayB, '#6A7FC4', bladeNightB, dn);

    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(sc, sc);

    // Dynamic ground cast shadow (tower + subtle rotating blades)
    const shCol = dn > 0.5 ? 'rgba(6, 14, 24, 0.34)' : 'rgba(18, 72, 30, 0.28)';
    ctx.save();
    ctx.fillStyle = shCol;
    ctx.beginPath();
    ctx.moveTo(-12, 4);
    ctx.lineTo(12, -2);
    ctx.lineTo(towerH * 0.72 + 10, towerH * 0.42 - 6);
    ctx.lineTo(towerH * 0.72 - 6, towerH * 0.42 + 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Circular concrete footing pad
    ctx.fillStyle = padCol;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.ellipse(0, 3, 28, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tapered tower shaft
    const bw = 11.5;
    const tw = 6.2;
    ctx.beginPath();
    ctx.moveTo(-bw, 3);
    ctx.lineTo(-tw, -towerH);
    ctx.lineTo(tw, -towerH);
    ctx.lineTo(bw, 3);
    ctx.quadraticCurveTo(0, 9, -bw, 3);
    ctx.closePath();
    const tGrad = ctx.createLinearGradient(-bw, 0, bw, 0);
    tGrad.addColorStop(0, towerLight);
    tGrad.addColorStop(0.58, towerLight);
    tGrad.addColorStop(1, towerShade);
    ctx.fillStyle = tGrad;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.85;
    ctx.stroke();

    // Rounded nacelle housing behind hub
    const hy = -towerH - 2;
    ctx.fillStyle = towerLight;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.roundRect(-10, hy - 14, 28, 22, 10);
    ctx.fill();
    ctx.stroke();

    // 3 Sleek Isometric Rotating Blades
    const hx = -3;
    const hubY = hy - 2;

    for (let i = 0; i < 3; i++) {
      const a = angle + (i * Math.PI * 2) / 3;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      // Slight perspective foreshortening matching isometric camera
      const tipX = hx + cos * bladeR * 0.96;
      const tipY = hubY + sin * bladeR * 0.88;
      const perpX = -sin;
      const perpY = cos;
      const midX = hx + cos * bladeR * 0.34;
      const midY = hubY + sin * bladeR * 0.31;

      const rootW = 4.2;
      const bellyW = 6.8;

      ctx.beginPath();
      ctx.moveTo(hx + perpX * rootW * 0.6, hubY + perpY * rootW * 0.6);
      ctx.quadraticCurveTo(midX + perpX * bellyW, midY + perpY * bellyW, tipX, tipY);
      ctx.quadraticCurveTo(midX - perpX * 2.2, midY - perpY * 2.2, hx - perpX * rootW * 0.5, hubY - perpY * rootW * 0.5);
      ctx.closePath();

      const bGrad = ctx.createLinearGradient(hx, hubY, tipX, tipY);
      bGrad.addColorStop(0, bladeCol);
      bGrad.addColorStop(0.55, bladeHi);
      bGrad.addColorStop(1, bladeCol);
      ctx.fillStyle = bGrad;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.55;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    // Center hub spinner dome
    ctx.fillStyle = towerLight;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(hx, hubY, 10.5, 11.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tiny inner spinner ring
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.ellipse(hx - 1.5, hubY + 1, 3.8, 4.2, -0.15, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function drawWindTurbineScene(ctx, state) {
    const { dn, time, revealScale, rotorAngleA, rotorAngleB } = state;

    // Small background meadow tree on upper-left
    const ts = easeOutBack(clamp((revealScale - 0.1) / 0.75, 0, 1));
    if (ts > 0.02) {
      drawIsoTree(ctx, 94, 158, 0.68 * ts, dn, Math.sin(time * 2.4) * (1 + dn * 1.4));
      // Edge peeking canopy on right
      drawIsoTree(ctx, 434, 294, 0.78 * ts, dn, Math.sin(time * 2.1 + 1.2) * (1 + dn * 1.4));
    }

    // Back-right turbine (partially cropped at top-right)
    drawSingleTurbine(ctx, 392, 182, 146, 98, rotorAngleB, dn, clamp((revealScale - 0.18) / 0.82, 0, 1));

    // Hero center wind turbine
    drawSingleTurbine(ctx, 232, 312, 154, 112, rotorAngleA, dn, revealScale);
  }

  /* -------------------------------------------------------------------------
     CARD 3: EV TRUCK DEPOT SCENE
     ------------------------------------------------------------------------- */
  function drawChargerPillar(ctx, ox, oy, u0, v0, dn, ink) {
    const p = (u, v, z = 0) => iso(ox, oy, u, v, z);
    const bodyLeft = triColor('#F3F6FB', '#F7D2C0', '#7081AD', dn);
    const bodyRight = triColor('#CFD9EA', '#DFB2A0', '#50608C', dn);
    const bodyTop = triColor('#FFFFFF', '#FFE4D6', '#8395C2', dn);
    const trimCol = triColor('#2454BE', '#3353A4', '#F5A615', dn);
    const screenCol = triColor('#204EB8', '#294CA3', '#F5AE18', dn);
    const boltCol = triColor('#FFFFFF', '#FFF3DA', '#162038', dn);

    const wU = 22;
    const wV = 34;
    const h = 84;

    // Blue / amber base plinth
    drawIsoBox(ctx, ox, oy, u0, u0 + wU, v0, v0 + wV, 4, 20, { left: trimCol, right: trimCol, top: trimCol }, ink, 1.5);

    // Main upright column body
    drawIsoBox(ctx, ox, oy, u0, u0 + wU, v0, v0 + wV, 20, h - 8, { left: bodyLeft, right: bodyRight, top: bodyTop }, ink, 1.6);

    // Smooth rounded capsule hood cap matching Inspora charger silhouette
    const cL0 = p(u0, v0 + wV, h - 10);
    const cL1 = p(u0 + wU, v0 + wV, h - 10);
    const cR0 = p(u0, v0, h - 10);
    const cR1 = p(u0 + wU, v0, h - 10);
    const cML = p(u0 + wU * 0.5, v0 + wV, h + 6);
    const cMR = p(u0 + wU * 0.5, v0, h + 6);

    // Top curved dome ridge
    ctx.beginPath();
    ctx.moveTo(cL0[0], cL0[1]);
    ctx.quadraticCurveTo(cML[0], cML[1], cL1[0], cL1[1]);
    ctx.lineTo(cR1[0], cR1[1]);
    ctx.quadraticCurveTo(cMR[0], cMR[1], cR0[0], cR0[1]);
    ctx.closePath();
    ctx.fillStyle = bodyTop;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Front-left arched face
    ctx.beginPath();
    ctx.moveTo(cL0[0], cL0[1]);
    ctx.quadraticCurveTo(cML[0], cML[1], cL1[0], cL1[1]);
    ctx.closePath();
    ctx.fillStyle = bodyLeft;
    ctx.fill();
    ctx.stroke();

    // Glowing charger screen on front-left face (v = v0 + wV)
    const scPts = [
      p(u0 + 3.5, v0 + wV + 0.5, 48),
      p(u0 + wU - 3.5, v0 + wV + 0.5, 48),
      p(u0 + wU - 3.5, v0 + wV + 0.5, 71),
      p(u0 + 3.5, v0 + wV + 0.5, 71),
    ];
    drawPoly(ctx, scPts, screenCol, ink, 1.4);

    // Soft amber screen glow halo at night
    if (dn > 0.45) {
      const scMid = p(u0 + wU * 0.5, v0 + wV + 0.5, 59);
      ctx.save();
      ctx.globalAlpha = (dn - 0.45) * 0.65;
      const gg = ctx.createRadialGradient(scMid[0], scMid[1], 2, scMid[0], scMid[1], 26);
      gg.addColorStop(0, 'rgba(255, 195, 45, 0.78)');
      gg.addColorStop(1, 'rgba(255, 180, 30, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(scMid[0], scMid[1], 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const boltPt = p(u0 + wU * 0.5, v0 + wV + 1, 59.5);
    drawLightningIcon(ctx, boltPt[0], boltPt[1], 10, boltCol);

    // Side holstered nozzle on front-right face (u = u0 + wU)
    const h0 = p(u0 + wU + 0.8, v0 + 12, 54);
    const h1 = p(u0 + wU + 0.8, v0 + 22, 54);
    const h2 = p(u0 + wU + 0.8, v0 + 22, 34);
    const h3 = p(u0 + wU + 0.8, v0 + 12, 34);
    drawPoly(ctx, [h0, h1, h2, h3], trimCol, ink, 1.3);
  }

  function drawSemiTruck(ctx, ox, oy, slideU, dn, ink, scale = 1.15) {
    // Slide smoothly along the depot road (+U axis)
    const tx = ox + slideU * UX;
    const ty = oy + slideU * UY;

    ctx.save();
    ctx.translate(tx, ty);
    ctx.scale(scale, scale);

    const p = (u, v, z = 0) => iso(0, 0, u, v, z);

    const blueMain = triColor('#2958C6', '#254DB0', '#1C3F99', dn);
    const blueDark = triColor('#1B419C', '#19398C', '#122B70', dn);
    const blueLight = triColor('#4274E2', '#3D69CC', '#2C56B8', dn);
    const whiteSide = triColor('#EEF3FA', '#F4D1C0', '#6E7FA8', dn);
    const whiteTop = triColor('#FFFFFF', '#FCE0D0', '#8798C2', dn);
    const glassCol = triColor('#F8FBFF', '#FDE2D2', '#6B7CA8', dn);
    const tireCol = '#192235';
    const rimCol = triColor('#5A82DA', '#5678C4', '#38559E', dn);

    // Truck cast ground shadow
    drawPoly(
      ctx,
      [p(-54, 4, 0), p(82, 4, 0), p(82, 70, 0), p(-54, 70, 0)],
      dn > 0.5 ? 'rgba(6, 12, 26, 0.45)' : 'rgba(20, 32, 56, 0.24)',
      null
    );

    // Subtle headlight beams when night or departing
    if (dn > 0.45 || slideU > 8) {
      const beamAlpha = clamp(Math.max((dn - 0.45) * 0.4, slideU > 8 ? 0.28 : 0), 0, 0.35);
      ctx.save();
      ctx.globalAlpha = beamAlpha;
      const b0 = p(76, 12, 16);
      const b1 = p(76, 56, 16);
      const b2 = p(155, 74, 0);
      const b3 = p(155, -4, 0);
      const bg = ctx.createLinearGradient(b0[0], b0[1], b2[0], b2[1]);
      bg.addColorStop(0, 'rgba(255, 224, 125, 0.85)');
      bg.addColorStop(1, 'rgba(255, 224, 125, 0)');
      drawPoly(ctx, [b0, b1, b2, b3], bg, null);
      ctx.restore();
    }

    // 1. Rear flatbed chassis & fifth-wheel hitch deck
    drawIsoBox(
      ctx,
      0,
      0,
      -52,
      -4,
      8,
      62,
      12,
      26,
      { left: blueDark, right: blueMain, top: blueLight },
      ink,
      1.5
    );

    // Circular fifth-wheel hitch plate on rear deck
    const fwC = p(-28, 35, 27);
    ctx.fillStyle = whiteTop;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.ellipse(fwC[0], fwC[1], 19, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = blueMain;
    ctx.beginPath();
    ctx.ellipse(fwC[0], fwC[1], 6, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Twin rear wheels on visible left side (v = 63)
    const drawWheel = (wu) => {
      const wc = p(wu, 63, 11);
      ctx.fillStyle = tireCol;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(wc[0], wc[1], 11.5, 13.5, -0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = rimCol;
      ctx.beginPath();
      ctx.ellipse(wc[0] + 0.5, wc[1] + 0.5, 5.5, 6.8, -0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };
    drawWheel(-40);
    drawWheel(-17);

    // 2. Mid-section pale-white battery pack module with lightning bolt
    drawIsoBox(
      ctx,
      0,
      0,
      -8,
      18,
      10,
      62,
      12,
      46,
      { left: whiteSide, right: whiteSide, top: whiteTop },
      ink,
      1.5
    );
    const truckBolt = p(5, 63, 28);
    drawLightningIcon(ctx, truckBolt[0], truckBolt[1], 10, ink);

    // 3. Tall Aerodynamic Royal-Blue Electric Semi Cab
    drawIsoBox(
      ctx,
      0,
      0,
      16,
      78,
      8,
      62,
      12,
      54,
      { left: blueDark, right: blueMain, top: blueLight },
      ink,
      1.6
    );

    // Upper sculpted cab sleeper & sloped nose roof
    drawPoly(
      ctx,
      [p(16, 62, 54), p(78, 62, 54), p(68, 62, 92), p(20, 62, 102), p(16, 62, 96)],
      blueDark,
      ink,
      1.6
    );
    drawPoly(
      ctx,
      [p(78, 8, 54), p(78, 62, 54), p(68, 62, 92), p(68, 8, 92)],
      blueMain,
      ink,
      1.6
    );
    drawPoly(
      ctx,
      [p(20, 8, 102), p(68, 8, 92), p(68, 62, 92), p(20, 62, 102)],
      blueLight,
      ink,
      1.6
    );

    // Side cab window (white pane on v = 62)
    drawPoly(
      ctx,
      [p(28, 62.5, 52), p(62, 62.5, 52), p(60, 62.5, 76), p(28, 62.5, 82)],
      glassCol,
      ink,
      1.4
    );

    // Split front windshield (2 bright white panes)
    drawPoly(
      ctx,
      [p(76.5, 13, 58), p(76.5, 33, 58), p(69.5, 33, 86), p(69.5, 13, 86)],
      glassCol,
      ink,
      1.4
    );
    drawPoly(
      ctx,
      [p(76.5, 37, 58), p(76.5, 57, 58), p(69.5, 57, 86), p(69.5, 37, 86)],
      glassCol,
      ink,
      1.4
    );

    // Front grille vents & headlights
    drawPoly(ctx, [p(78.5, 22, 24), p(78.5, 48, 24), p(78.5, 48, 28), p(78.5, 22, 28)], ink, null);
    drawPoly(ctx, [p(78.5, 24, 32), p(78.5, 46, 32), p(78.5, 46, 35.5), p(78.5, 24, 35.5)], ink, null);

    const hlFill = dn > 0.45 ? '#FFE07A' : '#EAF2FF';
    drawPoly(ctx, [p(78.5, 11, 20), p(78.5, 19, 20), p(78.5, 19, 27), p(78.5, 11, 27)], hlFill, ink, 1.15);
    drawPoly(ctx, [p(78.5, 51, 20), p(78.5, 59, 20), p(78.5, 59, 27), p(78.5, 51, 27)], hlFill, ink, 1.15);

    // Front wheel on left side
    drawWheel(42);
    ctx.restore();
  }

  function drawEvDepotScene(ctx, state) {
    const { dn, time, revealScale, truckSlide } = state;
    const ink = triColor('#142136', '#161E31', '#090F1E', dn);

    // Top-right isometric tree behind the chargers on the upper grass bank
    const ts = easeOutBack(clamp((revealScale - 0.15) / 0.75, 0, 1));
    if (ts > 0.02) {
      drawIsoTree(ctx, 368, 122, 0.92 * ts, dn, Math.sin(time * 1.6 + 1.4) * 1.1);
    }

    const cs = easeOutBack(clamp(revealScale, 0, 1));
    if (cs <= 0.02) return;

    // Charger island seated squarely on the upper-right lane of the concrete depot road!
    const cOx = 210;
    const cOy = 128;
    const unitScale = 1.12;
    const p = (u, v, z = 0) => iso(cOx, cOy, u, v, z);

    ctx.save();
    const piv = p(36, 18, 0);
    ctx.translate(piv[0], piv[1]);
    ctx.scale(cs * unitScale, cs * unitScale);
    ctx.translate(-piv[0], -piv[1]);

    // Raised concrete charger island platform
    const padTop = triColor('#F5F8FD', '#FCE1D2', '#7182AD', dn);
    const padSide = triColor('#CFD8E8', '#DDB19E', '#4F5F88', dn);
    drawIsoBox(ctx, cOx, cOy, -12, 114, -8, 42, 0, 5, { top: padTop, left: padSide, right: padSide }, ink, 1.5);

    // Back-left charger pillar
    drawChargerPillar(ctx, cOx, cOy, -2, 0, dn, ink);

    // Central transformer power cabinet
    drawIsoBox(
      ctx,
      cOx,
      cOy,
      24,
      80,
      2,
      36,
      5,
      62,
      {
        left: triColor('#EAEFF8', '#F2CCB9', '#6475A0', dn),
        right: triColor('#C8D3E6', '#D9AD9A', '#475782', dn),
        top: triColor('#FFFFFF', '#FFE4D6', '#7B8CB8', dn),
      },
      ink,
      1.5
    );
    ctx.strokeStyle = triColor('#9FAEC9', '#B99282', '#354368', dn);
    ctx.lineWidth = 1.35;
    for (let k = 0; k < 4; k++) {
      const z = 44 + k * 4;
      const a = p(32, 36.5, z);
      const b = p(72, 36.5, z);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }

    // Front-right charger pillar (behind cab front-left edge, closely flanking the truck bay!)
    drawChargerPillar(ctx, cOx, cOy, 82, 0, dn, ink);

    // Charging cable curving gracefully down from front charger pillar into the truck!
    if (Math.abs(truckSlide) < 14) {
      const cab0 = p(104, 20, 42);
      const cab1 = p(118, 38, 22);
      const cab2 = p(94, 54, 28);
      ctx.strokeStyle = dn > 0.5 ? '#FFB61C' : ink;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cab0[0], cab0[1]);
      ctx.quadraticCurveTo(cab1[0], cab1[1], cab2[0], cab2[1]);
      ctx.stroke();
    }

    ctx.restore();

    // Blue electric semi-truck parked snugly right in front of the twin chargers!
    drawSemiTruck(ctx, 184, 192, truckSlide, dn, ink, 1.16);
  }

  /* =========================================================================
     ISOMETRIC FLOCKING PARTICLE TYPOGRAPHY SYSTEM
     ========================================================================= */
  class ParticleTextField {
    constructor({ centerX, centerY, anchorX, anchorY, count = 820, seed = 1 }) {
      this.cx = centerX;
      this.cy = centerY;
      this.anchorX = anchorX;
      this.anchorY = anchorY;
      this.count = count;
      this.rand = mulberry32(seed);
      this.label = '';
      this.goldMode = 0; // 0 = crisp white, 1 = glowing amber-gold
      this.targetGold = 0;
      this.targets = [];
      this.particles = [];

      // Initialize fluttering leaf/petal particles
      for (let i = 0; i < count; i++) {
        const a = this.rand() * Math.PI * 2;
        const r = 45 + this.rand() * 145;
        this.particles.push({
          x: centerX + Math.cos(a) * r,
          y: centerY + Math.sin(a) * r * 0.65,
          vx: (this.rand() - 0.5) * 2.5,
          vy: (this.rand() - 0.5) * 2.5,
          tx: centerX,
          ty: centerY,
          len: 5.0 + this.rand() * 3.8,
          wid: 2.0 + this.rand() * 1.35,
          angle: this.rand() * Math.PI,
          spin: (this.rand() - 0.5) * 0.08,
          shade: this.rand(),
          phase: this.rand() * Math.PI * 2,
          inStream: 0,
          streamT: this.rand(),
          active: true,
        });
      }

      // Generous offscreen text rasterizer for big, bold isometric lawn typography
      this.sampleCanvas = createOffscreen(460, 260);
      this.sampleCtx = this.sampleCanvas.getContext('2d', { willReadFrequently: true });
    }

    setLabel(text, { gold = false, burst = true } = {}) {
      const changed = text !== this.label;
      this.targetGold = gold ? 1 : 0;
      if (!changed) return;
      this.label = text;

      const sctx = this.sampleCtx;
      const sw = this.sampleCanvas.width;
      const sh = this.sampleCanvas.height;
      sctx.clearRect(0, 0, sw, sh);

      // Isometric ground-plane affine transform matching +30° lawn axis!
      sctx.save();
      sctx.translate(sw * 0.5, sh * 0.52);
      sctx.transform(0.866, 0.5, -0.76, 0.56, 0, 0);
      const fontSize = text.length >= 5 ? 72 : text.length === 4 ? 76 : 82;
      sctx.font = `900 ${fontSize}px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      sctx.textAlign = 'center';
      sctx.textBaseline = 'middle';
      sctx.fillStyle = '#ffffff';
      sctx.fillText(text, 0, 0);
      sctx.restore();

      const img = sctx.getImageData(0, 0, sw, sh).data;
      const pts = [];
      const step = 3.1;
      for (let y = 4; y < sh - 4; y += step) {
        for (let x = 4; x < sw - 4; x += step) {
          const ix = Math.floor(x);
          const iy = Math.floor(y);
          const alpha = img[(iy * sw + ix) * 4 + 3];
          if (alpha > 105) {
            pts.push([
              this.cx + (x - sw * 0.5) + (this.rand() - 0.5) * 2.5,
              this.cy + (y - sh * 0.52) + (this.rand() - 0.5) * 2.5,
            ]);
          }
        }
      }

      for (let i = pts.length - 1; i > 0; i--) {
        const j = Math.floor(this.rand() * (i + 1));
        const tmp = pts[i];
        pts[i] = pts[j];
        pts[j] = tmp;
      }

      this.targets = pts;
      const nPts = Math.max(1, pts.length);

      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        if (i < pts.length) {
          pt.tx = pts[i][0];
          pt.ty = pts[i][1];
          pt.active = true;
        } else {
          const dup = pts[i % nPts];
          pt.tx = dup[0] + (this.rand() - 0.5) * 3.4;
          pt.ty = dup[1] + (this.rand() - 0.5) * 3.4;
          pt.active = i < Math.min(this.particles.length, Math.max(820, nPts + 220));
        }

        if (burst) {
          const ang = this.rand() * Math.PI * 2;
          const spd = 2.6 + this.rand() * 6.4;
          pt.vx += Math.cos(ang) * spd;
          pt.vy += Math.sin(ang) * spd - (1.8 + this.rand() * 3.2);
        }
      }
    }

    gust(strength = 1, upward = 2.6) {
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        const ang = this.rand() * Math.PI * 2;
        pt.vx += Math.cos(ang) * (2.5 + this.rand() * 5.2) * strength;
        pt.vy += (Math.sin(ang) * 3.6 - upward - this.rand() * 3.8) * strength;
      }
    }

    update(dt, time, pointer, { reveal, windSwirl = 0 }) {
      const k = Math.min(dt * 60, 2.2);
      this.goldMode += (this.targetGold - this.goldMode) * 0.09 * k;

      const hasPointer = pointer && pointer.active;
      const px = hasPointer ? pointer.x : -999;
      const py = hasPointer ? pointer.y : -999;
      const pvx = hasPointer ? pointer.vx : 0;
      const pvy = hasPointer ? pointer.vy : 0;

      const ctrlX = (this.cx + this.anchorX) * 0.5 + (this.anchorX > this.cx ? 58 : -46);
      const ctrlY = (this.cy + this.anchorY) * 0.5 - 26;

      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];

        // Ambient swirling golden wind particles around Card 2 turbines at night (keeps 8.2MW ultra-dense!)
        const isAmbientFlyer = windSwirl > 0.05 && i % 9 === 0;

        if (isAmbientFlyer) {
          const swirlT = (time * (0.44 + (i % 7) * 0.04) + pt.phase) % 6.283;
          const rad = 36 + (i % 13) * 11.5 + Math.sin(time * 1.4 + pt.phase) * 20;
          const gx = this.anchorX + Math.cos(swirlT) * rad * 1.15 - 12;
          const gy = this.anchorY + Math.sin(swirlT) * rad * 0.85 + 52;
          pt.vx += (gx - pt.x) * 0.028 * k;
          pt.vy += (gy - pt.y) * 0.028 * k;
          pt.vx *= Math.pow(0.88, k);
          pt.vy *= Math.pow(0.88, k);
          pt.x += pt.vx * k;
          pt.y += pt.vy * k;
          pt.angle = Math.atan2(pt.vy, pt.vx);
          continue;
        }

        // Pointer fluid wake + live upward energy stream!
        if (hasPointer) {
          const dx = pt.x - px;
          const dy = pt.y - py;
          const distSq = dx * dx + dy * dy;
          if (distSq < 5200 && distSq > 1) {
            const dist = Math.sqrt(distSq);
            const force = (1 - dist / 72) * 2.5;
            pt.vx += ((dx / dist) * force - (dy / dist) * force * 0.55 + pvx * 0.14) * k;
            pt.vy += ((dy / dist) * force + (dx / dist) * force * 0.55 + pvy * 0.14 - 0.35) * k;

            if (pt.inStream <= 0 && i % 3 === 0) {
              pt.inStream = 1;
              pt.streamT = 0.02;
            }
          }
        }

        if (pt.inStream > 0) {
          pt.streamT += dt * (1.1 + (i % 5) * 0.16);
          if (pt.streamT >= 1) {
            pt.inStream = 0;
            pt.vx = (this.rand() - 0.5) * 2.8;
            pt.vy = 1.6 + this.rand() * 1.8;
          } else {
            const s = pt.streamT;
            const omt = 1 - s;
            const sx = omt * omt * pt.tx + 2 * omt * s * ctrlX + s * s * this.anchorX;
            const sy = omt * omt * pt.ty + 2 * omt * s * ctrlY + s * s * this.anchorY;
            const jitter = Math.sin(s * 14 + pt.phase) * 9 * Math.sin(s * Math.PI);
            pt.vx += (sx + jitter - pt.x) * 0.24 * k;
            pt.vy += (sy + jitter * 0.6 - pt.y) * 0.24 * k;
            pt.vx *= Math.pow(0.75, k);
            pt.vy *= Math.pow(0.75, k);
            pt.x += pt.vx * k;
            pt.y += pt.vy * k;
            pt.angle = Math.atan2(pt.vy, pt.vx);
            continue;
          }
        }

        // Crisp spring return to isometric glyph target coordinate
        const pull = (0.118 + (i % 7) * 0.007) * clamp(reveal, 0.08, 1);
        const wobbleX = Math.sin(time * 2.0 + pt.phase) * 0.55;
        const wobbleY = Math.cos(time * 1.7 + pt.phase * 1.3) * 0.42;
        pt.vx += (pt.tx + wobbleX - pt.x) * pull * k;
        pt.vy += (pt.ty + wobbleY - pt.y) * pull * k;

        pt.vx *= Math.pow(0.78, k);
        pt.vy *= Math.pow(0.78, k);
        pt.x += pt.vx * k;
        pt.y += pt.vy * k;

        const speedSq = pt.vx * pt.vx + pt.vy * pt.vy;
        if (speedSq > 0.35) {
          pt.angle = Math.atan2(pt.vy, pt.vx);
        } else {
          pt.angle += Math.sin(time * 1.5 + pt.phase) * 0.014 * k;
        }
      }
    }

    draw(ctx, revealAlpha, dn) {
      if (revealAlpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = clamp(revealAlpha, 0, 1);

      // Subtle grounding shadow pass under letters so white petals pop cleanly off bright grass
      const shAlpha = this.goldMode > 0.5 ? 0.22 : dn > 0.5 ? 0.28 : 0.16;
      ctx.fillStyle = `rgba(10, 32, 22, ${shAlpha})`;
      for (let i = 0; i < this.particles.length; i += 2) {
        const pt = this.particles[i];
        if (!pt.active) continue;
        ctx.beginPath();
        ctx.ellipse(pt.x + 1.2, pt.y + 2.2, pt.len * 0.5, pt.wid * 0.5, pt.angle, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3-tone color palette blended smoothly between White & Luminous Amber-Gold
      const wCols = dn > 0.5
        ? ['#E5EEFC', '#C8D6EE', '#FFFFFF']
        : ['#FFFFFF', '#F0F8F2', '#DCECE1'];
      const gCols = ['#FFD84A', '#FFB419', '#F28B0C'];
      const pal = [
        lerpColor(wCols[0], gCols[0], this.goldMode),
        lerpColor(wCols[1], gCols[1], this.goldMode),
        lerpColor(wCols[2], gCols[2], this.goldMode),
      ];

      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        if (!pt.active) continue;
        const cIdx = pt.shade < 0.38 ? 0 : pt.shade < 0.74 ? 1 : 2;
        ctx.fillStyle = pal[cIdx];
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.angle);
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.len * 0.52, pt.wid * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }
  }

  /* =========================================================================
     DIAGONAL ORGANIC STIPPLE / GRASS-BLADE REVEAL MASK
     ========================================================================= */
  function buildStippleStamps(seed) {
    const rand = mulberry32(seed);
    const stamps = [];
    for (let i = 0; i < 420; i++) {
      const u = rand(); // 0..1 along diagonal wavefront
      const perp = (rand() - 0.5) * 1.15;
      stamps.push({
        u,
        perp,
        jitter: (rand() - 0.5) * 0.16,
        len: 7 + rand() * 14,
        wid: 1.5 + rand() * 2.2,
        ang: (rand() - 0.5) * 0.45,
        dot: rand() > 0.65,
      });
    }
    return stamps;
  }

  function applyDiagonalStippleMask(ctx, progress, bgHex, variant, stamps) {
    if (progress >= 0.995) return;

    // Cover unrevealed upper-right / bottom-right half cleanly with card background + organic brush frontier
    const diagMax = W * 0.78 + H * 0.62;
    const front = lerp(-90, diagMax + 90, easeInOutCubic(progress));

    ctx.save();
    // Clip everything beyond the diagonal wavefront back to pure card bg
    ctx.beginPath();
    // Line equation: 0.78*x + 0.62*y = front
    const yAt0 = front / 0.62;
    const yAtW = (front - 0.78 * W) / 0.62;
    ctx.moveTo(0, yAt0);
    ctx.lineTo(W, yAtW);
    ctx.lineTo(W + 40, -40);
    ctx.lineTo(W + 40, H + 40);
    ctx.lineTo(-40, H + 40);
    ctx.lineTo(0, yAt0);
    // Actually we want the region where 0.78*x + 0.62*y > front (bottom-right/right side) to be hidden!
    ctx.closePath();

    // Clean half-plane polygon covering 0.78*x + 0.62*y >= front
    ctx.beginPath();
    ctx.moveTo(-20, (front + 20 * 0.78) / 0.62);
    ctx.lineTo(W + 20, (front - (W + 20) * 0.78) / 0.62);
    ctx.lineTo(W + 20, H + 120);
    ctx.lineTo(-20, H + 120);
    ctx.closePath();
    ctx.fillStyle = bgHex;
    ctx.fill();

    // Organic feathered stipple strokes (grass blades or road gravel pebbles) breaking up the reveal edge!
    const nx = 0.78;
    const ny = 0.62;
    const tx = -ny;
    const ty = nx;

    for (let i = 0; i < stamps.length; i++) {
      const s = stamps[i];
      const along = (s.u - 0.45) * 680;
      const offset = s.jitter * 190;
      const px = front * nx * 0.68 + tx * along + nx * offset + 75;
      const py = front * ny * 0.68 + ty * along + ny * offset + 45;
      if (px < -20 || px > W + 20 || py < -20 || py > H + 20) continue;

      const signed = px * nx + py * ny - front;
      if (signed < -6 || signed > 72) continue;

      if (signed < 28) {
        // White negative-space stipple notches eating slightly into revealed side
        ctx.fillStyle = bgHex;
        ctx.beginPath();
        ctx.ellipse(px, py, s.wid * 1.4, s.len * 0.55, s.ang, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Sprouting grass blades / road pebbles jumping ahead of the wave!
        if (variant === 'depot' && py > 64 + px * 0.577 && py < 244 + px * 0.577) {
          ctx.fillStyle = '#9BA5B6';
          ctx.beginPath();
          ctx.ellipse(px, py, s.wid * 1.5, s.wid * 1.1, s.ang, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = variant === 'wind' && py < 74 + px * 0.577 ? '#E6B348' : '#4BA237';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + Math.sin(s.ang) * 4, py - s.len * 0.65);
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  }

  /* =========================================================================
     APP STATE, STORY CHOREOGRAPHER & INTERACTION CONTROLLER
     ========================================================================= */
  const appState = {
    // Visual lighting blend: 0 = Day, 1 = Night
    dn: 0,
    targetDn: 0,
    autoStory: true,
    storyTime: 0,
    storyPhase: 'intro',

    // Interactive user parameters (adjustable via card CTA drawers!)
    solarPanels: 14, // 6..14 panels -> 6.4kW at 14 panels
    sunlightFactor: 1.0, // 0.6..1.35
    windSpeedDay: 5.5, // m/s -> 1.8MW
    windSpeedNight: 12.2, // m/s -> 8.2MW
    depotChargeDay: 18, // %
    depotChargeNight: 46, // % -> ramps to 100%
    depotTargetPct: 100,

    // Live animated simulation variables
    rotorAngleA: -0.52,
    rotorAngleB: 0.4,
    truckSlide: -240, // -240 = entering from top-left, 0 = parked, +280 = departed bottom-right
    truckTargetSlide: 0,
    nightChargeRamp: 0, // 0..1 progress from 46% -> 100%
    manualDepotOverride: null,

    // Staggered intro stipple reveal (0..1 per card)
    reveal: { solar: 0, wind: 0, depot: 0 },
    revealClock: 0,

    // Active configurator drawer
    openDrawer: null,
  };

  function computeSolarKw() {
    if (appState.dn > 0.55) return 0.0;
    const kw = (appState.solarPanels / 14) * 6.4 * appState.sunlightFactor;
    return Math.round(kw * 10) / 10;
  }

  function computeWindMw() {
    const isNight = appState.dn > 0.5;
    const spd = isNight ? appState.windSpeedNight : appState.windSpeedDay;
    // Cubic-like clean wind curve matching 5.5 m/s -> 1.8MW, 12.2 m/s -> 8.2MW
    const mw = isNight
      ? (spd / 12.2) * 8.2
      : (spd / 5.5) * 1.8;
    return Math.round(mw * 10) / 10;
  }

  function computeDepotPct() {
    if (appState.manualDepotOverride !== null) return appState.manualDepotOverride;
    if (appState.dn <= 0.48) {
      // Morning fully-charged departure state during story finale!
      if (appState.truckTargetSlide > 100) return appState.depotTargetPct;
      return appState.depotChargeDay;
    }
    return appState.nightChargeRamp > 0.55 ? appState.depotTargetPct : appState.depotChargeNight;
  }

  /* =========================================================================
     CANVAS SETUP & PRE-BAKED TEXTURES
     ========================================================================= */
  const cardConfigs = [
    {
      key: 'solar',
      canvasId: 'canvasSolar',
      seed: 101,
      particle: new ParticleTextField({
        centerX: 162,
        centerY: 372,
        anchorX: 204,
        anchorY: 222,
        count: 1120,
        seed: 701,
      }),
      stamps: buildStippleStamps(301),
    },
    {
      key: 'wind',
      canvasId: 'canvasWind',
      seed: 202,
      particle: new ParticleTextField({
        centerX: 196,
        centerY: 376,
        anchorX: 230,
        anchorY: 158,
        count: 1160,
        seed: 702,
      }),
      stamps: buildStippleStamps(302),
    },
    {
      key: 'depot',
      canvasId: 'canvasDepot',
      seed: 303,
      particle: new ParticleTextField({
        centerX: 132,
        centerY: 378,
        anchorX: 282,
        anchorY: 244,
        count: 1080,
        seed: 703,
      }),
      stamps: buildStippleStamps(303),
    },
  ];

  const cards = cardConfigs.map((cfg) => {
    const canvas = document.getElementById(cfg.canvasId);
    const ctx = canvas.getContext('2d');
    const dayTex = bakeMeadowLayer({ mode: 'day', variant: cfg.key, seed: cfg.seed });
    const nightTex = bakeMeadowLayer({ mode: 'night', variant: cfg.key, seed: cfg.seed });

    const pointer = { active: false, x: -999, y: -999, vx: 0, vy: 0, energy: 0 };

    const updatePointer = (ev) => {
      const rect = canvas.getBoundingClientRect();
      const nx = ((ev.clientX - rect.left) / rect.width) * W;
      const ny = ((ev.clientY - rect.top) / rect.height) * H;
      if (pointer.active) {
        pointer.vx = clamp(nx - pointer.x, -30, 30);
        pointer.vy = clamp(ny - pointer.y, -30, 30);
      }
      pointer.x = nx;
      pointer.y = ny;
      pointer.active = true;
    };

    canvas.addEventListener('pointermove', updatePointer);
    canvas.addEventListener('pointerdown', (ev) => {
      updatePointer(ev);
      cfg.particle.gust(0.85, 2.2);
    });
    canvas.addEventListener('pointerleave', () => {
      pointer.active = false;
      pointer.vx = 0;
      pointer.vy = 0;
    });

    return { ...cfg, canvas, ctx, dayTex, nightTex, pointer };
  });

  function resizeCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    for (const c of cards) {
      const targetW = Math.round(W * dpr);
      const targetH = Math.round(H * dpr);
      if (c.canvas.width !== targetW || c.canvas.height !== targetH) {
        c.canvas.width = targetW;
        c.canvas.height = targetH;
      }
    }
  }
  resizeCanvases();
  window.addEventListener('resize', resizeCanvases);

  /* =========================================================================
     UI CONTROLS & THEME SYNC
     ========================================================================= */
  const btnDay = document.getElementById('btnDay');
  const btnNight = document.getElementById('btnNight');
  const btnAutoStory = document.getElementById('btnAutoStory');
  const btnReplay = document.getElementById('btnReplay');

  function applyThemeDom(isNight) {
    document.body.dataset.theme = isNight ? 'night' : 'day';
    btnDay.classList.toggle('is-active', !isNight);
    btnDay.setAttribute('aria-checked', String(!isNight));
    btnNight.classList.toggle('is-active', isNight);
    btnNight.setAttribute('aria-checked', String(isNight));
  }

  function setTimeOfDay(isNight, { userInitiated = false } = {}) {
    if (userInitiated) {
      appState.autoStory = false;
      btnAutoStory.classList.remove('is-active');
      btnAutoStory.setAttribute('aria-pressed', 'false');
    }

    const wasNight = appState.targetDn > 0.5;
    appState.targetDn = isNight ? 1 : 0;
    applyThemeDom(isNight);

    if (userInitiated && !isNight) {
      // Ensure clean daytime parked state (6.4kW / 1.8MW / 18%) when user selects Day directly
      appState.manualDepotOverride = null;
      appState.nightChargeRamp = 0;
      if (appState.truckTargetSlide > 50 || appState.truckSlide > 50) {
        appState.truckSlide = -180;
      }
      appState.truckTargetSlide = 0;
    }

    if (wasNight !== isNight) {
      cards[0].particle.gust(1.05, 2.4);
      cards[1].particle.gust(1.45, 3.6);
      cards[2].particle.gust(1.15, 2.8);

      if (isNight) {
        appState.nightChargeRamp = 0;
        appState.truckTargetSlide = 0;
        if (appState.truckSlide > 80) appState.truckSlide = -220;
      } else if (!userInitiated) {
        if (appState.nightChargeRamp > 0.5 && appState.manualDepotOverride === null) {
          appState.truckTargetSlide = 290;
        } else {
          appState.truckTargetSlide = 0;
        }
      }
    }
  }

  function triggerReplayIntro() {
    appState.revealClock = 0;
    appState.reveal.solar = 0;
    appState.reveal.wind = 0;
    appState.reveal.depot = 0;
    appState.truckSlide = -250;
    appState.truckTargetSlide = 0;
    appState.nightChargeRamp = 0;
    appState.manualDepotOverride = null;
    appState.storyTime = 0;
    if (appState.targetDn > 0.5) {
      appState.targetDn = 0;
      applyThemeDom(false);
    }
    for (const c of cards) {
      c.particle.gust(0.9, 1.5);
    }
  }

  btnDay.addEventListener('click', () => setTimeOfDay(false, { userInitiated: true }));
  btnNight.addEventListener('click', () => setTimeOfDay(true, { userInitiated: true }));

  btnAutoStory.addEventListener('click', () => {
    appState.autoStory = !appState.autoStory;
    btnAutoStory.classList.toggle('is-active', appState.autoStory);
    btnAutoStory.setAttribute('aria-pressed', String(appState.autoStory));
    if (appState.autoStory) {
      appState.manualDepotOverride = null;
      appState.storyTime = appState.targetDn > 0.5 ? 9.5 : 2.6;
    }
  });

  btnReplay.addEventListener('click', () => {
    triggerReplayIntro();
  });

  /* =========================================================================
     INTERACTIVE CARD CTA CONFIGURATORS ("Size your roof", "Meet the turbines", "Plan a depot")
     ========================================================================= */
  const simBackdrop = document.getElementById('simBackdrop');
  const simDrawer = document.getElementById('simDrawer');
  const simEyebrow = document.getElementById('simEyebrow');
  const simTitle = document.getElementById('simTitle');
  const simBody = document.getElementById('simBody');
  const simClose = document.getElementById('simClose');
  const simDone = document.getElementById('simDone');

  function renderDrawer(type) {
    appState.openDrawer = type;
    if (type === 'solar') {
      simEyebrow.textContent = 'Residential Solar';
      simTitle.textContent = 'Size your roof';
      const peakKw = ((appState.solarPanels / 14) * 6.4 * appState.sunlightFactor).toFixed(1);
      const fullBy = appState.solarPanels >= 12 ? '2:45 PM' : appState.solarPanels >= 9 ? '3:30 PM' : '4:40 PM';
      simBody.innerHTML = `
        <div class="sim-stat-row">
          <div class="sim-stat">
            <span class="sim-stat-label">Daytime solar peak</span>
            <strong class="sim-stat-value" id="statSolarKw">${peakKw}kW</strong>
          </div>
          <div class="sim-stat">
            <span class="sim-stat-label">Battery full by</span>
            <strong class="sim-stat-value" id="statSolarFull">${fullBy}</strong>
          </div>
        </div>
        <label class="sim-field">
          <span class="sim-field-head">
            <span>Active solar panels</span>
            <span class="sim-field-val" id="valPanels">${appState.solarPanels} / 14 panels</span>
          </span>
          <input class="sim-range" id="rangePanels" type="range" min="6" max="14" step="1" value="${appState.solarPanels}" />
        </label>
        <label class="sim-field">
          <span class="sim-field-head">
            <span>Sun irradiance</span>
            <span class="sim-field-val" id="valSun">${Math.round(appState.sunlightFactor * 100)}%</span>
          </span>
          <input class="sim-range" id="rangeSun" type="range" min="60" max="135" step="5" value="${Math.round(appState.sunlightFactor * 100)}" />
        </label>
      `;

      document.getElementById('rangePanels').addEventListener('input', (e) => {
        appState.solarPanels = Number(e.target.value);
        if (appState.targetDn > 0.5) setTimeOfDay(false, { userInitiated: true });
        document.getElementById('valPanels').textContent = `${appState.solarPanels} / 14 panels`;
        const kw = ((appState.solarPanels / 14) * 6.4 * appState.sunlightFactor).toFixed(1);
        document.getElementById('statSolarKw').textContent = `${kw}kW`;
        document.getElementById('statSolarFull').textContent =
          appState.solarPanels >= 12 ? '2:45 PM' : appState.solarPanels >= 9 ? '3:30 PM' : '4:40 PM';
      });

      document.getElementById('rangeSun').addEventListener('input', (e) => {
        appState.sunlightFactor = Number(e.target.value) / 100;
        if (appState.targetDn > 0.5) setTimeOfDay(false, { userInitiated: true });
        document.getElementById('valSun').textContent = `${e.target.value}%`;
        const kw = ((appState.solarPanels / 14) * 6.4 * appState.sunlightFactor).toFixed(1);
        document.getElementById('statSolarKw').textContent = `${kw}kW`;
      });
    } else if (type === 'wind') {
      simEyebrow.textContent = 'Hillside Wind Array';
      simTitle.textContent = 'Meet the turbines';
      const mw = computeWindMw().toFixed(1);
      const isNight = appState.targetDn > 0.5;
      const curSpd = isNight ? appState.windSpeedNight : appState.windSpeedDay;
      simBody.innerHTML = `
        <div class="sim-stat-row">
          <div class="sim-stat">
            <span class="sim-stat-label">Live hill output</span>
            <strong class="sim-stat-value" id="statWindMw">${mw}MW</strong>
          </div>
          <div class="sim-stat">
            <span class="sim-stat-label">Active regime</span>
            <strong class="sim-stat-value" id="statWindMode">${isNight ? 'After dark' : 'Day breeze'}</strong>
          </div>
        </div>
        <label class="sim-field">
          <span class="sim-field-head">
            <span>Wind speed</span>
            <span class="sim-field-val" id="valWind">${curSpd.toFixed(1)} m/s</span>
          </span>
          <input class="sim-range" id="rangeWind" type="range" min="3" max="16" step="0.5" value="${curSpd}" />
        </label>
        <div class="sim-action-row">
          <button class="sim-secondary-btn" id="btnPreviewNightWind" type="button">Switch to night surge (8.2MW)</button>
        </div>
      `;

      document.getElementById('rangeWind').addEventListener('input', (e) => {
        const v = Number(e.target.value);
        if (appState.targetDn > 0.5) {
          appState.windSpeedNight = v;
        } else {
          appState.windSpeedDay = v;
        }
        document.getElementById('valWind').textContent = `${v.toFixed(1)} m/s`;
        document.getElementById('statWindMw').textContent = `${computeWindMw().toFixed(1)}MW`;
        cards[1].particle.gust(0.65, 2.0);
      });

      document.getElementById('btnPreviewNightWind').addEventListener('click', () => {
        appState.windSpeedNight = 12.2;
        setTimeOfDay(true, { userInitiated: true });
        renderDrawer('wind');
      });
    } else if (type === 'depot') {
      simEyebrow.textContent = 'Overnight Fleet Charging';
      simTitle.textContent = 'Plan a depot';
      const curPct = computeDepotPct();
      simBody.innerHTML = `
        <div class="sim-stat-row">
          <div class="sim-stat">
            <span class="sim-stat-label">Truck battery state</span>
            <strong class="sim-stat-value" id="statDepotPct">${curPct}%</strong>
          </div>
          <div class="sim-stat">
            <span class="sim-stat-label">Bay status</span>
            <strong class="sim-stat-value" id="statBayStatus">${appState.truckTargetSlide > 50 ? 'Dispatched' : 'Plugged in'}</strong>
          </div>
        </div>
        <label class="sim-field">
          <span class="sim-field-head">
            <span>Charge level</span>
            <span class="sim-field-val" id="valCharge">${curPct}%</span>
          </span>
          <input class="sim-range" id="rangeCharge" type="range" min="10" max="100" step="2" value="${curPct}" />
        </label>
        <div class="sim-action-row">
          <button class="sim-secondary-btn" id="btnTruckDriveOut" type="button">Dispatch truck (100%)</button>
          <button class="sim-secondary-btn" id="btnTruckPullIn" type="button">Pull in next truck</button>
        </div>
      `;

      document.getElementById('rangeCharge').addEventListener('input', (e) => {
        const v = Number(e.target.value);
        appState.manualDepotOverride = v;
        appState.autoStory = false;
        btnAutoStory.classList.remove('is-active');
        btnAutoStory.setAttribute('aria-pressed', 'false');
        document.getElementById('valCharge').textContent = `${v}%`;
        document.getElementById('statDepotPct').textContent = `${v}%`;
      });

      document.getElementById('btnTruckDriveOut').addEventListener('click', () => {
        appState.manualDepotOverride = 100;
        appState.truckTargetSlide = 290;
        appState.autoStory = false;
        btnAutoStory.classList.remove('is-active');
        document.getElementById('rangeCharge').value = 100;
        document.getElementById('valCharge').textContent = '100%';
        document.getElementById('statDepotPct').textContent = '100%';
        document.getElementById('statBayStatus').textContent = 'Dispatched';
      });

      document.getElementById('btnTruckPullIn').addEventListener('click', () => {
        appState.manualDepotOverride = 18;
        appState.truckSlide = -245;
        appState.truckTargetSlide = 0;
        document.getElementById('rangeCharge').value = 18;
        document.getElementById('valCharge').textContent = '18%';
        document.getElementById('statDepotPct').textContent = '18%';
        document.getElementById('statBayStatus').textContent = 'Plugged in';
      });
    }
  }

  function openSimDrawer(type) {
    appState.autoStory = false;
    btnAutoStory.classList.remove('is-active');
    btnAutoStory.setAttribute('aria-pressed', 'false');
    renderDrawer(type);
    simBackdrop.classList.add('is-open');
    simBackdrop.setAttribute('aria-hidden', 'false');
    simDrawer.classList.add('is-open');
    simDrawer.setAttribute('aria-hidden', 'false');
  }

  function closeSimDrawer() {
    appState.openDrawer = null;
    simBackdrop.classList.remove('is-open');
    simBackdrop.setAttribute('aria-hidden', 'true');
    simDrawer.classList.remove('is-open');
    simDrawer.setAttribute('aria-hidden', 'true');
  }

  document.querySelectorAll('[data-open-panel]').forEach((btn) => {
    btn.addEventListener('click', () => openSimDrawer(btn.dataset.openPanel));
  });
  simClose.addEventListener('click', closeSimDrawer);
  simDone.addEventListener('click', closeSimDrawer);
  simBackdrop.addEventListener('click', closeSimDrawer);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && appState.openDrawer) closeSimDrawer();
  });

  /* =========================================================================
     MAIN 60FPS ANIMATION LOOP & STORY CHOREOGRAPHY
     ========================================================================= */
  let lastTs = performance.now();

  // Seed initial labels immediately
  cards[0].particle.setLabel('6.4kW', { gold: false, burst: false });
  cards[1].particle.setLabel('1.8MW', { gold: false, burst: false });
  cards[2].particle.setLabel('18%', { gold: false, burst: false });

  function updateStory(dt) {
    // Advance staggered stipple reveal clock
    appState.revealClock += dt;
    appState.reveal.solar = clamp(appState.revealClock / 1.15, 0, 1);
    appState.reveal.wind = clamp((appState.revealClock - 0.42) / 1.15, 0, 1);
    appState.reveal.depot = clamp((appState.revealClock - 0.85) / 1.15, 0, 1);

    // Night charge progression when in manual Night mode too
    if (!appState.autoStory) {
      if (appState.dn > 0.72 && appState.nightChargeRamp < 1) {
        appState.nightChargeRamp = clamp(appState.nightChargeRamp + dt * 0.22, 0, 1);
      }
      return;
    }

    // 21-second full choreographed Inspora narrative loop
    const CYCLE = 21.0;
    const prev = appState.storyTime;
    appState.storyTime = (appState.storyTime + dt) % CYCLE;
    const t = appState.storyTime;

    if (t < prev) {
      appState.manualDepotOverride = null;
      appState.truckSlide = -245;
      appState.truckTargetSlide = 0;
      appState.nightChargeRamp = 0;
      setTimeOfDay(false);
    }

    // 0.0 - 8.5s: Bright daytime (truck pulls into bay during intro, 6.4kW / 1.8MW / 18%)
    if (t < 8.5) {
      if (appState.targetDn > 0.5) setTimeOfDay(false);
      appState.truckTargetSlide = 0;
    }
    // 8.5 - 16.5s: Sunset -> Dark Night surge (0.0kW / 8.2MW gold / 46% -> 100% gold)
    else if (t < 16.5) {
      if (appState.targetDn < 0.5) setTimeOfDay(true);
      if (t >= 11.4) {
        appState.nightChargeRamp = clamp((t - 11.4) / 2.4, 0, 1);
      } else {
        appState.nightChargeRamp = 0.1;
      }
    }
    // 16.5 - 21.0s: Morning returns! White 100% as truck unplugs & drives smoothly out of depot!
    else {
      if (appState.targetDn > 0.5) {
        appState.targetDn = 0;
        applyThemeDom(false);
        cards[0].particle.gust(0.95, 2.2);
        cards[1].particle.gust(1.2, 3.0);
        cards[2].particle.gust(0.9, 2.0);
      }
      if (t > 17.1) {
        appState.truckTargetSlide = 300;
      }
    }
  }

  function frame(now) {
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;
    const time = now / 1000;

    updateStory(dt);

    // Smooth lighting blend (Day <-> Night)
    const dnSpeed = 1.65;
    if (appState.dn < appState.targetDn) {
      appState.dn = Math.min(appState.targetDn, appState.dn + dt * dnSpeed);
    } else if (appState.dn > appState.targetDn) {
      appState.dn = Math.max(appState.targetDn, appState.dn - dt * dnSpeed);
    }
    const dn = appState.dn;

    // Spin wind turbines (gentle by day, energetic after dark!)
    const dayRpm = (appState.windSpeedDay / 5.5) * 0.92;
    const nightRpm = (appState.windSpeedNight / 12.2) * 2.35;
    const spinSpeed = lerp(dayRpm, nightRpm, smoothstep(0.25, 0.85, dn));
    appState.rotorAngleA += dt * spinSpeed;
    appState.rotorAngleB += dt * spinSpeed * 0.86;

    // Smoothly drive blue semi-truck along depot road
    if (appState.reveal.depot > 0.35) {
      const diff = appState.truckTargetSlide - appState.truckSlide;
      const driveRate = appState.truckTargetSlide > 50 ? 2.4 : 3.2;
      appState.truckSlide += diff * Math.min(1, dt * driveRate);
    }

    // Update live particle typography labels
    const isNight = dn > 0.5;
    const solarLabel = `${computeSolarKw().toFixed(1)}kW`;
    const windLabel = `${computeWindMw().toFixed(1)}MW`;
    const depotLabel = `${computeDepotPct()}%`;

    cards[0].particle.setLabel(solarLabel, { gold: false, burst: true });
    cards[1].particle.setLabel(windLabel, { gold: isNight, burst: true });
    cards[2].particle.setLabel(depotLabel, { gold: isNight, burst: true });

    const cardBgHex = lerpColor('#FFFFFF', '#141A2E', dn);
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      const ctx = c.ctx;
      const rev = appState.reveal[c.key];

      c.pointer.energy += ((c.pointer.active ? 1 : 0) - c.pointer.energy) * Math.min(1, dt * 6);

      // Update particle physics
      const particleReveal = smoothstep(0.45, 0.95, rev);
      const windSwirl = c.key === 'wind' ? smoothstep(0.45, 0.95, dn) : 0;
      c.particle.update(dt, time, c.pointer, { reveal: particleReveal, windSwirl });

      // Clear & scale to Retina logical coordinates
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = cardBgHex;
      ctx.fillRect(0, 0, W, H);

      // 1. Pre-baked painterly meadow/wheat/road terrain (smooth crossfade Day <-> Night)
      if (dn < 0.995) {
        ctx.globalAlpha = 1;
        ctx.drawImage(c.dayTex, 0, 0, W, H);
      }
      if (dn > 0.005) {
        ctx.globalAlpha = smoothstep(0.08, 0.96, dn);
        ctx.drawImage(c.nightTex, 0, 0, W, H);
        ctx.globalAlpha = 1;
      }

      // Brief warm golden-rose sunset atmospheric glaze right around dn ~ 0.42 (matches f_09!)
      const sunsetGlaze = Math.exp(-Math.pow((dn - 0.42) / 0.22, 2));
      if (sunsetGlaze > 0.02) {
        ctx.fillStyle = `rgba(246, 152, 108, ${sunsetGlaze * 0.16})`;
        ctx.fillRect(0, 0, W, H);
      }

      // 2. Isometric structures & animations
      const structReveal = smoothstep(0.18, 0.85, rev);
      if (c.key === 'solar') {
        drawSolarHouseScene(ctx, {
          dn,
          time,
          revealScale: structReveal,
          panelCount: appState.solarPanels,
          hoverEnergy: c.pointer.energy,
        });
      } else if (c.key === 'wind') {
        drawWindTurbineScene(ctx, {
          dn,
          time,
          revealScale: structReveal,
          rotorAngleA: appState.rotorAngleA,
          rotorAngleB: appState.rotorAngleB,
        });
      } else {
        drawEvDepotScene(ctx, {
          dn,
          time,
          revealScale: structReveal,
          truckSlide: appState.truckSlide,
        });
      }

      // 3. Flocking leaf/petal particle metrics & energy streams
      c.particle.draw(ctx, particleReveal, dn);

      // 4. Diagonal organic stipple reveal wipe during intro/replay
      if (rev < 0.995) {
        applyDiagonalStippleMask(ctx, rev, cardBgHex, c.key, c.stamps);
      }

      ctx.restore();
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
