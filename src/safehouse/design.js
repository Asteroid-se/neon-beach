// Safehouse tasarımı: varsayılan, doğrulama (sunucunun aynısı), şablon uygulama, rastgele ev.
import { HOUSE_STYLES, HOUSE_ROOFS, HOUSE_WINDOWS, HOUSE_EXTRAS, NEON_PLACES, NEON_EFFECTS, HOUSE_PALETTES, HOUSE, GARDEN_ITEMS, GARDEN, ROOM_ITEMS, ROOM } from '../config/safehouse.js';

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

/** Şablon seç: yapıyı şablonun başlangıcına getirir, renk, neon ve bahçe senin kalır
 * (yeni evin ayak izine giren bahçe objeleri kalkar) */
export function applyStyle(d, stil) {
  const s = styleOf(stil);
  const n = { ...cloneHouse(d), stil: s.id, ...s.start, ekler: [...s.start.ekler] };
  n.bahce = cleanGarden(n);
  return n;
}

// ---------- Bahçe ----------
export const gardenItem = (t) => GARDEN_ITEMS.find((i) => i.id === t);

/** Objenin hücre ölçüsü (dönüşe göre) */
export function footprint(o) {
  const it = gardenItem(o.t);
  return o.r % 2 ? { w: it.d, d: it.w } : { w: it.w, d: it.d };
}

/** Evin bahçeye kapattığı alan (sunucudaki private.safehouse_garden ile aynı) */
export function houseBlock(stil) {
  const s = styleOf(stil), m = GARDEN.margin;
  return { x1: -s.w / 2 - m.side, x2: s.w / 2 + m.stairs, z1: GARDEN.z1, z2: s.d / 2 + m.front };
}

/** o, tasarımdaki diğer objelerle (skip hariç) ve evle çakışmadan ızgaraya sığıyor mu? */
export function fits(d, o, skip = -1) {
  const f = footprint(o);
  if (!Number.isInteger(o.x) || !Number.isInteger(o.z)) return false;
  if (o.x < GARDEN.x1 || o.z < GARDEN.z1 || o.x + f.w > GARDEN.x2 || o.z + f.d > GARDEN.z2) return false;
  const h = houseBlock(d.stil);
  if (o.x < h.x2 && o.x + f.w > h.x1 && o.z < h.z2) return false;
  return d.bahce.every((b, i) => {
    if (i === skip) return true;
    const g = footprint(b);
    return o.x + f.w <= b.x || b.x + g.w <= o.x || o.z + f.d <= b.z || b.z + g.d <= o.z;
  });
}

/**
 * Kurallara uyan objeleri sırayla tutar (sunucu reddetmesin):
 * bilinmeyen tür, taşan/çakışan obje, fazla poster, (photos verilmişse) silinmiş fotoğraflı poster atılır.
 */
export function cleanGarden(d, photos = null) {
  const kept = [];
  const probe = { ...d, bahce: kept };
  for (const o of d.bahce || []) {
    const it = gardenItem(o?.t);
    if (!it || !intIn(o.r, 0, 3) || kept.length >= GARDEN.max) continue;
    if (it.max && kept.filter((k) => k.t === o.t).length >= it.max) continue;
    if (o.t === 'poster' && (typeof o.foto !== 'string' || (photos && !photos.includes(o.foto)))) continue;
    if (!fits(probe, o)) continue;
    kept.push(o.t === 'poster' ? { t: o.t, x: o.x, z: o.z, r: o.r, foto: o.foto } : { t: o.t, x: o.x, z: o.z, r: o.r });
  }
  return kept;
}

