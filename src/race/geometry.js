// Pist geometrisi ve hayalet verisi. Sunucudaki doğrulama (private.race_submit_lap)
// aynı hesabı yapar: değiştirirsen ikisini birlikte değiştir.
import { RACE } from '../config/race.js';

/** Noktanın bir doğru parçasına uzaklığı */
export function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const L = dx * dx + dz * dz;
  const t = L === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

/** Noktanın pist çizgisine (kapalı çokgen) uzaklığı */
export function distToPath(path, x, z) {
  let m = Infinity;
  for (let i = 0; i < path.length; i++) {
    const a = path[i], b = path[(i + 1) % path.length];
    m = Math.min(m, segDist(x, z, a[0], a[1], b[0], b[1]));
  }
  return m;
}

export const isOffTrack = (path, x, z) => distToPath(path, x, z) > RACE.halfWidth;

const wrapAngle = (h) => Math.atan2(Math.sin(h), Math.cos(h));

/**
 * Örnekler [[x, z, h], ...] → sıkıştırılmış hayalet.
 * Konum desimetre, yön santiradyan; ilk örnekten sonra farklar yazılır.
 * f: son aralığın milisaniyesi (1-100).
 */
export function encodeGhost(samples, f) {
  const d = [];
  let px = 0, pz = 0, ph = 0;
  samples.forEach(([x, z, h], i) => {
    const qx = Math.round(x * 10), qz = Math.round(z * 10), qh = Math.round(wrapAngle(h) * 100);
    if (i === 0) d.push(qx, qz, qh);
    else d.push(qx - px, qz - pz, qh - ph);
    px = qx; pz = qz; ph = qh;
  });
  return { v: 1, f: Math.max(1, Math.min(100, Math.round(f))), d };
}

/** Hayalet → [{x, z, h}] (10 Hz) + son aralık */
export function decodeGhost(g) {
  if (!g || g.v !== 1 || !Array.isArray(g.d)) return null;
  const out = [];
  let x = 0, z = 0, h = 0;
  for (let i = 0; i + 2 < g.d.length; i += 3) {
    if (i === 0) { x = g.d[0]; z = g.d[1]; h = g.d[2]; } else { x += g.d[i]; z += g.d[i + 1]; h += g.d[i + 2]; }
    out.push({ x: x / 10, z: z / 10, h: h / 100 });
  }
  return { samples: out, f: g.f };
}

/** Hayaletin t saniyedeki konumu (ara değerli) */
export function ghostAt(ghost, t) {
  const s = ghost.samples;
  if (!s.length) return null;
  const step = 1 / RACE.sampleHz;
  const i = Math.floor(t / step);
  if (i >= s.length - 1) return s[s.length - 1];
  const a = s[i], b = s[i + 1];
  // son aralık f ms sürer
  const span = i === s.length - 2 ? (ghost.f || 100) / 1000 : step;
  const k = Math.min(1, (t - i * step) / span);
  let dh = b.h - a.h;
  dh = Math.atan2(Math.sin(dh), Math.cos(dh));
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, h: a.h + dh * k };
}

/** Süre biçimi: 1:02.34 ya da 58.12 */
export function fmtTime(ms) {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return '–';
  const t = Math.max(0, Math.round(ms / 10));
  const cs = t % 100, s = Math.floor(t / 100) % 60, m = Math.floor(t / 6000);
  const ss = String(s).padStart(m ? 2 : 1, '0');
  return `${m ? `${m}:` : ''}${ss}.${String(cs).padStart(2, '0')}`;
}
