// Kodla çizilen dokular (canvas). Dışarıdan resim dosyası yok.
import * as THREE from 'three';
import { BOUNDS, ROADS, PLOTS, BEACH_X, SHORE_X, CANAL, BRIDGE, rng } from './map.js';

export const MAP_SIZE = 2048;
const W = BOUNDS.maxX - BOUNDS.minX;
const H = BOUNDS.maxZ - BOUNDS.minZ;
export const toPx = (x) => ((x - BOUNDS.minX) / W) * MAP_SIZE;
export const toPy = (z) => ((z - BOUNDS.minZ) / H) * MAP_SIZE;
const sx = MAP_SIZE / W;
const sy = MAP_SIZE / H;

function rect(g, x1, z1, x2, z2) {
  g.fillRect(toPx(x1), toPy(z1), (x2 - x1) * sx, (z2 - z1) * sy);
}

/** Yollar, kaldırımlar, kumsal, çimen, otopark — tek büyük zemin dokusu */
export function drawGroundMap() {
  const c = document.createElement('canvas');
  c.width = c.height = MAP_SIZE;
  const g = c.getContext('2d');

  // Kara (kaldırım/beton)
  g.fillStyle = '#4b3a5e';
  rect(g, BOUNDS.minX, BOUNDS.minZ, SHORE_X, BOUNDS.maxZ);
  // Kaldırım dokusu: hafif karolar
  g.strokeStyle = 'rgba(255,255,255,0.035)';
  g.lineWidth = 1;
  for (let x = BOUNDS.minX; x < SHORE_X; x += 4) { g.beginPath(); g.moveTo(toPx(x), 0); g.lineTo(toPx(x), MAP_SIZE); g.stroke(); }
  for (let z = BOUNDS.minZ; z < BOUNDS.maxZ; z += 4) { g.beginPath(); g.moveTo(0, toPy(z)); g.lineTo(toPx(SHORE_X), toPy(z)); g.stroke(); }

  // Kumsal
  const sand = g.createLinearGradient(toPx(BEACH_X), 0, toPx(SHORE_X), 0);
  sand.addColorStop(0, '#f6d5a8');
  sand.addColorStop(0.8, '#efc08e');
  sand.addColorStop(1, '#d9a57a');
  g.fillStyle = sand;
  rect(g, BEACH_X, BOUNDS.minZ, SHORE_X, BOUNDS.maxZ);

  // Ada (kanalın güneyi): park + kum
  g.fillStyle = '#3d7d5c';
  rect(g, BOUNDS.minX, CANAL.z2, BEACH_X, BOUNDS.maxZ);

  // Kanal kenarındaki gezinti yolu (pembe karo)
  g.fillStyle = '#b4648f';
  rect(g, BOUNDS.minX, 151, SHORE_X, CANAL.z1);

  // Parseller: çimen + havuz
  const r = rng(7);
  for (const p of PLOTS) {
    g.fillStyle = '#3f8a5f';
    rect(g, p.x - 13, p.z - 12, p.x + 13, p.z + 12);
    if (r() > 0.45) {
      g.fillStyle = '#39e0e8';
      const px = p.x + 8, pz = p.z + (p.z < 80 ? -8 : 8);
      rect(g, px - 3, pz - 2.5, px + 3, pz + 2.5);
    }
  }
  // Motel havuzu
  g.fillStyle = '#39e0e8';
  rect(g, 70, -75, 92, -62);
  // Diner otoparkı
  g.fillStyle = '#2d2438';
  rect(g, -32, -9, 44, 20);
  g.strokeStyle = 'rgba(255,255,255,0.7)';
  g.lineWidth = 2;
  for (let x = -30; x < 42; x += 5) { g.beginPath(); g.moveTo(toPx(x), toPy(10)); g.lineTo(toPx(x), toPy(20)); g.stroke(); }
  // Benzinlik betonu
  g.fillStyle = '#5d5068';
  rect(g, 58, -9, 117, 72);

  // Yollar
  g.fillStyle = '#211a2b';
  for (const rd of ROADS) rect(g, rd.x1, rd.z1, rd.x2, rd.z2);
  // Kaldırım kenarı (bordür)
  g.strokeStyle = 'rgba(255, 200, 230, 0.25)';
  g.lineWidth = 2;
  for (const rd of ROADS) g.strokeRect(toPx(rd.x1), toPy(rd.z1), (rd.x2 - rd.x1) * sx, (rd.z2 - rd.z1) * sy);

  // Kavşakları bul (şerit çizgileri burada kesilsin)
  const crossings = [];
  for (const a of ROADS) for (const b of ROADS) {
    if (a.dir === 'ns' && b.dir === 'ew' && a.c > b.x1 && a.c < b.x2 && b.c > a.z1 && b.c < a.z2) {
      crossings.push({ x1: a.x1 - 1, x2: a.x2 + 1, z1: b.z1 - 1, z2: b.z2 + 1 });
    }
  }
  const inCrossing = (x, z) => crossings.some((k) => x > k.x1 && x < k.x2 && z > k.z1 && z < k.z2);

  // Orta şerit çizgileri
  for (const rd of ROADS) {
    const boulevard = rd.w >= 18;
    if (boulevard) {
      // Bulvar: ortada palmiyeli refüj
      g.fillStyle = '#3f8a5f';
      rect(g, rd.x1, rd.c - 1.4, rd.x2, rd.c + 1.4);
    }
    const len = rd.dir === 'ns' ? rd.z2 - rd.z1 : rd.x2 - rd.x1;
    for (let t = 0; t < len; t += 6) {
      const x = rd.dir === 'ns' ? rd.c : rd.x1 + t;
      const z = rd.dir === 'ns' ? rd.z1 + t : rd.c;
      if (inCrossing(x, z)) continue;
      if (!boulevard) {
        g.fillStyle = '#f9c80e';
        if (rd.dir === 'ns') rect(g, x - 0.2, z, x + 0.2, z + 3);
        else rect(g, x, z - 0.2, x + 3, z + 0.2);
      } else {
        g.fillStyle = 'rgba(255,255,255,0.75)';
        rect(g, x, rd.c - 4.6, x + 3, rd.c - 4.3);
        rect(g, x, rd.c + 4.3, x + 3, rd.c + 4.6);
      }
    }
  }
  // Yaya geçitleri
  g.fillStyle = 'rgba(255,255,255,0.8)';
  for (const k of crossings) {
    for (let x = k.x1 + 1; x < k.x2 - 1; x += 1.4) {
      rect(g, x, k.z1 - 2.6, x + 0.7, k.z1 - 0.4);
      rect(g, x, k.z2 + 0.4, x + 0.7, k.z2 + 2.6);
    }
  }
  // Kanal ve deniz: şeffaf (alttan su görünsün)
  g.clearRect(toPx(BOUNDS.minX), toPy(CANAL.z1), (SHORE_X - BOUNDS.minX) * sx, (CANAL.z2 - CANAL.z1) * sy);
  g.clearRect(toPx(SHORE_X), 0, MAP_SIZE, MAP_SIZE);
  // Köprü altı da su (köprü ayrı bir nesne)
  void BRIDGE;
  return c;
}