/** Yeni obje için boş yer: yola yakın ve ortaya yakın olan önce */
export function findSpot(d, t, r = 0) {
  const f = footprint({ t, r });
  const xs = [];
  for (let x = GARDEN.x1; x + f.w <= GARDEN.x2; x++) xs.push(x);
  xs.sort((a, b) => Math.abs(a + f.w / 2) - Math.abs(b + f.w / 2));
  for (let z = GARDEN.z2 - f.d; z >= GARDEN.z1; z--) {
    for (const x of xs) if (fits(d, { t, x, z, r })) return { x, z };
  }
  return null;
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
  const n = {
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
  n.bahce = cleanGarden(n);
  return n;
}

/** Geometriyi etkileyen her şey (önbellek anahtarı). Neon rengi ve efekti hariç: onlar malzemede. */
export function shapeKey(d) {
  return [d.stil, d.kat, d.kaydir, d.cati, d.pencere, [...d.ekler].sort().join('+'), d.renk.ana, d.renk.ikinci, d.renk.vurgu, [...d.neon.yer].sort().join('+')].join('|');
}

export const sameHouse = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- İç mekân ----------
export const roomItem = (t) => ROOM_ITEMS.find((i) => i.id === t);

/** Yer eşyası ölçüsü (dönüşe göre) */
export function roomFootprint(o) {
  const it = roomItem(o.t);
  if (it.wall) return { len: it.len };
  return o.r % 2 ? { w: it.d, d: it.w } : { w: it.w, d: it.d };
}

/** Odaya sığıyor ve aynı katmandakilerle çakışmıyor mu? (sunucudaki kuralların aynısı) */
export function roomFits(d, o, skip = -1) {
  const it = roomItem(o.t);
  if (!it || !Number.isInteger(o.x) || !Number.isInteger(o.z) || !intIn(o.r, 0, 3)) return false;
  if (o.x < 0 || o.z < 0 || o.x > ROOM.w - 1 || o.z > ROOM.d - 1) return false;
  if (it.wall) {
    if (o.r === 0 ? (o.z !== 0 || o.x + it.len > ROOM.w) : o.r === 1 ? (o.x !== 0 || o.z + it.len > ROOM.d) : true) return false;
    const a1 = o.r === 0 ? o.x : o.z, a2 = a1 + it.len;
    return d.ic.every((b, i) => {
      const bt = roomItem(b.t);
      if (i === skip || !bt?.wall || b.r !== o.r) return true;
      const b1 = b.r === 0 ? b.x : b.z;
      return a2 <= b1 || b1 + bt.len <= a1;
    });
  }
  const f = roomFootprint(o);
  if (o.x + f.w > ROOM.w || o.z + f.d > ROOM.d) return false;
  return d.ic.every((b, i) => {
    const bt = roomItem(b.t);
    if (i === skip || !bt || bt.wall || !!bt.rug !== !!it.rug) return true;
    const g = roomFootprint(b);
    return o.x + f.w <= b.x || b.x + g.w <= o.x || o.z + f.d <= b.z || b.z + g.d <= o.z;
  });
}

/** Kurallara uyan eşyaları sırayla tutar (bilinmeyen, taşan, çakışan, fazla, silinmiş fotoğraflı olan atılır) */
export function cleanRoom(d, photos = null) {
  const kept = [];
  const probe = { ...d, ic: kept };
  for (const o of d.ic || []) {
    const it = roomItem(o?.t);
    if (!it || kept.length >= ROOM.max) continue;
    if (it.max && kept.filter((k) => k.t === o.t).length >= it.max) continue;
    if (o.t === 'foto' && (typeof o.foto !== 'string' || (photos && !photos.includes(o.foto)))) continue;
    if (!roomFits(probe, o)) continue;
    kept.push(o.t === 'foto' ? { t: o.t, x: o.x, z: o.z, r: o.r, foto: o.foto } : { t: o.t, x: o.x, z: o.z, r: o.r });
  }
  return kept;
}

/** Yeni eşya için boş yer: duvar eşyası önce arka duvar; yer eşyası önce duvar dibi */
export function roomSpot(d, t) {
  const it = roomItem(t);
  if (it.wall) {
    for (let x = 0; x + it.len <= ROOM.w; x++) if (roomFits(d, { t, x, z: 0, r: 0 })) return { x, z: 0, r: 0 };
    for (let z = 0; z + it.len <= ROOM.d; z++) if (roomFits(d, { t, x: 0, z, r: 1 })) return { x: 0, z, r: 1 };
    return null;
  }
  for (const r of [0, 1]) {
    for (let z = 0; z < ROOM.d; z++) {
      for (let x = 0; x < ROOM.w; x++) if (roomFits(d, { t, x, z, r })) return { x, z, r };
    }
  }
  return null;
}
