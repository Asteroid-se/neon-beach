// Safehouse tasarımı: varsayılan, doğrulama (sunucunun aynısı), şablon uygulama, rastgele ev.
import { HOUSE_STYLES, HOUSE_ROOFS, HOUSE_WINDOWS, HOUSE_EXTRAS, NEON_PLACES, NEON_EFFECTS, HOUSE_PALETTES, HOUSE } from '../config/safehouse.js';

const HEX = /^#[0-9a-f]{6}$/i;
const ids = (list) => list.map((x) => x.id);
const STYLE_IDS = ids(HOUSE_STYLES);
const ROOF_IDS = ids(HOUSE_ROOFS);
const WINDOW_IDS = ids(HOUSE_WINDOWS);
const EXTRA_IDS = ids(HOUSE_EXTRAS);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export const styleOf = (id) => HOUSE_STYLES.find((s) => s.id === id) || HOUSE_STYLES[0];

/** Eski satırdan (tasarımı olmayan) varsayılan ev: sunucudaki safehouse_default_design ile aynı */
export function defaultHouse(row = {}) {
  const color = HEX.test(row.building_color || '') ? row.building_color.toLowerCase() : '#ff3cac';
  const sign = HEX.test(row.sign_color || '') ? row.sign_color.toLowerCase() : '#2de2e6';
  return {
    v: 1, stil: 'deco', kat: 2, kaydir: 0, cati: 'teras', pencere: 'serit', ekler: ['balkon'],
    renk: { ana: color, ikinci: '#f4f1ea', vurgu: sign },
    neon: { yer: ['cati'], renk: sign, efekt: 'sabit' },
    bahce: [], ic: [],
  };
}

const intIn = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const setOk = (arr, allowed, max) => Array.isArray(arr) && arr.length <= max
  && arr.every((x) => typeof x === 'string' && allowed.includes(x)) && new Set(arr).size === arr.length;

/** Sunucunun kabul edeceği biçimde mi? (Sunucu yine kendisi kontrol eder.) */
export function validHouse(d) {
  if (!d || typeof d !== 'object') return false;
  const r = d.renk, n = d.neon;
  return d.v === 1 && STYLE_IDS.includes(d.stil) && intIn(d.kat, 1, HOUSE.maxFloors) && intIn(d.kaydir, 0, 2)
    && ROOF_IDS.includes(d.cati) && WINDOW_IDS.includes(d.pencere) && setOk(d.ekler, EXTRA_IDS, HOUSE.maxExtras)
    && r && HEX.test(r.ana) && HEX.test(r.ikinci) && HEX.test(r.vurgu)
    && n && setOk(n.yer, NEON_PLACES, NEON_PLACES.length) && HEX.test(n.renk) && NEON_EFFECTS.includes(n.efekt)
    && Array.isArray(d.bahce) && Array.isArray(d.ic);
}

/** Veritabanı satırından güvenli tasarım: bozuksa ya da boşsa varsayılan */
export function houseOf(row) {
  const d = row?.design;
  if (d && validHouse(d)) return cloneHouse(d);
  return defaultHouse(row);
}

export function cloneHouse(d) {
  return {
    v: 1, stil: d.stil, kat: d.kat, kaydir: d.kaydir, cati: d.cati, pencere: d.pencere, ekler: [...d.ekler],
    renk: { ...d.renk }, neon: { yer: [...d.neon.yer], renk: d.neon.renk, efekt: d.neon.efekt },
    bahce: (d.bahce || []).map((x) => ({ ...x })), ic: (d.ic || []).map((x) => ({ ...x })),
  };
}

/** Şablon seç: yapıyı şablonun başlangıcına getirir, renk ve neon senin kalır */
export function applyStyle(d, stil) {
  const s = styleOf(stil);
  return { ...cloneHouse(d), stil: s.id, ...s.start, ekler: [...s.start.ekler] };
}

export function applyPalette(d, palette) {
  const n = cloneHouse(d);
  n.renk = { ana: palette.ana, ikinci: palette.ikinci, vurgu: palette.vurgu };
  n.neon.renk = palette.neon;
  return n;
}

/** Rastgele ev: kilitli parçalar hariç her şey zar atar */
export function randomHouse(d) {
  const open = (list) => list.filter((x) => !x.unlock).map((x) => x.id);
  const s = styleOf(pick(open(HOUSE_STYLES)));
  const p = pick(HOUSE_PALETTES);
  const extras = open(HOUSE_EXTRAS).filter(() => Math.random() < 0.4);
  const places = NEON_PLACES.filter(() => Math.random() < 0.5);
  return {
    ...cloneHouse(d),
    stil: s.id,
    kat: 1 + Math.floor(Math.random() * HOUSE.maxFloors),
    kaydir: Math.floor(Math.random() * 3),
    cati: pick(open(HOUSE_ROOFS)),
    pencere: pick(open(HOUSE_WINDOWS)),
    ekler: extras,
    renk: { ana: p.ana, ikinci: p.ikinci, vurgu: p.vurgu },
    neon: { yer: places.length ? places : ['cati'], renk: p.neon, efekt: pick(NEON_EFFECTS) },
  };
}

/** Geometriyi etkileyen her şey (önbellek anahtarı). Neon rengi ve efekti hariç: onlar malzemede. */
export function shapeKey(d) {
  return [d.stil, d.kat, d.kaydir, d.cati, d.pencere, [...d.ekler].sort().join('+'), d.renk.ana, d.renk.ikinci, d.renk.vurgu, [...d.neon.yer].sort().join('+')].join('|');
}

export const sameHouse = (a, b) => JSON.stringify(a) === JSON.stringify(b);
