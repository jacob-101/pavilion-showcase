import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { prefersReducedMotion } from './shared';

export interface Airliner3DProps {
  className?: string;
  /** Whether the screen is actively visible and animating */
  active?: boolean;
  /** Drag progress 0..1 from the slide-to-start control */
  progress?: number;
  /** True once the user completes takeoff or skips */
  takeoff?: boolean;
  /** Normalized cursor target (-1..1, -1..1) relative to the phone screen */
  lookTarget?: { x: number; y: number };
}

/* ---------------------------------------------------------------------------
   Fuselage math shared between mesh loft and cockpit glazing so glass sits
   100% flush with zero z-fighting or misalignment.
--------------------------------------------------------------------------- */
const FUSE_X_MIN = -3.28;
const FUSE_X_MAX = 3.42;
const FUSE_RZ = 0.355;
const FUSE_RY = 0.382;

function fuselageCrossSection(x: number): { ry: number; rz: number; yCenter: number } {
  let rScale = 1;
  let yCenter = 0;
  let ovalBias = 1;

  if (x > 1.82) {
    const t = (x - 1.82) / (FUSE_X_MAX - 1.82);
    rScale = Math.pow(Math.max(0, 1 - Math.pow(t, 1.85)), 0.55);
    yCenter = -0.062 * Math.pow(t, 1.42);
    if (t > 0.22 && t < 0.72) {
      ovalBias = 1 + Math.sin(((t - 0.22) / 0.5) * Math.PI) * 0.045;
    }
  } else if (x < -1.18) {
    const t = (-1.18 - x) / (-1.18 - FUSE_X_MIN);
    rScale = Math.max(0.03, Math.pow(1 - Math.pow(t, 1.46), 0.78));
    yCenter = 0.14 * Math.pow(t, 1.35);
  }

  return { rz: FUSE_RZ * rScale, ry: FUSE_RY * rScale * ovalBias, yCenter };
}

function fuselagePoint(x: number, theta: number, offset = 0): [number, number, number] {
  const { ry, rz, yCenter } = fuselageCrossSection(x);
  return [x, yCenter + Math.cos(theta) * (ry + offset), Math.sin(theta) * (rz + offset)];
}

