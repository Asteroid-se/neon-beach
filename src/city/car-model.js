// 80'ler tarzı alçak spor araba — tamamen kodla üretilir (dışarıdan model yok).
// Garaj tasarımı: gövde rengi, alt neon rengi, jant, spoiler, plaka.
import * as THREE from 'three';
import { MeshBuilder } from './builder.js';
import { normalizeDesign } from '../garage/design.js';

const DARK = '#1a1030';
const W = '#ffffff'; // gövde: beyaz vertex rengi × materyal rengi
const WHEEL_POS = [[-1.02, 1.45], [1.02, 1.45], [-1.02, -1.45], [1.02, -1.45]];

/** Gövde (teker ve spoiler hariç). Araba +z yönüne bakar. Uzunluk 4.6, genişlik 2. */
function addBody(b) {
  b.box(0, 0.35, 0, 2.0, 0.55, 4.6, W);              // alt gövde
  b.box(0, 0.9, 0.35, 1.9, 0.12, 2.0, W);            // kaput yüzeyi
  b.box(0, 0.9, -0.45, 1.6, 0.55, 1.7, DARK);        // kabin (koyu cam)
  b.box(0, 1.45, -0.55, 1.5, 0.08, 1.3, W);          // tavan
  for (const x of [-1.005, 1.005]) b.box(x, 0.6, 0, 0.02, 0.12, 4.2, '#ff3cac', { top: false }); // yan şerit
}

const m4 = new THREE.Matrix4();
const rotX = new THREE.Matrix4();
/** Tekerin dış yüzüne, x ekseni etrafında dönmüş ince çubuk (jant kolu) */
function spoke(b, x, z, angle, len, thick, color) {
  m4.makeTranslation(x, 0.35, z);
  rotX.makeRotationX(angle);
  m4.multiply(rotX);
  m4.multiply(new THREE.Matrix4().makeTranslation(0, len / 2, 0));
  b.transformedBox(m4, 0.03, len, thick, color);
}

const WHEELS = {
  klasik(b, x, z, out) { b.box(out, 0.2, z, 0.03, 0.3, 0.34, '#b8b8c8'); },
  yildiz(b, x, z, out) { for (let k = 0; k < 5; k++) spoke(b, out, z, (k / 5) * Math.PI * 2, 0.3, 0.1, '#e8e8f0'); },
  tel(b, x, z, out) { for (let k = 0; k < 10; k++) spoke(b, out, z, (k / 10) * Math.PI * 2, 0.3, 0.035, '#f9c80e'); },
  disk(b, x, z, out) {
    b.box(out, 0.08, z, 0.03, 0.54, 0.64, '#f4f1ea');
    b.box(out + Math.sign(out) * 0.01, 0.27, z, 0.03, 0.16, 0.18, DARK);
  },
};

const SPOILERS = {
  yok() {},
  kucuk(b) { b.box(0, 0.9, -2.2, 1.9, 0.09, 0.22, DARK); },
  kanat(b) {
    for (const x of [-0.8, 0.8]) b.box(x, 0.9, -2.1, 0.1, 0.3, 0.18, DARK);
    b.box(0, 1.2, -2.15, 2.0, 0.08, 0.4, DARK);
  },
  gt(b) {
    for (const x of [-0.7, 0.7]) b.box(x, 0.9, -2.05, 0.1, 0.62, 0.16, DARK);
    b.box(0, 1.52, -2.15, 2.25, 0.08, 0.55, DARK);
    for (const x of [-1.12, 1.12]) b.box(x, 1.36, -2.15, 0.05, 0.3, 0.6, DARK); // yan plakalar
  },
};

/** Teker + spoiler (koyu parçalar) — jant/spoiler bileşimi başına bir kez üretilir */
function partsGeometry(wheel, spoiler) {
  const b = new MeshBuilder();
  for (const [x, z] of WHEEL_POS) {
    b.box(x, 0, z, 0.3, 0.7, 0.85, '#111111');
    (WHEELS[wheel] || WHEELS.klasik)(b, x, z, x + Math.sign(x) * 0.16);
  }
  (SPOILERS[spoiler] || SPOILERS.kanat)(b);
  return b.build();
}

/** Trafikteki arabalar için tam gövde (eski görünüm) */
export function carGeometry() {
  const b = new MeshBuilder();
  addBody(b);
  SPOILERS.kanat(b);
  for (const [x, z] of WHEEL_POS) b.box(x, 0, z, 0.3, 0.7, 0.85, '#111111');
  return b.build();
}

/** Far ve stop lambaları (parlak, ışıktan etkilenmez) */
export function lightsGeometry() {
  const b = new MeshBuilder();
  for (const x of [-0.65, 0.65]) {
    b.box(x, 0.6, 2.31, 0.5, 0.18, 0.02, '#fff6d0');
    b.box(x, 0.6, -2.31, 0.6, 0.16, 0.02, '#ff2040');
  }
  return b.build();
}

