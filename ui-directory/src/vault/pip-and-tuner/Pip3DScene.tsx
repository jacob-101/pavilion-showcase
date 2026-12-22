import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface Pip3DSceneProps {
  /** Number of allowed cookies (0 = sleeping, 1 = waking, 2 = happy, 3 = crowned) */
  cookieCount: number;
  /** Incrementing counter whenever a cookie is newly allowed to launch cookie + tongue zap */
  eatTrigger: number;
  /** Normalized cursor target relative to card (-1..1, -1..1) so Pip tracks your cursor */
  lookTarget?: { x: number; y: number };
}

function createFrogSkinTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Rich, warm sculpted clay green gradient with deep chin/underside AO
  const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0, '#7ed644');
  baseGrad.addColorStop(0.36, '#58b12a');
  baseGrad.addColorStop(0.72, '#357c18');
  baseGrad.addColorStop(1, '#1d4c0c');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Authentic organic mottled dark-green frog patches across the face (u ≈ 0.5 faces +Z)
  ctx.fillStyle = 'rgba(34, 96, 16, 0.58)';
  const spots: Array<[number, number, number, number, number]> = [
    [276, 224, 24, 15, -0.22], // right brow blotch
    [232, 212, 11, 22, 0.14],  // left vertical blotch
    [206, 252, 11, 10, 0.1],   // left cheek speckle
    [306, 246, 13, 10, -0.28], // right cheek speckle
    [255, 258, 7, 7, 0],       // tiny nose dot
    [176, 236, 14, 10, 0.22],
    [336, 222, 14, 10, -0.2],
    [130, 200, 20, 14, 0.3],
    [382, 204, 20, 14, -0.24],
  ];
  for (const [x, y, rx, ry, rot] of spots) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBellyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  // Warm creamy belly with natural ambient occlusion under the chin & lower tummy
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#8d9b72');
  grad.addColorStop(0.24, '#e9e4c5');
  grad.addColorStop(0.68, '#ded8b6');
  grad.addColorStop(0.9, '#8b866d');
  grad.addColorStop(1, '#4c4b3b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFrogEyeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Warm porcelain sclera
  ctx.fillStyle = '#f8f4e6';
  ctx.fillRect(0, 0, 512, 256);

  const cx = 256;
  const cy = 128;

  // Deep warm amber outer iris ring
  const rimGrad = ctx.createRadialGradient(cx, cy, 42, cx, cy, 88);
  rimGrad.addColorStop(0, '#c8770a');
  rimGrad.addColorStop(0.84, '#8c4804');
  rimGrad.addColorStop(1, 'rgba(140, 72, 4, 0)');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 88, 0, Math.PI * 2);
  ctx.fill();

  // Bright warm golden-amber frog iris
  const irisGrad = ctx.createRadialGradient(cx, cy - 16, 10, cx, cy, 74);
  irisGrad.addColorStop(0, '#ffea80');
  irisGrad.addColorStop(0.55, '#f0a61c');
  irisGrad.addColorStop(1, '#ae5e06');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.fill();

  // Iconic horizontal oval dark tree-frog pupil
  ctx.fillStyle = '#120c05';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5, 34, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft upper glossy highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.beginPath();
  ctx.ellipse(cx - 22, cy - 26, 13, 8, -0.32, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLilyPadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  grad.addColorStop(0, '#72d442');
  grad.addColorStop(0.64, '#4eab2c');
  grad.addColorStop(1, '#347c1b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(145, 232, 95, 0.28)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(256, 256);
    ctx.lineTo(256 + Math.cos(a) * 246, 256 + Math.sin(a) * 246);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Sculpts ONE seamless organic frog head (plump lower cheeks + smooth dome forehead,
 * zero bolted-on separate cheek spheres!).
 */
function buildSculptedFrogHeadGeo(): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(0.66, 48, 36);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Base proportions: wider across cheeks, gentle frog head height
    x *= 1.16;
    y *= 0.80;
    z *= 0.94;

    // Smooth plump lower cheeks bulge (widens gently around y = -0.15)
    const cheekFactor = Math.exp(-Math.pow((y + 0.14) / 0.28, 2));
    x *= 1 + cheekFactor * 0.11;
    // Slight forward snout rounding
    if (z > 0) {
      z *= 1 + cheekFactor * 0.06;
    }
    // Gently flatten chin bottom so head sits naturally over creamy chest
    if (y < -0.34) {
      y = -0.34 + (y + 0.34) * 0.55;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildCrownMesh(): THREE.Group {
  const group = new THREE.Group();

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c430,
    metalness: 0.88,
    roughness: 0.2,
    side: THREE.DoubleSide,
  });

  // Sculpted 5-point hollow crown band
  const geo = new THREE.CylinderGeometry(0.31, 0.245, 0.3, 64, 6, true);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y > 0) {
      const theta = Math.atan2(z, x);
      // Align 1 tall center prong facing forward (+Z)
      const wave = Math.cos((theta - Math.PI / 2) * 5);
      const tNorm = y / 0.15;
      const peakHeight = 0.02 + Math.pow((wave + 1) / 2, 1.35) * 0.23;
      pos.setY(i, peakHeight * tNorm);
    }
  }
  geo.computeVertexNormals();
  const band = new THREE.Mesh(geo, goldMat);
  band.castShadow = true;
  group.add(band);

  // Solid base gold rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.246, 0.028, 14, 48), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.145;
  rim.castShadow = true;
  group.add(rim);

  // 5 spherical golden tips atop the prongs
  const tipGeo = new THREE.SphereGeometry(0.042, 16, 14);
  for (let i = 0; i < 5; i++) {
    const theta = Math.PI / 2 + (i * Math.PI * 2) / 5;
    const tip = new THREE.Mesh(tipGeo, goldMat);
    tip.position.set(Math.cos(theta) * 0.31, 0.265, Math.sin(theta) * 0.31);
    tip.castShadow = true;
    group.add(tip);
  }

  // Front deep ruby cabochon in golden bezel
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.018, 12, 24), goldMat);
  bezel.position.set(0, -0.055, 0.265);
  group.add(bezel);

  const rubyMat = new THREE.MeshPhysicalMaterial({
    color: 0xc20d1f,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const ruby = new THREE.Mesh(new THREE.SphereGeometry(0.058, 20, 16), rubyMat);
  ruby.scale.set(1, 1, 0.65);
  ruby.position.set(0, -0.055, 0.276);
  group.add(ruby);

  return group;
}

function buildCookieMesh(): THREE.Group {
  const group = new THREE.Group();
  const doughMat = new THREE.MeshStandardMaterial({
    color: 0xd48335,
    roughness: 0.72,
    metalness: 0.02,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.08, 24), doughMat);
  base.castShadow = true;
  group.add(base);

  const chipMat = new THREE.MeshStandardMaterial({
    color: 0x381c0e,
    roughness: 0.38,
    metalness: 0.04,
  });
  const chipGeo = new THREE.SphereGeometry(0.035, 10, 8);
  const chipOffsets: Array<[number, number, number]> = [
    [-0.08, 0.038, -0.06],
    [0.09, 0.038, -0.05],
    [0.0, 0.042, 0.03],
    [-0.09, 0.036, 0.08],
    [0.1, 0.036, 0.07],
    [-0.01, 0.036, -0.12],
  ];
  for (const [x, y, z] of chipOffsets) {
    const chip = new THREE.Mesh(chipGeo, chipMat);
    chip.scale.set(1.1, 0.65, 1.1);
    chip.position.set(x, y, z);
    group.add(chip);
  }
  return group;
}

export const Pip3DScene: React.FC<Pip3DSceneProps> = ({
  cookieCount,
  eatTrigger,
  lookTarget = { x: 0, y: 0 },
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({ cookieCount, lookTarget });
  propsRef.current = { cookieCount, lookTarget };

  const animEventsRef = useRef({
    lastEatTrigger: eatTrigger,
    eatTimer: -1,
    crownY: cookieCount === 3 ? 0.62 : 2.1,
    crownVel: 0,
    crownVisible: cookieCount === 3,
    prevCount: cookieCount,
    hopTimer: -1,
    ripplePulse: 0,
  });

  useEffect(() => {
    const ev = animEventsRef.current;
    if (eatTrigger !== ev.lastEatTrigger) {
      ev.lastEatTrigger = eatTrigger;
      ev.eatTimer = 0;
      ev.hopTimer = 0;
    }
    if (cookieCount === 3 && ev.prevCount < 3) {
      ev.crownY = 2.05;
      ev.crownVel = 0;
      ev.crownVisible = true;
      ev.hopTimer = 0;
    } else if (cookieCount < 3 && ev.prevCount === 3) {
      ev.crownVel = 2.4;
    }
    ev.prevCount = cookieCount;
  }, [cookieCount, eatTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 214;

    const scene = new THREE.Scene();

    // Framed identically to pip_motion_sheet.png with full headroom above Pip's crown!
    const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 30);
    camera.position.set(0, 1.82, 6.2);
    camera.lookAt(0, 0.78, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Subtle PBR studio environment for gleaming metallic crown & glossy eyeballs
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.48;

    // Warm soft studio lighting with genuine underside shadow depth
    const hemi = new THREE.HemisphereLight(0xeefdf8, 0x2b4e3f, 0.68);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff9ea, 1.48);
    keyLight.position.set(1.6, 5.2, 2.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.6;
    keyLight.shadow.camera.right = 2.6;
    keyLight.shadow.camera.top = 2.6;
    keyLight.shadow.camera.bottom = -2.6;
    keyLight.shadow.bias = -0.0006;
    keyLight.shadow.radius = 4.5;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9be5d6, 0.55);
    rimLight.position.set(-2.4, 2.2, -3.2);
    scene.add(rimLight);

    // Textures & Materials
    const skinTex = createFrogSkinTexture();
    const bellyTex = createBellyTexture();
    const eyeTex = createFrogEyeTexture();
    const lilyTex = createLilyPadTexture();

    const frogGreenMat = new THREE.MeshStandardMaterial({
      map: skinTex,
      roughness: 0.4,
      metalness: 0.03,
    });
    const frogLidMat = new THREE.MeshStandardMaterial({
      color: 0x5ab22c,
      roughness: 0.42,
      metalness: 0.02,
    });
    const bellyCreamMat = new THREE.MeshStandardMaterial({
      map: bellyTex,
      roughness: 0.54,
      metalness: 0.0,
    });
    const armCreamMat = new THREE.MeshStandardMaterial({
      color: 0xe9e4c8,
      roughness: 0.52,
      metalness: 0.0,
    });
    const eyeMat = new THREE.MeshPhysicalMaterial({
      map: eyeTex,
      roughness: 0.12,
      metalness: 0.02,
      clearcoat: 0.9,
      clearcoatRoughness: 0.06,
    });
    const smileMat = new THREE.MeshStandardMaterial({
      color: 0x1b3f0f,
      roughness: 0.72,
    });
    const blushMat = new THREE.MeshBasicMaterial({
      color: 0xff7870,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    // --- 3D NOTCHED LILY PAD + WATER RIPPLES ---
    const pondGroup = new THREE.Group();
    scene.add(pondGroup);

    const padShape = new THREE.Shape();
    const padR = 1.56;
    padShape.moveTo(0, 0);
    padShape.absarc(0, 0, padR, 0.14, Math.PI * 2 - 0.14, false);
    padShape.lineTo(0, 0);

    const padGeo = new THREE.ExtrudeGeometry(padShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 4,
      curveSegments: 64,
    });
    const pPos = padGeo.attributes.position;
    const pUv = padGeo.attributes.uv;
    for (let i = 0; i < pPos.count; i++) {
      pUv.setXY(i, pPos.getX(i) / (padR * 2) + 0.5, pPos.getY(i) / (padR * 2) + 0.5);
    }
    const lilyMat = new THREE.MeshStandardMaterial({
      map: lilyTex,
      roughness: 0.44,
      metalness: 0.02,
    });
    const lilyPad = new THREE.Mesh(padGeo, lilyMat);
    lilyPad.rotation.x = -Math.PI / 2;
    lilyPad.position.y = -0.02;
    lilyPad.receiveShadow = true;
    pondGroup.add(lilyPad);

    const waterShadow = new THREE.Mesh(
      new THREE.CircleGeometry(1.66, 48),
      new THREE.MeshBasicMaterial({ color: 0x20574c, transparent: true, opacity: 0.24 }),
    );
    waterShadow.rotation.x = -Math.PI / 2;
    waterShadow.position.y = -0.06;
    pondGroup.add(waterShadow);

    const rippleRings: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }> = [];
    for (let i = 0; i < 2; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
      });
      const rMesh = new THREE.Mesh(new THREE.RingGeometry(1.64, 1.675, 64), rMat);
      rMesh.rotation.x = -Math.PI / 2;
      rMesh.position.y = -0.05;
      pondGroup.add(rMesh);
      rippleRings.push({ mesh: rMesh, mat: rMat, phase: i * 0.5 });
    }

    // --- SCULPTED 3D PIP FROG ---
    const frogRoot = new THREE.Group();
    scene.add(frogRoot);

    const frogBodyGroup = new THREE.Group();
    frogRoot.add(frogBodyGroup);

    // Plump seated lower torso
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.66, 36, 28), frogGreenMat);
    torso.scale.set(1.04, 0.84, 0.94);
    torso.position.set(0, 0.52, -0.04);
    torso.castShadow = true;
    torso.receiveShadow = true;
    frogBodyGroup.add(torso);

    // Warm creamy belly with chin AO shading
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 24), bellyCreamMat);
    belly.scale.set(0.92, 0.78, 0.7);
    belly.position.set(0, 0.43, 0.24);
    belly.castShadow = true;
    belly.receiveShadow = true;
    frogBodyGroup.add(belly);

    // Tucked haunches + creamy front legs & webbed feet
    for (const side of [-1, 1]) {
      const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.37, 28, 22), frogGreenMat);
      thigh.scale.set(0.88, 0.96, 1.1);
      thigh.position.set(side * 0.66, 0.35, -0.04);
      thigh.rotation.z = side * -0.22;
      thigh.castShadow = true;
      thigh.receiveShadow = true;
      frogBodyGroup.add(thigh);

      const hindFoot = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 16), armCreamMat);
      hindFoot.scale.set(1.16, 0.3, 1.04);
      hindFoot.position.set(side * 0.72, 0.08, 0.16);
      hindFoot.rotation.y = side * -0.25;
      hindFoot.castShadow = true;
      frogBodyGroup.add(hindFoot);

      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.52, 20), armCreamMat);
      arm.position.set(side * 0.36, 0.32, 0.41);
      arm.rotation.z = side * 0.12;
      arm.rotation.x = 0.13;
      arm.castShadow = true;
      frogBodyGroup.add(arm);

      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.12, 18, 14), armCreamMat);
      palm.scale.set(1.15, 0.44, 1.08);
      palm.position.set(side * 0.39, 0.082, 0.49);
      palm.castShadow = true;
      frogBodyGroup.add(palm);

      for (const toeIdx of [-1, 0, 1]) {
        const toe = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), armCreamMat);
        toe.scale.set(0.95, 0.62, 1.32);
        toe.position.set(side * 0.39 + toeIdx * 0.068, 0.072, 0.57 + (toeIdx === 0 ? 0.025 : 0));
        toe.castShadow = true;
        frogBodyGroup.add(toe);
      }
    }

    // Head Pivot Group (SINGLE seamless sculpted head — zero separate cheek balls!)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.92, 0.06);
    frogBodyGroup.add(headGroup);

    const headGeo = buildSculptedFrogHeadGeo();
    const head = new THREE.Mesh(headGeo, frogGreenMat);
    head.rotation.y = -Math.PI / 2;
    head.castShadow = true;
    head.receiveShadow = true;
    headGroup.add(head);

    // Soft rosy cheek blush (fades in smoothly at 2-3 cookies)
    for (const side of [-1, 1]) {
      const blush = new THREE.Mesh(new THREE.CircleGeometry(0.14, 24), blushMat);
      blush.position.set(side * 0.54, -0.1, 0.52);
      blush.rotation.y = side * 0.55;
      headGroup.add(blush);
    }

    // Dynamic 3D Smile Line
    let currentSmileCurve = -999;
    let smileMesh: THREE.Mesh | null = null;
    const updateSmile = (smileAmount: number) => {
      if (Math.abs(smileAmount - currentSmileCurve) < 0.015) return;
      currentSmileCurve = smileAmount;
      if (smileMesh) {
        headGroup.remove(smileMesh);
        smileMesh.geometry.dispose();
      }
      const drop = smileAmount * 0.135;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.48, -0.12 + drop * 0.45, 0.50),
        new THREE.Vector3(-0.26, -0.165 - drop * 0.65, 0.61),
        new THREE.Vector3(0, -0.18 - drop, 0.648),
        new THREE.Vector3(0.26, -0.165 - drop * 0.65, 0.61),
        new THREE.Vector3(0.48, -0.12 + drop * 0.45, 0.50),
      ]);
      const geo = new THREE.TubeGeometry(curve, 28, 0.02, 10, false);
      smileMesh = new THREE.Mesh(geo, smileMat);
      headGroup.add(smileMesh);
    };
    updateSmile(0);

    // Open mouth cavity during tongue zap
    const mouthHole = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0x260c10 }),
    );
    mouthHole.scale.set(1.3, 0.72, 0.45);
    mouthHole.position.set(0, -0.18, 0.62);
    mouthHole.visible = false;
    headGroup.add(mouthHole);

    // Prominent 3D Eyes + Full-Range Rotating Upper Eyelids!
    const eyes: Array<{ eyeball: THREE.Mesh; upperLid: THREE.Mesh }> = [];
    for (const side of [-1, 1]) {
      const eyeSocketGroup = new THREE.Group();
      eyeSocketGroup.position.set(side * 0.41, 0.42, 0.24);
      headGroup.add(eyeSocketGroup);

      // Rear green eye socket hood (sits cleanly behind the eyeball, never blocks view)
      const hood = new THREE.Mesh(
        new THREE.SphereGeometry(0.278, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.56),
        frogLidMat,
      );
      hood.rotation.x = -1.35;
      hood.castShadow = true;
      eyeSocketGroup.add(hood);

      // Glossy eyeball with bright warm amber iris & horizontal frog pupil
      const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.252, 32, 24), eyeMat);
      eyeball.rotation.y = -Math.PI / 2;
      eyeSocketGroup.add(eyeball);

      // Rotating 3D upper eyelid dome: tucks all the way back at -1.45 rad when wide open,
      // and rolls smoothly forward to +0.26 rad when fully asleep!
      const upperLid = new THREE.Mesh(
        new THREE.SphereGeometry(0.272, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.58),
        frogLidMat,
      );
      upperLid.castShadow = true;
      eyeSocketGroup.add(upperLid);

      // Thin lower lid lip
      const lowerLid = new THREE.Mesh(
        new THREE.SphereGeometry(0.265, 24, 14, 0, Math.PI * 2, Math.PI * 0.78, Math.PI * 0.22),
        frogLidMat,
      );
      eyeSocketGroup.add(lowerLid);

      eyes.push({ eyeball, upperLid });
    }

    // --- 3D METALLIC GOLDEN RUBY CROWN (parented to headGroup so it tilts & sits right between eyes!) ---
    const crown = buildCrownMesh();
    crown.position.set(0, animEventsRef.current.crownY, 0.08);
    crown.visible = animEventsRef.current.crownVisible;
    headGroup.add(crown);

    // --- 3D PINK FROG TONGUE & FLYING CHOCOLATE CHIP COOKIE ---
    const tongueMat = new THREE.MeshPhysicalMaterial({
      color: 0xec6d7d,
      roughness: 0.22,
      clearcoat: 0.78,
    });
    const tongueGroup = new THREE.Group();
    const tongueShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 1, 16), tongueMat);
    tongueShaft.rotation.x = Math.PI / 2;
    tongueShaft.position.z = 0.5;
    tongueGroup.add(tongueShaft);
    const tongueTip = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), tongueMat);
    tongueTip.position.z = 1.0;
    tongueGroup.add(tongueTip);
    tongueGroup.visible = false;
    scene.add(tongueGroup);

    const cookieMesh = buildCookieMesh();
    cookieMesh.visible = false;
    scene.add(cookieMesh);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(100, entry.contentRect.width);
        const h = Math.max(100, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    // --- 60FPS PHYSICS & ANIMATION LOOP ---
    let raf = 0;
    let prevTime = performance.now();
    let elapsed = 0;
    let smoothLid = propsRef.current.cookieCount === 0 ? 1 : 0.05;
    let smoothSmile = propsRef.current.cookieCount / 3;
    let smoothLookX = 0;
    let smoothLookY = 0;
    let blinkTimer = 3.4;

    const mouthWorld = new THREE.Vector3();
    const cookiePos = new THREE.Vector3();

    const animate = (now: number) => {
      const dt = Math.min(0.04, (now - prevTime) / 1000);
      prevTime = now;
      elapsed += dt;

      const { cookieCount: cnt, lookTarget: look } = propsRef.current;
      const ev = animEventsRef.current;

      // 1. Periodic natural blink when awake
      blinkTimer -= dt;
      let blinkAdd = 0;
      if (cnt > 0 && blinkTimer < 0.15) {
        blinkAdd = Math.sin(Math.max(0, blinkTimer / 0.15) * Math.PI);
        if (blinkTimer <= 0) blinkTimer = 3.0 + Math.random() * 2.8;
      }

      // 2. Cookie Arc + Hop + Pink Tongue Zap!
      let hopY = 0;
      let squashY = 1;
      let eatSquint = 0;
      let lookCookie = false;

      if (ev.eatTimer >= 0) {
        ev.eatTimer += dt;
        const et = ev.eatTimer;

        if (et < 0.46) {
          const p = Math.min(1, et / 0.34);
          const ease = 1 - Math.pow(1 - p, 3);
          cookiePos.set(
            2.35 - ease * 0.92,
            0.22 + Math.sin(p * Math.PI) * 0.56,
            0.95 + ease * 0.28,
          );
          cookieMesh.position.copy(cookiePos);
          cookieMesh.rotation.set(0.55 + et * 3.0, et * 2.4, 0.3);
          cookieMesh.scale.setScalar(1);
          cookieMesh.visible = true;
          lookCookie = true;
        }

        mouthWorld.set(0, 0.74 + frogBodyGroup.position.y, 0.68);
        if (et >= 0.25 && et < 0.64) {
          mouthHole.visible = true;
          tongueGroup.visible = true;
          const outPhase = et < 0.42 ? (et - 0.25) / 0.17 : 1 - (et - 0.42) / 0.22;
          const ext = Math.max(0.02, Math.min(1, outPhase));
          const tipPos = mouthWorld.clone().lerp(cookiePos, ext);

          tongueGroup.position.copy(mouthWorld);
          tongueGroup.lookAt(tipPos);
          const dist = mouthWorld.distanceTo(tipPos);
          tongueShaft.scale.set(1, 1, Math.max(0.01, dist));
          tongueShaft.position.z = dist * 0.5;
          tongueTip.position.z = dist;

          if (et >= 0.42) {
            cookieMesh.position.copy(tipPos);
            cookieMesh.scale.setScalar(Math.max(0.15, ext));
            eatSquint = 0.85;
          }
        } else {
          mouthHole.visible = false;
          tongueGroup.visible = false;
          if (et >= 0.64) cookieMesh.visible = false;
        }

        if (et >= 0.62 && et < 0.96) {
          const chew = (et - 0.62) / 0.34;
          squashY = 1 + Math.sin(chew * Math.PI * 2) * 0.08 * (1 - chew);
          eatSquint = Math.sin(chew * Math.PI) * 0.72;
        }

        if (et >= 1.0) {
          ev.eatTimer = -1;
          cookieMesh.visible = false;
          tongueGroup.visible = false;
          mouthHole.visible = false;
        }
      }

      // 3. Cute Hop off lily pad
      if (ev.hopTimer >= 0) {
        ev.hopTimer += dt;
        const ht = ev.hopTimer;
        if (ht < 0.5) {
          const p = ht / 0.5;
          hopY = Math.sin(p * Math.PI) * 0.35;
          squashY *= 1 + Math.sin(p * Math.PI * 2) * 0.05;
        } else if (ht < 0.72) {
          const lp = (ht - 0.5) / 0.22;
          squashY *= 1 - Math.sin(lp * Math.PI) * 0.1;
          ev.ripplePulse = Math.max(ev.ripplePulse, 1 - lp);
        } else {
          ev.hopTimer = -1;
        }
      }

      // 4. Breathing & buoyancy
      const breath = Math.sin(elapsed * 2.5) * (cnt === 0 ? 0.012 : 0.022);
      frogBodyGroup.position.y = hopY;
      frogBodyGroup.scale.set(
        1 + (1 - squashY) * 0.45 - breath * 0.3,
        squashY + breath,
        1 + (1 - squashY) * 0.45 - breath * 0.3,
      );

      // 5. Eyes & Head track cursor / cookie
      const targetLX = lookCookie ? 0.85 : cnt === 0 ? 0 : look.x;
      const targetLY = lookCookie ? -0.35 : cnt === 0 ? -0.18 : look.y;
      smoothLookX += (targetLX - smoothLookX) * Math.min(1, dt * 8);
      smoothLookY += (targetLY - smoothLookY) * Math.min(1, dt * 8);

      headGroup.rotation.y = smoothLookX * 0.22;
      headGroup.rotation.x = -smoothLookY * 0.12 + (cnt === 0 ? 0.08 : 0);

      // 6. Full-range Eyelid Rotation: wide open (-1.45 rad) to fully closed (+0.28 rad)!
      const targetLid =
        cnt === 0 ? 1.0 : cnt === 1 ? 0.52 : cnt === 2 ? 0.08 : 0.04;
      smoothLid += (targetLid - smoothLid) * Math.min(1, dt * 10);
      const effectiveLid = Math.min(1.0, Math.max(0.0, smoothLid + blinkAdd * 0.92 + eatSquint * 0.78));

      for (const eye of eyes) {
        eye.eyeball.rotation.y = -Math.PI / 2 + smoothLookX * 0.34;
        eye.eyeball.rotation.z = smoothLookY * 0.22;
        eye.upperLid.rotation.x = -1.45 + effectiveLid * 1.72;
      }

      // 7. Dynamic Smile & Cheek Blush
      const targetSmile = cnt === 0 ? -0.1 : cnt === 1 ? 0.35 : cnt === 2 ? 0.85 : 1.05;
      smoothSmile += (targetSmile - smoothSmile) * Math.min(1, dt * 8);
      updateSmile(smoothSmile);
      blushMat.opacity = cnt === 3 ? 0.28 : cnt === 2 ? 0.12 : 0;

      // 8. Real 3D Metallic Crown Drop & Bounce nestled proudly between Pip's eyes!
      if (cnt === 3) {
        const restY = 0.62;
        ev.crownVisible = true;
        crown.visible = true;
        if (ev.crownY > restY || Math.abs(ev.crownVel) > 0.01) {
          ev.crownVel -= 24.0 * dt;
          ev.crownY += ev.crownVel * dt;
          if (ev.crownY <= restY) {
            ev.crownY = restY;
            if (Math.abs(ev.crownVel) > 0.45) {
              ev.crownVel = -ev.crownVel * 0.36;
            } else {
              ev.crownVel = 0;
            }
          }
        }
        crown.position.set(0, ev.crownY, 0.12);
        crown.rotation.x = 0.08;
        crown.rotation.y = Math.sin(elapsed * 1.2) * 0.12;
        crown.rotation.z = Math.sin(elapsed * 1.5) * 0.025;
        const heightNorm = Math.max(0, (ev.crownY - restY) / 1.6);
        crown.scale.setScalar(1.16 * (1 - heightNorm * 0.42));
      } else if (ev.crownVisible) {
        ev.crownY += ev.crownVel * dt;
        ev.crownVel += 5.5 * dt;
        crown.position.y = ev.crownY;
        crown.scale.multiplyScalar(Math.max(0.01, 1 - dt * 5.5));
        if (crown.scale.x < 0.08 || ev.crownY > 3.2) {
          ev.crownVisible = false;
          crown.visible = false;
        }
      }

      // 9. Concentric Water Ripples
      ev.ripplePulse = Math.max(0, ev.ripplePulse - dt * 1.2);
      for (const ring of rippleRings) {
        ring.phase = (ring.phase + dt * 0.24) % 1;
        const sc = 0.94 + ring.phase * 0.46;
        ring.mesh.scale.set(sc, sc, 1);
        ring.mat.opacity = Math.sin(ring.phase * Math.PI) * (0.28 + ev.ripplePulse * 0.25);
      }

      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };

    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      pmrem.dispose();
      envTex.dispose();
      skinTex.dispose();
      bellyTex.dispose();
      eyeTex.dispose();
      lilyTex.dispose();
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="pip-3d-canvas" aria-hidden="true" />;
};
