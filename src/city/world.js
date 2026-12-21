// Şehrin sabit kısmı: zemin, deniz, binalar, palmiyeler, lambalar, simge yapılar.
import * as THREE from 'three';
import { faceCamera } from './facing.js';
import { applySeeThrough } from '../game/seethrough.js';
import { MeshBuilder } from './builder.js';
import {
  BOUNDS, ROADS, SHORE_X, BEACH_X, CANAL, BRIDGE, PIER, LANDMARKS, PLOTS, rng, generateBuildings,
} from './map.js';
import { drawGroundMap, windowTextures, neonTextCanvas, canvasTexture, waveTexture, glowTexture } from './textures.js';
import { SIGN_TEXTS, PLACE_NAMES } from '../content.js';
import { QUALITY } from '../config/graphics.js';

const NEON_COLORS = ['#ff3cac', '#2de2e6', '#f9c80e', '#3df58b', '#ff6c11', '#b388ff'];

export function buildWorld({ quality: initialQ }) {
  let quality = initialQ;
  const group = new THREE.Group();
  const animated = []; // her karede güncellenecek şeyler
  const signs = [];    // yanıp sönen neon tabelalar
  const r = rng(86);

  // ---------- Malzemeler ----------
  const win = windowTextures();
  const wallMat = new THREE.MeshLambertMaterial({
    vertexColors: true, map: win.map, emissive: 0xffffff, emissiveMap: win.emissive, emissiveIntensity: 1,
  });
  const plainMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const neonMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  [wallMat, plainMat, neonMat].forEach(applySeeThrough);
  const glowTex = glowTexture();

  // ---------- Zemin (tek büyük doku) ----------
  const groundCanvas = drawGroundMap();
  // Düşük grafikte ekran kartına küçültülmüş kopya gider (≈22 MB → ≈6 MB); mini harita büyüğü kullanır
  const gSize = QUALITY[quality].groundSize;
  let groundSrc = groundCanvas;
  if (gSize < groundCanvas.width) {
    groundSrc = document.createElement('canvas');
    groundSrc.width = groundSrc.height = gSize;
    groundSrc.getContext('2d').drawImage(groundCanvas, 0, 0, gSize, gSize);
  }
  const groundTex = canvasTexture(groundSrc);
  groundTex.anisotropy = quality === 'low' ? 2 : 8;
  const gw = BOUNDS.maxX - BOUNDS.minX, gd = BOUNDS.maxZ - BOUNDS.minZ;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(gw, gd),
    new THREE.MeshLambertMaterial({ map: groundTex, alphaTest: 0.5 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(BOUNDS.minX + gw / 2, 0, BOUNDS.minZ + gd / 2);
  group.add(ground);

  // Haritanın dışı: koyu zemin (sis içinde kaybolur)
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshLambertMaterial({ color: 0x2a1d3a }));
  outer.rotation.x = -Math.PI / 2;
  outer.position.set(BOUNDS.minX - 700 + 1, -0.05, 0);
  group.add(outer);
  const outerN = outer.clone();
  outerN.position.set(SHORE_X - 700, -0.05, BOUNDS.minZ - 700 + 1);
  group.add(outerN);

  // ---------- Deniz ve kanal ----------
  const waves = waveTexture();
  waves.repeat.set(40, 40);
  const waterMat = new THREE.MeshBasicMaterial({ color: 0x3fd0d4, map: waves });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), waterMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(SHORE_X + 1200 - 40, -1.2, 0);
  group.add(sea);
  const canalTex = waves.clone();
  canalTex.repeat.set(12, 1);
  const canal = new THREE.Mesh(new THREE.PlaneGeometry(SHORE_X - BOUNDS.minX + 40, CANAL.z2 - CANAL.z1), new THREE.MeshBasicMaterial({ color: 0x3fd0d4, map: canalTex }));
  canal.rotation.x = -Math.PI / 2;
  canal.position.set((BOUNDS.minX + SHORE_X) / 2 - 20, -1.2, (CANAL.z1 + CANAL.z2) / 2);
  group.add(canal);
  // Kıyı köpüğü
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(3, gd + 40), foamMat);
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(SHORE_X + 1, -0.5, (BOUNDS.minZ + BOUNDS.maxZ) / 2);
  group.add(foam);
  animated.push((dt, t) => {
    waves.offset.x = (t * 0.004) % 1;
    waves.offset.y = (t * 0.01) % 1;
    canalTex.offset.x = (t * 0.02) % 1;
    foam.position.x = SHORE_X + 1.5 + Math.sin(t * 0.8) * 1.5;
    foamMat.opacity = 0.35 + Math.sin(t * 0.8) * 0.2;
  });

  // ---------- Binalar ----------
  const walls = new MeshBuilder();
  const roofs = new MeshBuilder();
  const neon = new MeshBuilder();
  const buildings = generateBuildings();
  const off = () => [Math.floor(r() * 8) / 8, Math.floor(r() * 8) / 8];

  for (const b of buildings) {
    const roofCol = shade(b.color, -0.25);
    walls.box(b.x, 0, b.z, b.w, b.h, b.d, b.color, { top: false, windows: true, uvOffset: off() });
    roofs.box(b.x, b.h, b.z, b.w, 0.01, b.d, roofCol, { walls: false });
    // çatı kenarı (parapet)
    roofs.box(b.x, b.h, b.z, b.w + 0.6, 0.8, b.d + 0.6, shade(b.color, -0.1), { top: false });
    if (b.style === 'tower' || b.style === 'deco') {
      // Art deco: kademeli tepe
      if (r() > 0.4) {
        const h2 = 4 + r() * 8;
        walls.box(b.x, b.h, b.z, b.w * 0.62, h2, b.d * 0.62, b.color, { top: false, windows: true, uvOffset: off() });
        roofs.box(b.x, b.h + h2, b.z, b.w * 0.62, 0.01, b.d * 0.62, roofCol, { walls: false });
        neonRim(neon, b.x, b.h + h2, b.z, b.w * 0.62, b.d * 0.62, b.neon);
      }
      neonRim(neon, b.x, b.h + 0.8, b.z, b.w + 0.6, b.d + 0.6, b.neon);
      // köşelerde dikey neon şerit
      if (r() > 0.5) {
        neon.box(b.x - b.w / 2 - 0.1, 0.5, b.z + b.d / 2 + 0.1, 0.35, b.h, 0.35, b.neon, { top: false });
      }
    } else {
      // Dükkân: vitrin şeridi
      neon.box(b.x, 3.4, b.z + b.d / 2 + 0.05, b.w * 0.9, 0.35, 0.12, b.neon);
    }
    if (b.sign !== undefined) {
      const text = SIGN_TEXTS[b.sign % SIGN_TEXTS.length];
      const color = NEON_COLORS[b.sign % NEON_COLORS.length];
      const s = makeSign(text, color, Math.min(18, b.w * 1.1), 4.6, { font: 'Monoton' });
      s.position.set(b.x, b.h + 4, b.z);
      faceCamera(s);
      // tabela iskeleti
      roofs.box(b.x - 2, b.h + 0.8, b.z, 0.4, 2, 0.4, '#333333');
      roofs.box(b.x + 2, b.h + 0.8, b.z, 0.4, 2, 0.4, '#333333');
      group.add(s);
      signs.push({ mesh: s, flicker: r() > 0.5, phase: r() * 10 });
    }
  }

  // ---------- Simge yapılar ----------
  // Motel
  for (const p of LANDMARKS.motel) {
    walls.box(p.x, 0, p.z, p.w, p.h, p.d, '#ffb3d1', { top: false, windows: true, uvOffset: off() });
    roofs.box(p.x, p.h, p.z, p.w + 1.5, 0.6, p.d + 1.5, '#7b2ff7');
    neon.box(p.x, 3.9, p.z + p.d / 2 + 0.4, p.w, 0.2, 0.2, '#2de2e6');
  }
  addPole(roofs, 76, -50, 14);
  const motelSign = makeSign('MOTEL', '#ff3cac', 12, 4, { frame: true, font: 'Monoton' });
  motelSign.position.set(76, 16, -50);
  faceCamera(motelSign);
  group.add(motelSign);
  signs.push({ mesh: motelSign, flicker: true, phase: 1.3 });

  // Diner
  for (const p of LANDMARKS.diner) {
    walls.box(p.x, 0, p.z, p.w, p.h, p.d, '#e9f7ff', { top: false, windows: true, uvOffset: [0, 0.5] });
    roofs.box(p.x, p.h, p.z, p.w + 1, 0.8, p.d + 1, '#ff3cac');
    neon.box(p.x, 2.2, p.z - p.d / 2 - 0.1, p.w, 0.35, 0.1, '#2de2e6');
    neon.box(p.x, 2.2, p.z + p.d / 2 + 0.1, p.w, 0.35, 0.1, '#2de2e6');
  }
  const dinerSign = makeSign(PLACE_NAMES.diner.toUpperCase(), '#2de2e6', 22, 4.4, { frame: true });
  dinerSign.position.set(14, 10.5, 30);
  faceCamera(dinerSign);
  group.add(dinerSign);
  signs.push({ mesh: dinerSign, flicker: false, phase: 0 });

  // Benzinlik: kanopi + pompalar + kulübe
  roofs.box(86, 6.5, 22, 30, 1.2, 18, '#f2f2f2', { bottom: true });
  neonRim(neon, 86, 7.7, 22, 30, 18, '#ff6c11');
  for (const [x, z] of [[74, 15], [98, 15], [74, 29], [98, 29]]) roofs.box(x, 0, z, 0.8, 6.5, 0.8, '#dddddd');
  for (const [x, z] of [[80, 22], [92, 22]]) {
    roofs.box(x, 0, z, 1.6, 1.8, 3, '#ff3cac');
    neon.box(x, 1.8, z, 1.7, 0.15, 3.1, '#f9c80e');
  }
  for (const p of LANDMARKS.gasKiosk) {
    walls.box(p.x, 0, p.z, p.w, p.h, p.d, '#fff1c9', { top: false, windows: true, uvOffset: [0.25, 0] });
    roofs.box(p.x, p.h, p.z, p.w + 1, 0.6, p.d + 1, '#ff6c11');
  }
  addPole(roofs, 64, 64, 13);
  const gasSign = makeSign('BENZİN', '#ff6c11', 10, 3.4, { frame: true });
  gasSign.position.set(64, 14.6, 64);
  faceCamera(gasSign);
  group.add(gasSign);
  signs.push({ mesh: gasSign, flicker: true, phase: 4.2 });

  // Karakol
  for (const p of LANDMARKS.police) {
    walls.box(p.x, 0, p.z, p.w, p.h, p.d, '#dfe8ff', { top: false, windows: true, uvOffset: [0.5, 0.25] });
    roofs.box(p.x, p.h, p.z, p.w + 1, 0.6, p.d + 1, '#2b3a8f');
  }
  const sirenR = new THREE.Mesh(new THREE.BoxGeometry(3, 0.8, 1), new THREE.MeshBasicMaterial({ color: 0xff2040 }));
  const sirenB = new THREE.Mesh(new THREE.BoxGeometry(3, 0.8, 1), new THREE.MeshBasicMaterial({ color: 0x2060ff }));
  sirenR.position.set(88, 10, 114);
  sirenB.position.set(96, 10, 114);
  group.add(sirenR, sirenB);
  animated.push((dt, t) => {
    const on = Math.floor(t * 3) % 2 === 0;
    sirenR.material.color.setHex(on ? 0xff2040 : 0x3a0610);
    sirenB.material.color.setHex(on ? 0x101a40 : 0x2060ff);
  });
  const policeSign = makeSign(PLACE_NAMES.police.toUpperCase(), '#4d7cff', 14, 3.6, { frame: true });
  policeSign.position.set(92, 13.5, 114);
  faceCamera(policeSign);
  group.add(policeSign);
  signs.push({ mesh: policeSign, flicker: false, phase: 0 });

  // ---------- Köprü ----------
  const bz1 = CANAL.z1 - 4, bz2 = CANAL.z2 + 4, bx = (BRIDGE.x1 + BRIDGE.x2) / 2;
  roofs.box(bx, -0.6, (bz1 + bz2) / 2, BRIDGE.x2 - BRIDGE.x1, 0.62, bz2 - bz1, '#2a2233', { bottom: true });
  for (const x of [BRIDGE.x1, BRIDGE.x2]) {
    roofs.box(x, 0, (bz1 + bz2) / 2, 0.6, 1.2, bz2 - bz1, '#d8d0e8');
    neon.box(x, 1.2, (bz1 + bz2) / 2, 0.25, 0.2, bz2 - bz1, '#ff3cac');
    for (const z of [CANAL.z1 + 2, CANAL.z2 - 2]) roofs.box(x, 0, z, 1, 12, 1, '#d8d0e8');
  }
  // köprü kemeri (neon)
  for (const z of [CANAL.z1 + 2, CANAL.z2 - 2]) {
    neon.box(bx, 12, z, BRIDGE.x2 - BRIDGE.x1 + 1, 0.5, 0.5, '#2de2e6');
  }
  // kanal duvarları
  roofs.box((BOUNDS.minX + SHORE_X) / 2, -1.4, CANAL.z1 - 0.3, SHORE_X - BOUNDS.minX, 1.4, 0.6, '#5c4a6e');
  roofs.box((BOUNDS.minX + SHORE_X) / 2, -1.4, CANAL.z2 + 0.3, SHORE_X - BOUNDS.minX, 1.4, 0.6, '#5c4a6e');

  // ---------- İskele + radyo kulesi ----------
  const px = (PIER.x1 + PIER.x2) / 2, pz = (PIER.z1 + PIER.z2) / 2;
  roofs.box(px, -0.4, pz, PIER.x2 - PIER.x1, 0.42, PIER.z2 - PIER.z1, '#8a5a3c', { bottom: true });
  for (let x = PIER.x1 + 6; x < PIER.x2; x += 10) {
    for (const z of [PIER.z1 + 0.6, PIER.z2 - 0.6]) roofs.box(x, -3, z, 0.7, 3, 0.7, '#5a3a28');
    for (const z of [PIER.z1 + 0.3, PIER.z2 - 0.3]) roofs.box(x, 0, z, 0.3, 1.1, 0.3, '#f2e6d0');
  }
  for (const z of [PIER.z1 + 0.3, PIER.z2 - 0.3]) neon.box(px + 4, 1.1, z, PIER.x2 - PIER.x1 - 8, 0.15, 0.15, '#2de2e6');
  // radyo kulesi
  const tx = PIER.x2 - 4, tz = pz;
  for (let i = 0; i < 6; i++) roofs.box(tx, i * 5, tz, 2.4 - i * 0.3, 5, 2.4 - i * 0.3, i % 2 ? '#ff3cac' : '#f2f2f2', { top: false });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2040 }));
  beacon.position.set(tx, 31, tz);
  group.add(beacon);
  animated.push((dt, t) => { beacon.visible = Math.floor(t * 1.5) % 2 === 0; });
  const radioSign = makeSign('RADYO', '#f9c80e', 10, 3.2, { frame: true });
  radioSign.position.set(tx - 4, 22, tz + 3);
  faceCamera(radioSign);
  group.add(radioSign);
  signs.push({ mesh: radioSign, flicker: true, phase: 2.2 });

  // ---------- Deniz feneri ----------
  walls.box(140, 0, 204, 5, 3, 5, '#ffffff', { top: false });
  for (let i = 0; i < 5; i++) roofs.cylinder(140, 3 + i * 4, 204, 1.8 - (i + 1) * 0.15, 1.8 - i * 0.15, 4, i % 2 ? '#ff3cac' : '#ffffff');
  const lampBeam = new THREE.Mesh(
    new THREE.ConeGeometry(6, 60, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
  );
  lampBeam.geometry.translate(0, -30, 0);
  lampBeam.rotation.z = Math.PI / 2;
  const beamPivot = new THREE.Group();
  beamPivot.position.set(140, 24, 204);
  beamPivot.add(lampBeam);
  group.add(beamPivot);
  animated.push((dt, t, env) => {
    beamPivot.rotation.y = t * 0.6;
    lampBeam.material.opacity = 0.05 + env.lamps * 0.12;
  });

  // ---------- Kumsal süsleri: cankurtaran kulesi, şemsiyeler ----------
  for (const z of [-140, 30, 120]) {
    for (const [dx, dz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) roofs.box(152 + dx, 0, z + dz, 0.35, 4, 0.35, '#f2f2f2');
    walls.box(152, 4, z, 4, 3, 4, '#ff6c9c', { top: false });
    roofs.box(152, 7, z, 5, 0.5, 5, '#2de2e6');
  }
  const umbrellaColors = ['#ff3cac', '#2de2e6', '#f9c80e', '#ffffff'];
  for (let i = 0; i < 26; i++) {
    const x = 140 + r() * 24, z = BOUNDS.minZ + 20 + r() * (CANAL.z1 - BOUNDS.minZ - 40);
    if (Math.abs(z - (PIER.z1 + PIER.z2) / 2) < 10) continue;
    roofs.box(x, 0, z, 0.2, 3, 0.2, '#eeeeee');
    roofs.cylinder(x, 3, z, 0.1, 2.2, 0.8, umbrellaColors[i % 4], 8);
  }

  // Ağları oluştur
  group.add(new THREE.Mesh(walls.build(), wallMat));
  group.add(new THREE.Mesh(roofs.build(), plainMat));
  const neonMesh = new THREE.Mesh(neon.build(), neonMat);
  group.add(neonMesh);

  // ---------- Palmiyeler (instanced) ----------
  const palmGeo = palmGeometry();
  const palmMat = applySeeThrough(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const palmSpots = [];
  for (let x = -190; x < 120; x += 13) palmSpots.push([x, -20]);              // bulvar refüjü
  for (let z = -190; z < 150; z += 11) palmSpots.push([BEACH_X + 3 + r() * 4, z]); // sahil yolu kenarı
  for (let i = 0; i < 30; i++) palmSpots.push([140 + r() * 26, BOUNDS.minZ + r() * (CANAL.z1 - BOUNDS.minZ)]);
  for (let i = 0; i < 18; i++) palmSpots.push([-180 + r() * 300, CANAL.z2 + 6 + r() * 22]);  // ada parkı
  for (const p of PLOTS) palmSpots.push([p.x + 9, p.z + (p.z < 80 ? -10 : 10)]); // evin arkası: arabayı kapatmasın
  for (let x = 60; x < 118; x += 12) palmSpots.push([x, -126]);
  const palmCount = Math.floor(palmSpots.length * QUALITY[quality].palms);
  const palms = new THREE.InstancedMesh(palmGeo, palmMat, palmCount);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
  const order = palmSpots.map((p, i) => [p, i]).sort((a, b) => ((a[1] * 7919) % 97) - ((b[1] * 7919) % 97)).map((x) => x[0]);
  for (let i = 0; i < palmCount; i++) {
    const [x, z] = QUALITY[quality].palms < 1 ? order[i] : palmSpots[i];
    q.setFromAxisAngle(v.set(0, 1, 0), r() * Math.PI * 2);
    const k = 0.85 + r() * 0.4;
    m.compose(v.set(x, 0, z), q, s.set(k, k, k));
    palms.setMatrixAt(i, m);
  }
  group.add(palms);

  // ---------- Sokak lambaları ----------
  const lampSpots = [];
  for (const rd of ROADS) {
    if (rd.w < 12) continue;
    const len = rd.dir === 'ns' ? rd.z2 - rd.z1 : rd.x2 - rd.x1;
    for (let t = 10; t < len; t += 34) {
      if (rd.dir === 'ns') lampSpots.push([rd.x2 + 1.2, rd.z1 + t]);
      else lampSpots.push([rd.x1 + t, rd.z2 + 1.2]);
    }
  }
  const poleGeo = new THREE.BoxGeometry(0.3, 7, 0.3); poleGeo.translate(0, 3.5, 0);
  const headGeo = new THREE.BoxGeometry(1.4, 0.35, 0.7); headGeo.translate(0, 7, 0);
  const poles = new THREE.InstancedMesh(poleGeo, new THREE.MeshLambertMaterial({ color: 0x3a3048 }), lampSpots.length);
  const headMat = new THREE.MeshBasicMaterial({ color: 0xffe8b0 });
  const heads = new THREE.InstancedMesh(headGeo, headMat, lampSpots.length);
  const poolGeo = new THREE.PlaneGeometry(14, 14); poolGeo.rotateX(-Math.PI / 2); poolGeo.translate(0, 0.05, 0);
  const poolMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffc27a, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
  const pools = new THREE.InstancedMesh(poolGeo, poolMat, lampSpots.length);
  lampSpots.forEach(([x, z], i) => {
    m.makeTranslation(x, 0, z);
    poles.setMatrixAt(i, m);
    heads.setMatrixAt(i, m);
    pools.setMatrixAt(i, m);
  });
  group.add(poles, heads, pools);

  // ---------- Ortam (gün döngüsü) uygulama ----------
  const neonBase = new THREE.Color(1, 1, 1);
  function applyEnv(env) {
    wallMat.emissiveIntensity = env.windows;
    neonMat.color.copy(neonBase).multiplyScalar(0.35 + env.neon * 0.65);
    waterMat.color.copy(env.water);
    canal.material.color.copy(env.water);
    headMat.color.setRGB(0.4 + env.lamps * 0.6, 0.35 + env.lamps * 0.55, 0.3 + env.lamps * 0.4);
    pools.visible = env.lamps > 0.05 && QUALITY[quality].lampPools;
    poolMat.opacity = env.lamps * 0.55;
    for (const sg of signs) sg.base = 0.4 + env.neon * 0.6;
  }

  function update(dt, t, env) {
    for (const fn of animated) fn(dt, t, env);
    for (const sg of signs) {
      let k = sg.base ?? 1;
      if (sg.flicker) {
        const f = Math.sin(t * 7 + sg.phase) + Math.sin(t * 13.3 + sg.phase * 2);
        if (f > 1.75) k *= 0.25;
      }
      sg.mesh.material.color.setScalar(k);
    }
  }

  function setQuality(qual) {
    quality = qual;
  }

  return { group, update, applyEnv, setQuality, buildings, groundCanvas, wallMat, plainMat, neonMat, glowTex };
}

// ---------- Yardımcılar ----------
function neonRim(b, x, y, z, w, d, color) {
  const t = 0.3;
  b.box(x, y, z - d / 2, w, t, t, color);
  b.box(x, y, z + d / 2, w, t, t, color);
  b.box(x - w / 2, y, z, t, t, d, color);
  b.box(x + w / 2, y, z, t, t, d, color);
}

function addPole(b, x, z, h) {
  b.box(x, 0, z, 0.8, h, 0.8, '#3a3048');
}

/** Neon tabela (düzlem + parlayan yazı dokusu) */
export function makeSign(text, color, w, h, opts = {}) {
  const cv = neonTextCanvas(text, color, { width: 512, height: Math.round(512 * (h / w)), ...opts });
  const mat = new THREE.MeshBasicMaterial({ map: canvasTexture(cv), transparent: true, depthWrite: false });
  const geo = new THREE.PlaneGeometry(w, h);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  // arka yüz: aynı yazı, ters çevrilmeden okunur (kamera döndüğünde de)
  const back = new THREE.Mesh(geo, mat);
  back.rotation.y = Math.PI;
  back.renderOrder = 2;
  mesh.add(back);
  return mesh;
}

function shade(hex, amt) {
  const c = new THREE.Color(hex);
  const hsl = {};
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + amt)));
  return `#${c.getHexString()}`;
}