let _shared;
function shared() {
  if (!_shared) {
    const b = new MeshBuilder();
    addBody(b);
    _shared = {
      body: b.build(),
      lights: lightsGeometry(),
      parts: new Map(),
      partsMat: new THREE.MeshLambertMaterial({ vertexColors: true }),
      lightsMat: new THREE.MeshBasicMaterial({ vertexColors: true }),
      plate: new THREE.PlaneGeometry(1.1, 0.3),
    };
  }
  return _shared;
}
function partsFor(wheel, spoiler) {
  const s = shared();
  const key = `${wheel}|${spoiler}`;
  if (!s.parts.has(key)) s.parts.set(key, partsGeometry(wheel, spoiler));
  return s.parts.get(key);
}

/** Plaka dokusu: 80'ler Kaliforniya havası (beyaz zemin, koyu yazı, neon çizgi) */
function drawPlate(cv, text, accent) {
  const c = cv.getContext('2d');
  c.fillStyle = '#f4f1ea';
  c.fillRect(0, 0, cv.width, cv.height);
  c.fillStyle = accent;
  c.fillRect(0, 0, cv.width, 7);
  c.strokeStyle = '#1c1430';
  c.lineWidth = 4;
  c.strokeRect(2, 2, cv.width - 4, cv.height - 4);
  c.fillStyle = '#1c1430';
  c.font = '600 40px "Chakra Petch", system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, cv.width / 2, cv.height / 2 + 4, cv.width - 16);
}

/**
 * Oyuncu/çevrimiçi üye arabası. design: garaj tasarımı (ya da eski usul sadece renk metni).
 * Dönen grupta applyDesign ile yerinde güncellenir (yeniden kurmaya gerek yok).
 */
export function makeCar(design = '#ff3cac', { glowTex, underglow = true, plate = true } = {}) {
  const s = shared();
  const g = new THREE.Group();
  const body = new THREE.Mesh(s.body, new THREE.MeshLambertMaterial({ vertexColors: true }));
  const parts = new THREE.Mesh(partsFor('klasik', 'kanat'), s.partsMat);
  const lights = new THREE.Mesh(s.lights, s.lightsMat);
  g.add(body, parts, lights);
  g.userData.body = body;
  g.userData.parts = parts;

  if (plate) {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 72;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 2;
    const mesh = new THREE.Mesh(s.plate, new THREE.MeshBasicMaterial({ map: tex }));
    mesh.position.set(0, 0.48, -2.315);
    mesh.rotation.y = Math.PI; // arkaya bakar
    body.add(mesh); // drift'te gövdeyle birlikte yatsın
    g.userData.plate = { cv, tex, mesh };
  }
  if (underglow && glowTex) {
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 7.5),
      new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.06;
    g.add(glow);
    g.userData.glow = glow;
  }
  // farların yere düşen ışığı
  if (glowTex) {
    const beam = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 9),
      new THREE.MeshBasicMaterial({ map: glowTex, color: 0xfff1c0, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(0, 0.07, 6);
    g.add(beam);
    g.userData.beam = beam;
  }
  applyDesign(g, typeof design === 'string' ? { body: design, glow: design } : design);
  g.scale.setScalar(1.25); // izometrik uzaklıkta okunaklı olsun
  return g;
}

/** Tasarımı mevcut arabaya uygula (renk, neon, jant/spoiler, plaka) */
export function applyDesign(g, design) {
  const d = normalizeDesign(design, { color: design?.body });
  const u = g.userData;
  const prev = u.design;
  u.design = d;
  u.body.material.color.set(d.body);
  // gece de rengi okunsun diye hafif kendi ışığı; garajda daha parlak
  u.body.material.emissive.set(d.body).multiplyScalar(u.showroom ? 0.42 : 0.16);
  if (!prev || prev.wheel !== d.wheel || prev.spoiler !== d.spoiler) u.parts.geometry = partsFor(d.wheel, d.spoiler);
  if (u.glow) {
    u.glow.visible = !!d.glow;
    if (d.glow) u.glow.material.color.set(d.glow);
  }
  if (u.plate && (!prev || prev.plate !== d.plate || prev.glow !== d.glow || prev.body !== d.body)) {
    drawPlate(u.plate.cv, d.plate, d.glow || d.body);
    u.plate.tex.needsUpdate = true;
  }
  return d;
}

/** Garaj aydınlatması: açıkken gövde daha parlak (ışık eklemek tüm shader'ları yeniden derletirdi) */
export function setShowroom(g, on) {
  g.userData.showroom = on;
  const d = g.userData.design;
  if (d) g.userData.body.material.emissive.set(d.body).multiplyScalar(on ? 0.42 : 0.16);
}

/** Arabaya ait (paylaşılmayan) GPU kaynaklarını bırak */
export function disposeCar(g) {
  const u = g.userData;
  u.body?.material.dispose();
  u.glow?.geometry.dispose(); u.glow?.material.dispose();
  u.beam?.geometry.dispose(); u.beam?.material.dispose();
  if (u.plate) { u.plate.tex.dispose(); u.plate.mesh.material.dispose(); }
  g.traverse((o) => { if (o.isSprite) { o.material.map?.dispose(); o.material.dispose(); } });
}
