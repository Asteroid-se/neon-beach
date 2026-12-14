// Türkiye saatine göre gün döngüsü: gündüz pastel, akşam gün batımı, gece neon.
import * as THREE from 'three';

const NIGHT = {
  fog: '#24103f', hemiSky: '#6a4cff', hemiGround: '#1a0b2e', hemi: 0.75, sun: '#8a7dff', sunI: 0.45,
  windows: 1.0, neon: 1.0, water: '#1b0f4a', lamps: 1, fogNear: 140, fogFar: 430,
};
const SUNSET = {
  fog: '#ff8f8f', hemiSky: '#ffb38a', hemiGround: '#5a2a6a', hemi: 0.95, sun: '#ff9a5a', sunI: 1.0,
  windows: 0.55, neon: 0.85, water: '#ff6f9c', lamps: 0.6, fogNear: 150, fogFar: 470,
};
const DAY = {
  fog: '#c9ecf7', hemiSky: '#dff4ff', hemiGround: '#ffd8c8', hemi: 1.05, sun: '#fff3e0', sunI: 1.1,
  windows: 0.05, neon: 0.4, water: '#3fd0d4', lamps: 0, fogNear: 180, fogFar: 560,
};
const DAWN = { ...SUNSET, fog: '#f7a6c8', water: '#e58ac0', sun: '#ffc08a' };

// [saat, ayar]
const KEYS = [
  [0, NIGHT], [5.3, NIGHT], [6.5, DAWN], [8, DAY], [17, DAY], [18.6, SUNSET], [20.2, NIGHT], [24, NIGHT],
];

/** Türkiye saati (ondalıklı). ?saat=21 ile test için zorlanabilir. */
export function istanbulHour(date = new Date()) {
  const forced = new URLSearchParams(location.search).get('saat');
  if (forced !== null && !Number.isNaN(Number(forced))) return Number(forced) % 24;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const h = Number(parts.find((p) => p.type === 'hour').value);
  const m = Number(parts.find((p) => p.type === 'minute').value);
  return h + m / 60;
}

const ca = new THREE.Color(), cb = new THREE.Color();
function mixColor(a, b, t, out) {
  ca.set(a); cb.set(b);
  return out.copy(ca).lerp(cb, t);
}

/** Saat → ortam ayarları (renkler THREE.Color) */
export function environmentAt(hour) {
  let i = 0;
  while (i < KEYS.length - 2 && hour >= KEYS[i + 1][0]) i++;
  const [h0, a] = KEYS[i];
  const [h1, b] = KEYS[i + 1];
  const t = Math.min(1, Math.max(0, (hour - h0) / (h1 - h0)));
  const s = t * t * (3 - 2 * t);
  const num = (k) => a[k] + (b[k] - a[k]) * s;
  return {
    fog: mixColor(a.fog, b.fog, s, new THREE.Color()),
    hemiSky: mixColor(a.hemiSky, b.hemiSky, s, new THREE.Color()),
    hemiGround: mixColor(a.hemiGround, b.hemiGround, s, new THREE.Color()),
    sun: mixColor(a.sun, b.sun, s, new THREE.Color()),
    water: mixColor(a.water, b.water, s, new THREE.Color()),
    hemi: num('hemi'), sunI: num('sunI'), windows: num('windows'), neon: num('neon'), lamps: num('lamps'),
    fogNear: num('fogNear'), fogFar: num('fogFar'),
    isNight: hour < 6 || hour > 19.5,
  };
}
