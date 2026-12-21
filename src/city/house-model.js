// Safehouse 3D modeli: tasarımdan (stil, kat, çatı, pencere, ekler, renkler, neon yerleri) ev üretir.
// Gövde TEK birleşik geometri (tek çizim çağrısı), neonlar ayrı ince geometri (efekt malzemede).
// Aynı biçimdeki evler geometriyi paylaşır; kimse kullanmayınca bellekten silinir.
import * as THREE from 'three';
import { MeshBuilder } from './builder.js';
import { HOUSE } from '../config/safehouse.js';
import { styleOf, shapeKey } from '../safehouse/design.js';

const H = HOUSE.floorH;
const DOOR = '#3a1d4f';
const WATER = '#2de2e6';
const DARK = '#2a2238';

// ---------- Pencere dokusu: 2×2 bölge, her bölge bir pencere stili ----------
// Her bölge 4×4 hücre; bir hücre 4 m × 3,5 m (bir kat). Dünya ölçüsü city/builder.js ile aynı.
const QUAD = { serit: [0, 0], yuvarlak: [0.5, 0], kemer: [0, 0.5], cam: [0.5, 0.5] };

let atlas = null;
export function houseWindowTextures() {
  if (atlas) return atlas;
  const S = 512, cell = S / 8;
  const day = document.createElement('canvas');
  const night = document.createElement('canvas');
  day.width = day.height = night.width = night.height = S;
  const d = day.getContext('2d');
  const n = night.getContext('2d');
  d.fillStyle = '#ffffff'; d.fillRect(0, 0, S, S);
  n.fillStyle = '#000000'; n.fillRect(0, 0, S, S);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const lit = ['#ffd27a', '#ffb3e0', '#9ef7ff', '#fff1b8'];
  const glass = '#5f6f9c';
  for (const [style, [qu, qv]] of Object.entries(QUAD)) {
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        // uv (sol-alt) → tuval (sol-üst): y ters
        const x = (qu * 8 + i) * cell;
        const y = S - (qv * 8 + j + 1) * cell;
        const on = rnd() < 0.6;
        const glow = lit[Math.floor(rnd() * lit.length)];
        const shape = (ctx, fill) => {
          ctx.fillStyle = fill;
          if (style === 'serit') {
            ctx.fillRect(x, y + cell * 0.3, cell, cell * 0.34);
          } else if (style === 'yuvarlak') {
            ctx.beginPath(); ctx.arc(x + cell / 2, y + cell * 0.48, cell * 0.2, 0, Math.PI * 2); ctx.fill();
          } else if (style === 'kemer') {
            const w = cell * 0.36, x0 = x + (cell - w) / 2, top = y + cell * 0.3;
            ctx.fillRect(x0, top + w / 2, w, cell * 0.42);
            ctx.beginPath(); ctx.arc(x0 + w / 2, top + w / 2, w / 2, Math.PI, 0); ctx.fill();
          } else {
            ctx.fillRect(x + cell * 0.04, y + cell * 0.06, cell * 0.92, cell * 0.88);
          }
        };
        shape(d, glass);
        if (style === 'cam') { // cam cephe: ince kayıtlar
          d.fillStyle = 'rgba(255,255,255,0.55)';
          d.fillRect(x + cell * 0.5 - 1, y, 2, cell);
          d.fillRect(x, y + cell * 0.5 - 1, cell, 2);
        } else {
          d.fillStyle = 'rgba(255,255,255,0.3)';
          d.fillRect(x + cell * 0.1, y + cell * 0.32, cell * 0.12, cell * 0.2);
        }
        if (on || style === 'cam') shape(n, on ? glow : '#3a2f55');
      }
    }
  }
  const mk = (cv) => {
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.generateMipmaps = false; // bölgeler arası renk taşmasın
    t.minFilter = THREE.LinearFilter;
    return t;
  };
  atlas = { map: mk(day), emissive: mk(night) };
  return atlas;
}

// ---------- Kat yerleşimi ----------
function floorRects(d, s) {
  const rects = [];
  for (let k = 0; k < d.kat; k++) {
    let w = s.w, dd = s.d, x = 0, z = 0;
    if (d.kaydir === 1) { // basamaklı: her kat biraz küçülüp geri çekilir
      w = Math.max(4, s.w - k * 1.4);
      dd = Math.max(3, s.d - k * 1.2);
      z = -(s.d - dd) / 2;
    } else if (d.kaydir === 2 && k > 0) { // kayık: katlar sağa sola kayar
      w = s.w * 0.86; dd = s.d * 0.9;
      x = (k % 2 ? 1 : -1) * Math.min(1.3, (HOUSE.plot.w - w) / 2 - 0.2);
    }
    rects.push({ x, z, w, d: dd });
  }
  return rects;
}