/** Palmiye: hafif eğik gövde + sarkık yapraklar (tek geometri) */
export function palmGeometry() {
  const b = new MeshBuilder();
  let x = 0, y = 0;
  const segs = 6;
  for (let i = 0; i < segs; i++) {
    const bend = i * 0.18;
    b.box(x, y, 0, 0.9 - i * 0.06, 1.9, 0.9 - i * 0.06, i % 2 ? '#7a5434' : '#8d6440', { top: i === segs - 1 });
    y += 1.85; x += bend;
  }
  const leafColors = ['#1f7a4d', '#238f58', '#1b6b44'];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    // yaprak: tepeden dışarı doğru uzanır ve aşağı sarkar
    const leaf = new THREE.Matrix4().makeTranslation(x, y + 0.3, 0)
      .multiply(new THREE.Matrix4().makeRotationY(a))
      .multiply(new THREE.Matrix4().makeRotationZ(-0.45 - (i % 2) * 0.2))
      .multiply(new THREE.Matrix4().makeTranslation(2.4, 0, 0));
    b.transformedBox(leaf, 5, 0.18, 1.3, leafColors[i % 3]);
  }
  // hindistancevizleri
  b.box(x, y - 0.6, 0, 0.7, 0.7, 0.7, '#4a3020');
  return b.build();
}