/* ---------------------------------------------------------------------------
   High-res fuselage PBR CanvasTexture (calibrated albedo so 3D form, belly
   shadow, and warm sunset bounce light NEVER blow out to flat white)
--------------------------------------------------------------------------- */
function createFuselageTextures(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const W = 2048;
  const H = 1024;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = W;
  rCanvas.height = H;
  const rctx = rCanvas.getContext('2d')!;

  // Base roughness: satin clearcoated aircraft paint (~0.30)
  rctx.fillStyle = 'rgb(78,78,78)';
  rctx.fillRect(0, 0, W, H);

  // V mapping: 0/1 = top (+Y), 0.25 = starboard (+Z), 0.5 = belly (-Y), 0.75 = port (-Z)
  // Disciplined luminance gives genuine 3D cylindrical form + warm golden bounce
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0.0, '#efece8');
  bg.addColorStop(0.16, '#e7e2dc');
  bg.addColorStop(0.28, '#dad3ca');
  bg.addColorStop(0.41, '#bfb3a6');
  bg.addColorStop(0.5, '#a7988a');
  bg.addColorStop(0.59, '#bfb3a6');
  bg.addColorStop(0.72, '#dad3ca');
  bg.addColorStop(0.84, '#e7e2dc');
  bg.addColorStop(1.0, '#efece8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle metallic lower-belly tint band
  const bellyBand = ctx.createLinearGradient(0, H * 0.36, 0, H * 0.64);
  bellyBand.addColorStop(0, 'rgba(130, 112, 96, 0)');
  bellyBand.addColorStop(0.5, 'rgba(116, 98, 82, 0.16)');
  bellyBand.addColorStop(1, 'rgba(130, 112, 96, 0)');
  ctx.fillStyle = bellyBand;
  ctx.fillRect(0, H * 0.36, W, H * 0.28);

  // Barrel section panel seams
  ctx.strokeStyle = 'rgba(92, 82, 74, 0.2)';
  ctx.lineWidth = 1.8;
  for (const u of [0.16, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.84, 0.905]) {
    ctx.beginPath();
    ctx.moveTo(u * W, 0);
    ctx.lineTo(u * W, H);
    ctx.stroke();
  }

  // Faint longitudinal fuselage lap seams
  ctx.strokeStyle = 'rgba(96, 86, 76, 0.13)';
  ctx.lineWidth = 1.4;
  for (const v of [0.145, 0.315, 0.685, 0.855]) {
    ctx.beginPath();
    ctx.moveTo(W * 0.13, v * H);
    ctx.lineTo(W * 0.88, v * H);
    ctx.stroke();
  }

  // Passenger windows + cabin doors on both flanks
  const sides = [0.228, 0.772];
  const drawWindow = (cx: number, cy: number) => {
    const rw = 6.2;
    const rh = 13.0;
    // Recessed aluminum bezel
    ctx.fillStyle = 'rgba(120, 112, 105, 0.62)';
    ctx.beginPath();
    ctx.roundRect(cx - rw - 1.4, cy - rh - 1.4, (rw + 1.4) * 2, (rh + 1.4) * 2, rw + 1.4);
    ctx.fill();

    // Deep tinted glass
    const wg = ctx.createLinearGradient(0, cy - rh, 0, cy + rh);
    wg.addColorStop(0, '#2d3540');
    wg.addColorStop(0.35, '#171b21');
    wg.addColorStop(1, '#26211e');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.roundRect(cx - rw, cy - rh, rw * 2, rh * 2, rw);
    ctx.fill();

    // Crisp sunset reflection sliver
    ctx.fillStyle = 'rgba(255, 224, 184, 0.34)';
    ctx.beginPath();
    ctx.roundRect(cx - rw + 1.6, cy - rh + 2.2, rw * 1.15, rh * 0.5, 2.5);
    ctx.fill();

    rctx.fillStyle = 'rgb(18,18,18)';
    rctx.beginPath();
    rctx.roundRect(cx - rw, cy - rh, rw * 2, rh * 2, rw);
    rctx.fill();
  };

  const doorUs = [0.262, 0.435, 0.625, 0.798];
  const winRanges: Array<[number, number, number]> = [
    [0.292, 0.408, 19.6],
    [0.464, 0.6, 19.6],
    [0.654, 0.77, 19.6],
    [0.824, 0.864, 19.6],
  ];

  for (const sv of sides) {
    const cy = sv * H;
    for (const du of doorUs) {
      const dx = du * W;
      ctx.strokeStyle = 'rgba(78, 72, 66, 0.48)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(dx - 17, cy - 28, 34, 66, 6);
      ctx.stroke();
      ctx.fillStyle = '#1c2128';
      ctx.beginPath();
      ctx.roundRect(dx - 4.8, cy - 12, 9.6, 16, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(78, 72, 66, 0.45)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(dx + 8, cy + 9);
      ctx.lineTo(dx + 12.5, cy + 9);
      ctx.stroke();
    }
    for (const [u0, u1, stepPx] of winRanges) {
      for (let x = u0 * W; x <= u1 * W; x += stepPx) {
        drawWindow(x, cy);
      }
    }
  }

  // Painted flush cockpit glazing (guaranteed crisp on both sides & curved nose!)
  // u = 0.885..0.935 corresponds to x = 2.65..2.98
  const drawCockpitPane = (u0: number, v0: number, u1: number, v1: number, u2: number, v2: number, u3: number, v3: number) => {
    ctx.beginPath();
    ctx.moveTo(u0 * W, v0 * H);
    ctx.lineTo(u1 * W, v1 * H);
    ctx.lineTo(u2 * W, v2 * H);
    ctx.lineTo(u3 * W, v3 * H);
    ctx.closePath();
    const cg = ctx.createLinearGradient(u0 * W, 0, u2 * W, 0);
    cg.addColorStop(0, '#182029');
    cg.addColorStop(0.55, '#0e1218');
    cg.addColorStop(1, '#202832');
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.strokeStyle = '#d4cec6';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Glossy reflection on windshield
    rctx.beginPath();
    rctx.moveTo(u0 * W, v0 * H);
    rctx.lineTo(u1 * W, v1 * H);
    rctx.lineTo(u2 * W, v2 * H);
    rctx.lineTo(u3 * W, v3 * H);
    rctx.closePath();
    rctx.fillStyle = 'rgb(12,12,12)';
    rctx.fill();
  };

  // Starboard windshield (sleeker wider Boeing 787 wrap-around panes)
  drawCockpitPane(0.928, 0.012, 0.921, 0.098, 0.888, 0.106, 0.892, 0.016);
  drawCockpitPane(0.919, 0.106, 0.905, 0.172, 0.876, 0.166, 0.886, 0.114);
  drawCockpitPane(0.902, 0.18, 0.89, 0.22, 0.868, 0.208, 0.875, 0.174);

  // Port windshield (mirrored around v = 1.0)
  drawCockpitPane(0.928, 0.988, 0.921, 0.902, 0.888, 0.894, 0.892, 0.984);
  drawCockpitPane(0.919, 0.894, 0.905, 0.828, 0.876, 0.834, 0.886, 0.886);
  drawCockpitPane(0.902, 0.82, 0.89, 0.78, 0.868, 0.792, 0.875, 0.826);

  // Metallic APU tail-cone heat shield
  const tailGrad = ctx.createLinearGradient(0, 0, W * 0.045, 0);
  tailGrad.addColorStop(0, '#4f4640');
  tailGrad.addColorStop(0.5, '#9d948b');
  tailGrad.addColorStop(1, 'rgba(200,192,184,0)');
  ctx.fillStyle = tailGrad;
  ctx.fillRect(0, 0, W * 0.045, H);

  // Subtle nose radome seam
  ctx.strokeStyle = 'rgba(85, 78, 72, 0.34)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(W * 0.946, 0);
  ctx.lineTo(W * 0.946, H);
  ctx.stroke();

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = 4;

  return { map, roughnessMap };
}

/* ---------------------------------------------------------------------------
   Subtle wing & tail fin textures (control surface seams + trailing shading)
--------------------------------------------------------------------------- */
function createWingTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ebe7e2');
  g.addColorStop(0.45, '#d5cec6');
  g.addColorStop(0.75, '#e2dcd5');
  g.addColorStop(1, '#edeae6');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Composite rib & panel seams
  ctx.strokeStyle = 'rgba(92, 84, 76, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 8; i++) {
    const x = (i / 8) * W;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  // Flap / slat / aileron hinge lines
  ctx.strokeStyle = 'rgba(84, 76, 68, 0.34)';
  ctx.lineWidth = 2.6;
  for (const v of [0.16, 0.72, 0.86]) {
    ctx.beginPath();
    ctx.moveTo(0, v * H);
    ctx.lineTo(W, v * H);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createTailFinTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#d8d2ca');
  g.addColorStop(0.32, '#e8e4de');
  g.addColorStop(0.75, '#ede9e4');
  g.addColorStop(1, '#d8d2ca');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Crisp rudder hinge line near trailing edge
  ctx.strokeStyle = 'rgba(80, 72, 65, 0.36)';
  ctx.lineWidth = 3;
  for (const v of [0.14, 0.86]) {
    ctx.beginPath();
    ctx.moveTo(0, v * H);
    ctx.lineTo(W, v * H);
    ctx.stroke();
  }

  // Subtle horizontal spar lines
  ctx.strokeStyle = 'rgba(95, 86, 78, 0.16)';
  ctx.lineWidth = 2;
  for (const u of [0.25, 0.5, 0.75]) {
    ctx.beginPath();
    ctx.moveTo(u * W, 0);
    ctx.lineTo(u * W, H);
    ctx.stroke();
  }

  // Subtle brushed aluminum leading edge band (v ≈ 0.5)
  const le = ctx.createLinearGradient(0, H * 0.44, 0, H * 0.56);
  le.addColorStop(0, 'rgba(180,175,168,0)');
  le.addColorStop(0.5, 'rgba(225,220,214,0.85)');
  le.addColorStop(1, 'rgba(180,175,168,0)');
  ctx.fillStyle = le;
  ctx.fillRect(0, H * 0.44, W, H * 0.12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ---------------------------------------------------------------------------
   Geometry builders
--------------------------------------------------------------------------- */
function buildFuselageGeometry(): THREE.BufferGeometry {
  const nLen = 84;
  const nRad = 56;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= nLen; i++) {
    const u = i / nLen;
    const x = FUSE_X_MIN + u * (FUSE_X_MAX - FUSE_X_MIN);
    for (let j = 0; j <= nRad; j++) {
      const v = j / nRad;
      const theta = v * Math.PI * 2;
      const [px, py, pz] = fuselagePoint(x, theta, 0);
      positions.push(px, py, pz);
      uvs.push(u, v);
    }
  }

  const stride = nRad + 1;
  for (let i = 0; i < nLen; i++) {
    for (let j = 0; j < nRad; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function sampleAirfoil(count: number, camber: number): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let k = 0; k <= count; k++) {
    const ang = (k / count) * Math.PI * 2;
    const u = 0.5 * (1 + Math.cos(ang)); // 1 (TE) -> 0 (LE) -> 1 (TE)
    const isUpper = Math.sin(ang) >= 0;
    const yt =
      5 *
      (0.2969 * Math.sqrt(Math.max(0, u)) -
        0.126 * u -
        0.3516 * u * u +
        0.2843 * u * u * u -
        0.1036 * u * u * u * u);
    const yc = camber * Math.sin(Math.PI * u);
    const y = isUpper ? yc + yt : yc - yt * 0.72;
    pts.push([u, y]);
  }
  return pts;
}

interface AirfoilStation {
  le: [number, number, number];
  chord: number;
  thickness: number;
  cant?: number;
  twist?: number;
}

function buildLoftedSurface(
  stations: AirfoilStation[],
  mode: 'starboard' | 'port' | 'vertical',
  camber = 0.035,
): THREE.BufferGeometry {
  const nProf = 36;
  const prof = sampleAirfoil(nProf, camber);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < stations.length; i++) {
    const st = stations[i];
    const [lx, ly, lz] = st.le;
    const cant = st.cant ?? 0;
    const twist = st.twist ?? 0;
    const cosC = Math.cos(cant);
    const sinC = Math.sin(cant);
    const cosT = Math.cos(twist);
    const sinT = Math.sin(twist);

    for (let j = 0; j <= nProf; j++) {
      const [uChord, yNorm] = prof[j];
      const cLocal = uChord * st.chord;
      const tLocal = yNorm * st.thickness;
      const cx = cLocal * cosT - tLocal * sinT;
      const ty = cLocal * sinT + tLocal * cosT;

      if (mode === 'vertical') {
        positions.push(lx - cx, ly, lz + ty);
      } else {
        const dir = mode === 'starboard' ? 1 : -1;
        positions.push(lx - cx, ly + ty * cosC, lz + ty * sinC * -dir);
      }
      uvs.push(i / (stations.length - 1), j / nProf);
    }
  }

  const stride = nProf + 1;
  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < nProf; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      if (mode === 'port' || mode === 'vertical') {
        indices.push(a, d, b, b, d, c);
      } else {
        indices.push(a, b, d, b, c, d);
      }
    }
  }

  const tipStart = (stations.length - 1) * stride;
  const tipCenterIdx = positions.length / 3;
  const last = stations[stations.length - 1];
  positions.push(last.le[0] - last.chord * 0.5, last.le[1], last.le[2]);
  uvs.push(1, 0.5);
  for (let j = 0; j < nProf; j++) {
    if (mode === 'port' || mode === 'vertical') {
      indices.push(tipCenterIdx, tipStart + j, tipStart + j + 1);
    } else {
      indices.push(tipCenterIdx, tipStart + j + 1, tipStart + j);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Graceful widebody swept wing with dihedral and smooth upturned winglet */
function buildWingStations(side: 1 | -1): AirfoilStation[] {
  const s = side;
  return [
    { le: [0.84, -0.185, s * 0.18], chord: 1.54, thickness: 0.21, twist: 0.04, cant: 0.08 },
    { le: [0.7, -0.17, s * 0.42], chord: 1.44, thickness: 0.182, twist: 0.036, cant: 0.09 },
    { le: [0.22, -0.105, s * 1.18], chord: 0.94, thickness: 0.122, twist: 0.018, cant: 0.105 },
    { le: [-0.42, -0.005, s * 2.15], chord: 0.6, thickness: 0.08, twist: 0.005, cant: 0.115 },
    { le: [-0.98, 0.085, s * 2.98], chord: 0.34, thickness: 0.044, twist: -0.015, cant: 0.14 },
    { le: [-1.14, 0.14, s * 3.22], chord: 0.26, thickness: 0.034, twist: -0.02, cant: 0.4 },
    { le: [-1.25, 0.235, s * 3.36], chord: 0.2, thickness: 0.026, twist: -0.015, cant: 0.8 },
    { le: [-1.32, 0.385, s * 3.43], chord: 0.14, thickness: 0.019, twist: -0.01, cant: 1.2 },
    { le: [-1.38, 0.56, s * 3.46], chord: 0.09, thickness: 0.013, twist: 0, cant: 1.44 },
  ];
}

function buildTurbofan(
  nacelleMat: THREE.Material,
  chromeMat: THREE.Material,
  darkMat: THREE.Material,
  titaniumMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.18, 0.22),
    new THREE.Vector2(0.18, -0.12),
    new THREE.Vector2(0.17, -0.46),
    new THREE.Vector2(0.19, -0.48),
    new THREE.Vector2(0.226, -0.4),
    new THREE.Vector2(0.262, -0.16),
    new THREE.Vector2(0.278, 0.08),
    new THREE.Vector2(0.272, 0.27),
    new THREE.Vector2(0.252, 0.4),
    new THREE.Vector2(0.226, 0.435),
    new THREE.Vector2(0.2, 0.4),
    new THREE.Vector2(0.18, 0.22),
  ];
  const cowlGeo = new THREE.LatheGeometry(pts, 48);
  cowlGeo.rotateZ(-Math.PI / 2);
  g.add(new THREE.Mesh(cowlGeo, nacelleMat));

  const lipPts: THREE.Vector2[] = [
    new THREE.Vector2(0.26, 0.365),
    new THREE.Vector2(0.254, 0.405),
    new THREE.Vector2(0.234, 0.44),
    new THREE.Vector2(0.212, 0.43),
    new THREE.Vector2(0.196, 0.375),
  ];
  const lipGeo = new THREE.LatheGeometry(lipPts, 48);
  lipGeo.rotateZ(-Math.PI / 2);
  g.add(new THREE.Mesh(lipGeo, chromeMat));

  const backDisk = new THREE.Mesh(new THREE.CircleGeometry(0.185, 32), darkMat);
  backDisk.rotation.y = Math.PI / 2;
  backDisk.position.x = 0.23;
  g.add(backDisk);

  // Shorter, refined satin-titanium exhaust nozzle plug
  const corePts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.68),
    new THREE.Vector2(0.015, -0.68),
    new THREE.Vector2(0.075, -0.59),
    new THREE.Vector2(0.125, -0.5),
    new THREE.Vector2(0.142, -0.42),
  ];
  const coreGeo = new THREE.LatheGeometry(corePts, 36);
  coreGeo.rotateZ(-Math.PI / 2);
  g.add(new THREE.Mesh(coreGeo, titaniumMat));

  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.16, 24), darkMat);
  spinner.rotation.z = -Math.PI / 2;
  spinner.position.x = 0.3;
  g.add(spinner);

  const bladeGeo = new THREE.BoxGeometry(0.014, 0.13, 0.034);
  const fanGroup = new THREE.Group();
  fanGroup.name = 'fanBlades';
  fanGroup.position.x = 0.26;
  for (let i = 0; i < 20; i++) {
    const holder = new THREE.Group();
    holder.rotation.x = (i / 20) * Math.PI * 2;
    const blade = new THREE.Mesh(bladeGeo, titaniumMat);
    blade.position.y = 0.11;
    blade.rotation.y = 0.54;
    holder.add(blade);
    fanGroup.add(holder);
  }
  g.add(fanGroup);

  return g;
}