function build(d) {
  const s = styleOf(d.stil);
  const { ana, ikinci, vurgu } = d.renk;
  const body = new MeshBuilder();
  const neon = new MeshBuilder();
  const NW = '#ffffff'; // neon rengi malzemeden gelir
  const has = (x) => d.ekler.includes(x);
  const lit = (x) => d.neon.yer.includes(x);
  const base = d.stil === 'kulube' ? 0.9 : d.stil === 'karavan' ? 0.7 : 0;
  const rects = floorRects(d, s);
  const g = rects[0];
  const [qu, qv] = QUAD[d.pencere];
  const front = (r) => r.z + r.d / 2;

  // ---- taban ----
  if (base > 0) {
    if (d.stil === 'kulube') { // kazık ayaklar + güverte
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) body.box(g.x + sx * (g.w / 2 - 0.4), 0, g.z + sz * (g.d / 2 - 0.4), 0.4, base, 0.4, ikinci);
      body.box(g.x, base - 0.15, g.z + 0.6, g.w + 0.6, 0.15, g.d + 1.6, ikinci);
    } else { // karavan: tekerlekler ve şasi
      body.box(g.x, 0.35, g.z, g.w - 0.4, 0.35, g.d - 0.2, DARK);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) body.box(g.x + sx * (g.w / 2 - 1.6), 0, g.z + sz * (g.d / 2 - 0.05), 1.1, 0.75, 0.3, '#15101c');
    }
  } else {
    body.box(g.x, 0, g.z, g.w + 0.4, 0.25, g.d + 0.4, ikinci); // kaide
  }

  // ---- katlar ----
  rects.forEach((r, k) => {
    const y = base + k * H;
    body.box(r.x, y, r.z, r.w, H, r.d, ana, { windows: true, uvOffset: [qu, qv + (k % 4) / 8], top: true, topColor: ikinci });
    if (d.stil === 'motel' || d.stil === 'penthouse') { // kat bantları
      body.box(r.x, y + H - 0.25, r.z, r.w + 0.2, 0.25, r.d + 0.2, ikinci);
    }
    if (d.stil === 'penthouse') { // köşe ayakları
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) body.box(r.x + sx * (r.w / 2), y, r.z + sz * (r.d / 2), 0.4, H, 0.4, ikinci);
    }
    if (lit('pencere')) neon.box(r.x, y + H * 0.24, front(r) + 0.06, r.w * 0.96, 0.12, 0.08, NW);
    if (lit('kose')) for (const sx of [-1, 1]) for (const sz of [-1, 1]) neon.box(r.x + sx * (r.w / 2 + 0.04), y, r.z + sz * (r.d / 2 + 0.04), 0.14, H, 0.14, NW);
  });

  // Art Deco: ön cephede dikey kanatlar
  if (d.stil === 'deco') {
    const top = rects[rects.length - 1];
    for (const fx of [-0.3, 0, 0.3]) {
      const hgt = base + (rects.length) * H + (fx === 0 ? 1.2 : 0.4);
      if (Math.abs(fx * g.w) < top.w / 2) body.box(g.x + fx * g.w, base, front(g) + 0.15, 0.35, hgt - base, 0.3, vurgu);
    }
  }

  // ---- kapı ----
  const doorX = g.x - g.w * 0.22;
  const fz = front(g);
  body.box(doorX, base, fz + 0.05, 1.4, 2.4, 0.12, DOOR);
  if (lit('kapi')) {
    for (const sx of [-1, 1]) neon.box(doorX + sx * 0.8, base, fz + 0.12, 0.12, 2.6, 0.08, NW);
    neon.box(doorX, base + 2.55, fz + 0.12, 1.72, 0.12, 0.08, NW);
  }

  // ---- ekler ----
  if (has('garaj')) {
    const gw = Math.min(3.4, g.w * 0.36), gx = g.x + g.w / 2 - gw / 2 - 0.5;
    body.box(gx, base, fz + 0.05, gw, 2.6, 0.12, DARK);
    for (let i = 0; i < 5; i++) body.box(gx, base + 0.3 + i * 0.48, fz + 0.12, gw - 0.2, 0.08, 0.05, ikinci);
  }
  if (has('sutun')) {
    const cz = fz + 1.6;
    for (const sx of [-1, 1]) body.cylinder(doorX + sx * 1.5, base, cz, 0.22, 0.26, H - 0.3, ikinci, 8);
    body.box(doorX, base + H - 0.3, fz + 0.9, 3.8, 0.3, 2.0, vurgu);
  }
  if (has('tente')) {
    const tw = Math.min(g.w * 0.7, 7), stripes = 6;
    const m = new THREE.Matrix4();
    for (let i = 0; i < stripes; i++) {
      const sx = g.x - tw / 2 + (i + 0.5) * (tw / stripes);
      m.makeTranslation(sx, base + H * 0.78, fz + 0.65).multiply(new THREE.Matrix4().makeRotationX(0.45));
      body.transformedBox(m, tw / stripes, 0.1, 1.5, i % 2 ? ikinci : vurgu);
    }
  }
  if (has('balkon')) {
    const bf = rects.length > 1 ? 1 : 0;
    const r = rects[bf];
    const by = base + (bf ? H : 0) + 0.05, bw = Math.min(r.w * 0.6, 6), bz = front(r) + 0.7;
    body.box(r.x + r.w * 0.12, by, bz, bw, 0.2, 1.4, ikinci);
    body.box(r.x + r.w * 0.12, by + 0.2, bz + 0.68, bw, 0.9, 0.06, vurgu, { top: true });
    for (const sx of [-1, 1]) body.box(r.x + r.w * 0.12 + sx * (bw / 2 - 0.03), by + 0.2, bz, 0.06, 0.9, 1.4, vurgu);
  }
  if (has('merdiven')) { // sağ yanda dış merdiven: ikinci kata (tek katta çatıya)
    const steps = 8, sx = g.x + g.w / 2 + 0.55, rise = H / steps, run = Math.min(g.d - 0.4, 6) / steps;
    for (let i = 0; i < steps; i++) body.box(sx, base + i * rise, g.z + g.d / 2 - 0.3 - i * run, 1.0, rise, run + 0.05, ikinci);
    body.box(sx + 0.47, base, g.z, 0.06, H + 0.9, Math.min(g.d - 0.4, 6), vurgu, { top: true });
  }

  // ---- çatı ----
  const t = rects[rects.length - 1];
  const ty = base + rects.length * H;
  let roofTop = ty + 0.3;
  if (d.cati === 'teras' || d.cati === 'havuz') {
    body.box(t.x, ty, t.z, t.w + 0.3, 0.2, t.d + 0.3, ikinci);
    const pw = 0.22, ph = 0.8;
    body.box(t.x, ty + 0.2, t.z + t.d / 2, t.w + 0.3, ph, pw, ikinci);
    body.box(t.x, ty + 0.2, t.z - t.d / 2, t.w + 0.3, ph, pw, ikinci);
    body.box(t.x + t.w / 2, ty + 0.2, t.z, pw, ph, t.d + 0.3, ikinci);
    body.box(t.x - t.w / 2, ty + 0.2, t.z, pw, ph, t.d + 0.3, ikinci);
    if (d.cati === 'havuz' && t.w > 3 && t.d > 2.5) {
      body.box(t.x, ty + 0.2, t.z, t.w - 1.6, 0.25, t.d - 1.6, vurgu);
      body.box(t.x, ty + 0.25, t.z, t.w - 2.0, 0.22, t.d - 2.0, WATER);
    }
    roofTop = ty + 1;
  } else if (d.cati === 'kubbe') {
    body.box(t.x, ty, t.z, t.w + 0.3, 0.25, t.d + 0.3, ikinci);
    const r = Math.min(t.w, t.d) * 0.42;
    const rings = [[1, 0.93, 0.7], [0.93, 0.74, 0.7], [0.74, 0.42, 0.6], [0.42, 0.04, 0.5]];
    let y = ty + 0.25;
    for (const [a, b, h] of rings) { body.cylinder(t.x, y, t.z, r * b, r * a, h * r * 0.9, vurgu, 14); y += h * r * 0.9; }
    roofTop = y;
  } else if (d.cati === 'egik') {
    const hr = Math.min(t.d * 0.35, 2.6), half = t.d / 2 + 0.35, ang = Math.atan2(hr, half), len = Math.hypot(half, hr);
    for (const sz of [1, -1]) {
      const m = new THREE.Matrix4().makeTranslation(t.x, ty + hr / 2, t.z + sz * half / 2).multiply(new THREE.Matrix4().makeRotationX(sz * ang));
      body.transformedBox(m, t.w + 0.6, 0.25, len, vurgu);
    }
    // alınlıklar (üçgen uçlar)
    for (const sx of [1, -1]) {
      const x = t.x + sx * (t.w / 2);
      const a = [x, ty, t.z - t.d / 2], b = [x, ty, t.z + t.d / 2], c = [x, ty + hr, t.z];
      if (sx > 0) body.quad(b, a, c, c, [1, 0, 0], [[0, 0], [0, 0], [0, 0], [0, 0]], ana);
      else body.quad(a, b, c, c, [-1, 0, 0], [[0, 0], [0, 0], [0, 0], [0, 0]], ana);
    }
    roofTop = ty + hr;
  } else if (d.cati === 'heli') {
    body.box(t.x, ty, t.z, t.w + 0.6, 0.4, t.d + 0.6, ikinci);
    const s2 = Math.min(t.w, t.d) * 0.36;
    body.box(t.x - s2 / 2, ty + 0.4, t.z, 0.35, 0.04, s2 * 1.2, vurgu);
    body.box(t.x + s2 / 2, ty + 0.4, t.z, 0.35, 0.04, s2 * 1.2, vurgu);
    body.box(t.x, ty + 0.4, t.z, s2, 0.04, 0.35, vurgu);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) neon.box(t.x + sx * (t.w / 2), ty + 0.4, t.z + sz * (t.d / 2), 0.3, 0.3, 0.3, NW);
    roofTop = ty + 0.5;
  }
  if (d.stil === 'loft' && d.cati !== 'heli') body.box(t.x + t.w / 2 - 0.8, ty, t.z - t.d / 2 + 0.8, 0.8, 2.2, 0.8, DARK); // baca
  if (lit('cati')) {
    const ry = d.cati === 'egik' ? ty - 0.05 : ty + (d.cati === 'heli' ? 0.4 : 0.2);
    const e = (d.cati === 'heli' ? 0.3 : 0.15);
    neon.box(t.x, ry, t.z + t.d / 2 + e, t.w + e * 2, 0.16, 0.12, NW);
    neon.box(t.x, ry, t.z - t.d / 2 - e, t.w + e * 2, 0.16, 0.12, NW);
    neon.box(t.x + t.w / 2 + e, ry, t.z, 0.12, 0.16, t.d + e * 2, NW);
    neon.box(t.x - t.w / 2 - e, ry, t.z, 0.12, 0.16, t.d + e * 2, NW);
  }

  return {
    body: body.build(),
    neon: neon.empty ? null : neon.build(),
    height: roofTop,
  };
}