/** Pencere dokuları: gündüz (duvar+cam) ve gece (yanan pencereler) */
export function windowTextures() {
  const N = 8, S = 256, cell = S / N;
  const day = document.createElement('canvas');
  const night = document.createElement('canvas');
  day.width = day.height = night.width = night.height = S;
  const d = day.getContext('2d');
  const n = night.getContext('2d');
  d.fillStyle = '#ffffff';
  d.fillRect(0, 0, S, S);
  n.fillStyle = '#000000';
  n.fillRect(0, 0, S, S);
  const r = rng(42);
  const lit = ['#ffd27a', '#ffb3e0', '#9ef7ff', '#fff1b8', '#ffd27a'];
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const x = i * cell + cell * 0.2, y = j * cell + cell * 0.22, w = cell * 0.6, h = cell * 0.5;
      d.fillStyle = '#6d7fa8';
      d.fillRect(x, y, w, h);
      d.fillStyle = 'rgba(255,255,255,0.35)';
      d.fillRect(x, y, w * 0.35, h);
      if (r() < 0.55) {
        n.fillStyle = lit[Math.floor(r() * lit.length)];
        n.fillRect(x, y, w, h);
      }
    }
  }
  const mk = (cv, srgb) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 4;
    return t;
  };
  return { map: mk(day, true), emissive: mk(night, true) };
}