function buildAirliner(): { group: THREE.Group; disposables: Array<{ dispose: () => void }>; fans: THREE.Object3D[] } {
  const disposables: Array<{ dispose: () => void }> = [];
  const root = new THREE.Group();
  const fans: THREE.Object3D[] = [];

  const { map: fuseMap, roughnessMap: fuseRough } = createFuselageTextures();
  const wingMap = createWingTexture();
  const finMap = createTailFinTexture();
  disposables.push(fuseMap, fuseRough, wingMap, finMap);

  const fuselageMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: fuseMap,
    roughnessMap: fuseRough,
    roughness: 1.0,
    metalness: 0.08,
    clearcoat: 0.62,
    clearcoatRoughness: 0.22,
    envMapIntensity: 0.26,
  });

  const wingMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: wingMap,
    roughness: 0.36,
    metalness: 0.1,
    clearcoat: 0.38,
    clearcoatRoughness: 0.28,
    envMapIntensity: 0.24,
  });

  const finMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: finMap,
    roughness: 0.34,
    metalness: 0.08,
    clearcoat: 0.44,
    clearcoatRoughness: 0.26,
    envMapIntensity: 0.25,
  });

  const nacelleMat = new THREE.MeshPhysicalMaterial({
    color: 0xe3ddd6,
    roughness: 0.28,
    metalness: 0.1,
    clearcoat: 0.62,
    clearcoatRoughness: 0.22,
    envMapIntensity: 0.3,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd9d4ce,
    metalness: 0.92,
    roughness: 0.22,
    envMapIntensity: 0.85,
  });

  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x7a7169,
    metalness: 0.78,
    roughness: 0.38,
    envMapIntensity: 0.55,
  });

  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e1a18,
    roughness: 0.6,
    metalness: 0.2,
  });

  const fairingMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9d2c9,
    roughness: 0.36,
    metalness: 0.06,
    clearcoat: 0.35,
    clearcoatRoughness: 0.32,
    envMapIntensity: 0.32,
  });

  const apuMat = new THREE.MeshStandardMaterial({
    color: 0x6f665f,
    roughness: 0.5,
    metalness: 0.65,
  });

  disposables.push(fuselageMat, wingMat, finMat, nacelleMat, chromeMat, titaniumMat, darkMat, fairingMat, apuMat);

  // 1. Fuselage
  const fuseGeo = buildFuselageGeometry();
  disposables.push(fuseGeo);
  root.add(new THREE.Mesh(fuseGeo, fuselageMat));

  // Flush recessed APU exhaust collar
  const apuGeo = new THREE.CylinderGeometry(0.024, 0.036, 0.055, 18);
  apuGeo.rotateZ(-Math.PI / 2);
  const apu = new THREE.Mesh(apuGeo, apuMat);
  apu.position.set(-3.24, 0.14, 0);
  root.add(apu);
  disposables.push(apuGeo);

  // Wing-body belly fairing canoe
  const bellyGeo = new THREE.SphereGeometry(1, 32, 22);
  bellyGeo.scale(1.04, 0.21, 0.42);
  const belly = new THREE.Mesh(bellyGeo, fairingMat);
  belly.position.set(0.06, -0.27, 0);
  root.add(belly);
  disposables.push(bellyGeo);

  // 2. Main swept wings
  const wingRGeo = buildLoftedSurface(buildWingStations(1), 'starboard', 0.035);
  const wingLGeo = buildLoftedSurface(buildWingStations(-1), 'port', 0.035);
  disposables.push(wingRGeo, wingLGeo);
  root.add(new THREE.Mesh(wingRGeo, wingMat));
  root.add(new THREE.Mesh(wingLGeo, wingMat));

  // Flap track fairings tucked sleekly beneath the wing trailing edge
  const canoeGeo = new THREE.CapsuleGeometry(0.019, 0.17, 6, 12);
  canoeGeo.rotateZ(Math.PI / 2);
  disposables.push(canoeGeo);
  const canoeSpecs: Array<[number, number, number, number]> = [
    [-0.44, -0.155, 0.94, 0.96],
    [-0.68, -0.105, 1.5, 0.82],
    [-0.9, -0.048, 2.08, 0.68],
    [-1.12, 0.008, 2.58, 0.52],
  ];
  for (const side of [1, -1]) {
    for (const [cx, cy, cz, sc] of canoeSpecs) {
      const m = new THREE.Mesh(canoeGeo, fairingMat);
      m.position.set(cx, cy, side * cz);
      m.scale.set(sc, sc * 0.85, sc * 0.85);
      root.add(m);
    }
  }

  // 3. Sleeker swept vertical tail fin
  const finStations: AirfoilStation[] = [
    { le: [-1.42, 0.22, 0], chord: 1.48, thickness: 0.092 },
    { le: [-1.8, 0.44, 0], chord: 1.12, thickness: 0.078 },
    { le: [-2.28, 0.92, 0], chord: 0.78, thickness: 0.056 },
    { le: [-2.72, 1.38, 0], chord: 0.5, thickness: 0.036 },
    { le: [-2.98, 1.62, 0], chord: 0.34, thickness: 0.025 },
  ];
  const finGeo = buildLoftedSurface(finStations, 'vertical', 0.0);
  disposables.push(finGeo);
  root.add(new THREE.Mesh(finGeo, finMat));

  // 4. Sleek swept horizontal stabilizers
  const buildHStab = (s: 1 | -1): AirfoilStation[] => [
    { le: [-2.3, 0.13, s * 0.06], chord: 0.76, thickness: 0.044, cant: 0.12 },
    { le: [-2.68, 0.195, s * 0.56], chord: 0.46, thickness: 0.028, cant: 0.12 },
    { le: [-3.02, 0.26, s * 1.06], chord: 0.2, thickness: 0.015, cant: 0.12 },
  ];
  const hsRGeo = buildLoftedSurface(buildHStab(1), 'starboard', 0.0);
  const hsLGeo = buildLoftedSurface(buildHStab(-1), 'port', 0.0);
  disposables.push(hsRGeo, hsLGeo);
  root.add(new THREE.Mesh(hsRGeo, wingMat));
  root.add(new THREE.Mesh(hsLGeo, wingMat));

  // 5. Twin underwing turbofans + swept pylons
  const pylonShape = new THREE.Shape();
  pylonShape.moveTo(0.42, -0.02);
  pylonShape.lineTo(-0.5, 0.06);
  pylonShape.lineTo(-0.42, 0.26);
  pylonShape.lineTo(0.16, 0.2);
  pylonShape.closePath();
  const pylonGeo = new THREE.ExtrudeGeometry(pylonShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelSize: 0.01,
    bevelThickness: 0.01,
    bevelSegments: 2,
  });
  pylonGeo.translate(0, 0, -0.034);
  disposables.push(pylonGeo);

  for (const side of [1, -1]) {
    const eng = buildTurbofan(nacelleMat, chromeMat, darkMat, titaniumMat);
    eng.position.set(0.5, -0.34, side * 1.14);
    root.add(eng);
    const fan = eng.getObjectByName('fanBlades');
    if (fan) fans.push(fan);

    const pylon = new THREE.Mesh(pylonGeo, fairingMat);
    pylon.position.set(0.4, -0.26, side * 1.14);
    root.add(pylon);
  }

  // 6. Delicate sunlit vapor contrails behind engines & wingtips
  const createTrail = (zPos: number, yPos: number, xStart: number, length: number, opacity: number, width: number) => {
    const geo = new THREE.PlaneGeometry(length, width, 16, 1);
    geo.translate(-length / 2, 0, 0);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uOpacity: { value: opacity } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float fadeX = smoothstep(0.0, 0.72, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));
          float spreadY = abs(vUv.y - 0.5) * 2.0;
          float softY = exp(-spreadY * spreadY * 4.5);
          vec3 col = mix(vec3(1.0, 0.9, 0.76), vec3(1.0, 0.97, 0.92), vUv.x);
          gl_FragColor = vec4(col, fadeX * softY * uOpacity);
        }
      `,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(xStart, yPos, zPos);
    m.rotation.x = Math.PI * 0.14;
    disposables.push(geo, mat);
    return { mesh: m, mat };
  };

  const trails = [
    createTrail(1.14, -0.34, -0.45, 3.8, 0.13, 0.28),
    createTrail(-1.14, -0.34, -0.45, 3.4, 0.1, 0.25),
    createTrail(3.46, 0.56, -1.42, 2.2, 0.08, 0.1),
    createTrail(-3.46, 0.56, -1.42, 2.0, 0.06, 0.09),
  ];
  for (const tr of trails) root.add(tr.mesh);
  root.userData.trails = trails;

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry && !disposables.includes(obj.geometry)) {
      disposables.push(obj.geometry);
    }
  });

  return { group: root, disposables, fans };
}

/* ---------------------------------------------------------------------------
   React component
--------------------------------------------------------------------------- */
export const Airliner3D: React.FC<Airliner3DProps> = ({
  className,
  active = true,
  progress = 0,
  takeoff = false,
  lookTarget,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({
    active,
    progress,
    takeoff,
    lookX: 0,
    lookY: 0,
  });

  stateRef.current.active = active;
  stateRef.current.progress = progress;
  stateRef.current.takeoff = takeoff;
  stateRef.current.lookX = lookTarget?.x ?? 0;
  stateRef.current.lookY = lookTarget?.y ?? 0;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const width = host.clientWidth || 418;
    const height = host.clientHeight || 344;

    const scene = new THREE.Scene();

    // Telephoto 26-deg FOV framing the entire widebody airliner comfortably with breathing room
    const camera = new THREE.PerspectiveCamera(26, width / height, 0.1, 100);
    camera.position.set(-0.2, 0.25, 16.8);
    camera.lookAt(0.05, 0.12, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.05);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Sculpted, high-contrast golden-hour lighting (matches right sunset horizon in sky-clouds.jpg)
    const hemi = new THREE.HemisphereLight(0xe6ecf4, 0x99653c, 0.62);
    scene.add(hemi);

    // Warm apricot sunset key light raking low from right horizon across nose, engine & belly
    const sunKey = new THREE.DirectionalLight(0xffb468, 1.95);
    sunKey.position.set(11, -3.0, 5.2);
    scene.add(sunKey);

    // Soft cool alabaster sky fill from upper-left to separate tail fin & spine
    const skyFill = new THREE.DirectionalLight(0xd8e2f0, 0.58);
    skyFill.position.set(-7, 9, 4.5);
    scene.add(skyFill);

    // Crisp sunset horizon rim from rear-right
    const rimBack = new THREE.DirectionalLight(0xff9e4e, 1.25);
    rimBack.position.set(4, 1.0, -8);
    scene.add(rimBack);

    const rig = new THREE.Group();
    const pivot = new THREE.Group();
    pivot.rotation.order = 'YXZ';

    // Heroic rear three-quarter climbing departure shot:
    const BASE_YAW = 0.62;
    const BASE_PITCH = 0.165;
    const BASE_ROLL = 0.16;
    pivot.rotation.set(BASE_ROLL, BASE_YAW, BASE_PITCH);
    rig.add(pivot);
    scene.add(rig);

    const { group: plane, disposables, fans } = buildAirliner();
    pivot.add(plane);

    const trails = (plane.userData.trails as Array<{ mesh: THREE.Mesh; mat: THREE.ShaderMaterial }>) ?? [];

    let raf = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let smoothP = 0;
    let smoothLx = 0;
    let smoothLy = 0;
    let takeoffT = 0;
    const reduced = prefersReducedMotion();

    const renderFrame = (dt: number) => {
      const st = stateRef.current;
      elapsed += dt;

      const k = 1 - Math.exp(-dt * 8.5);
      smoothP += (st.progress - smoothP) * k;
      smoothLx += (st.lookX - smoothLx) * k;
      smoothLy += (st.lookY - smoothLy) * k;

      const spinSpeed = st.takeoff ? 18 : 6 + smoothP * 10;
      for (const fan of fans) fan.rotation.x += dt * spinSpeed;

      const introT = reduced ? 1 : Math.min(1, elapsed / 1.35);
      const introEase = 1 - Math.pow(1 - introT, 3);

      if (st.takeoff) takeoffT = Math.min(1, takeoffT + dt * 0.92);
      else takeoffT = 0;
      const goEase = takeoffT * takeoffT * (3 - 2 * takeoffT);
      const goBoost = Math.pow(takeoffT, 2.2);

      const floatY = reduced ? 0 : Math.sin(elapsed * 0.85) * 0.085;
      const floatX = reduced ? 0 : Math.cos(elapsed * 0.62) * 0.04;
      const floatRoll = reduced ? 0 : Math.sin(elapsed * 0.72 + 0.8) * 0.022;
      const floatPitch = reduced ? 0 : Math.sin(elapsed * 0.85 + 0.3) * 0.014;

      const introX = (1 - introEase) * -2.2;
      const introY = (1 - introEase) * -0.8;
      const introZ = (1 - introEase) * 2.0;

      rig.position.set(
        introX + floatX + smoothP * 0.32 + smoothLx * 0.14 + goBoost * 6.5,
        introY + floatY + smoothP * 0.38 - smoothLy * 0.08 + goBoost * 4.1,
        introZ - smoothP * 0.35 - goBoost * 11.0,
      );

      const sc = 0.88 + introEase * 0.1 - goBoost * 0.25;
      rig.scale.setScalar(Math.max(0.2, sc));

      pivot.rotation.y = BASE_YAW - smoothLx * 0.1 - smoothP * 0.06 - goEase * 0.26;
      pivot.rotation.z = BASE_PITCH + floatPitch + smoothP * 0.095 - smoothLy * 0.06 + goEase * 0.22 + (1 - introEase) * -0.05;
      pivot.rotation.x = BASE_ROLL + floatRoll + smoothLx * 0.08 - smoothP * 0.06 - goEase * 0.14;

      for (let i = 0; i < trails.length; i++) {
        const base = i < 2 ? 0.14 - i * 0.03 : 0.08 - (i - 2) * 0.02;
        trails[i].mat.uniforms.uOpacity.value = base * (0.65 + smoothP * 1.4 + goBoost * 2.0);
      }

      renderer.render(scene, camera);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (stateRef.current.active || stateRef.current.takeoff) renderFrame(dt);
      if (!reduced) raf = requestAnimationFrame(tick);
    };

    renderFrame(0.016);
    if (!reduced) raf = requestAnimationFrame(tick);

    const ro = new ResizeObserver(() => {
      const w = host.clientWidth || width;
      const h = host.clientHeight || height;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderFrame(0.001);
    });
    ro.observe(host);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      for (const d of disposables) d.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={hostRef} className={className} aria-hidden="true" />;
};