// ---------- Paylaşılan önbellek ----------
const cache = new Map(); // key → { geo, refs }

/** Tasarımın geometrisini al (aynı biçim tekrar üretilmez). İşin bitince releaseHouse(key). */
export function acquireHouse(design) {
  const key = shapeKey(design);
  let c = cache.get(key);
  if (!c) { c = { geo: build(design), refs: 0 }; cache.set(key, c); }
  c.refs++;
  return { key, ...c.geo };
}

export function releaseHouse(key) {
  const c = cache.get(key);
  if (!c) return;
  c.refs--;
  if (c.refs <= 0) {
    c.geo.body.dispose();
    c.geo.neon?.dispose();
    cache.delete(key);
  }
}

// ---------- Neon efekti ----------
const tmp = new THREE.Color();
/** Neon malzemesinin rengi: efekt + gün döngüsü. still=true → düşük grafikte efekt yok. */
export function neonColor(out, hex, effect, t, envNeon, still, phase = 0) {
  out.set(hex);
  let k = 1;
  if (!still) {
    if (effect === 'nabiz') k = 0.55 + 0.45 * Math.sin(t * 3 + phase);
    else if (effect === 'yanip') k = Math.sin(t * 5 + phase) > -0.2 ? 1 : 0.12;
    else if (effect === 'gokkusagi') { tmp.setHSL(((t * 0.12 + phase) % 1 + 1) % 1, 1, 0.55); out.copy(tmp); }
  }
  return out.multiplyScalar((0.35 + envNeon * 0.65) * k);
}