/** Neon yazı (tabelalar). Arka plan şeffaf, parlayan harfler. */
export function neonTextCanvas(text, color, { width = 512, height = 128, font = 'Righteous', frame = false } = {}) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const g = c.getContext('2d');
  if (frame) {
    g.fillStyle = 'rgba(10,3,20,0.85)';
    roundRect(g, 4, 4, width - 8, height - 8, 18);
    g.fill();
    g.strokeStyle = color;
    g.lineWidth = 6;
    g.shadowColor = color;
    g.shadowBlur = 18;
    roundRect(g, 8, 8, width - 16, height - 16, 16);
    g.stroke();
  }
  let size = height * 0.62;
  g.font = `${size}px "${font}", sans-serif`;
  while (g.measureText(text).width > width * 0.86 && size > 10) {
    size -= 2;
    g.font = `${size}px "${font}", sans-serif`;
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = color;
  g.shadowBlur = height * 0.18;
  g.fillStyle = color;
  g.fillText(text, width / 2, height / 2 + size * 0.04);
  g.shadowBlur = height * 0.06;
  g.fillStyle = '#ffffff';
  g.globalAlpha = 0.85;
  g.fillText(text, width / 2, height / 2 + size * 0.04);
  return c;
}

export function canvasTexture(cv) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Wanted yıldızları (1-5) */
export function starsCanvas(count) {
  const c = document.createElement('canvas');
  c.width = 320; c.height = 72;
  const g = c.getContext('2d');
  const R = 26, r = 11;
  for (let i = 0; i < 5; i++) {
    const cx = 32 + i * 64, cy = 36;
    g.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const rr = k % 2 ? r : R;
      g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    g.closePath();
    const on = i < count;
    g.fillStyle = on ? '#f9c80e' : 'rgba(255,255,255,0.12)';
    g.shadowColor = on ? '#ffb300' : 'transparent';
    g.shadowBlur = on ? 14 : 0;
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = on ? '#fff3b0' : 'rgba(255,255,255,0.25)';
    g.stroke();
  }
  return c;
}

/** Deniz dalga dokusu (kayan çizgiler) */
export function waveTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 256, 256);
  const r = rng(3);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(150,170,255,${0.15 + r() * 0.25})`;
    const y = r() * 256, x = r() * 256, w = 20 + r() * 60;
    g.fillRect(x, y, w, 2);
    g.fillRect(x - 256, y, w, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Yumuşak ışık lekesi (sokak lambası halkası, far ışığı) */
export function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.4, 'rgba(255,255,255,0.45)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Arabanın üstündeki isim etiketi */
export function labelCanvas(text, color) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.font = '30px "Righteous", sans-serif';
  const w = Math.min(240, g.measureText(text).width + 28);
  g.fillStyle = 'rgba(15,5,30,0.8)';
  roundRect(g, (256 - w) / 2, 10, w, 44, 22);
  g.fill();
  g.strokeStyle = color;
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 33);
  return c;
}

/** İşaret ikonu (emoji + daire) */
export function iconCanvas(emoji, color) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.beginPath();
  g.arc(64, 64, 52, 0, Math.PI * 2);
  g.fillStyle = 'rgba(15,5,30,0.85)';
  g.fill();
  g.lineWidth = 7;
  g.strokeStyle = color;
  g.shadowColor = color;
  g.shadowBlur = 14;
  g.stroke();
  g.shadowBlur = 0;
  g.font = '60px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(emoji, 64, 70);
  return c;
}
