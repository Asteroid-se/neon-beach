// Araba tasarımı: varsayılanlar ve doğrulama (sunucu yine de kendi kontrolünü yapar).
import { GARAGE } from '../config/garage.js';

const HEX = /^#[0-9a-f]{6}$/i;
const ids = (list) => list.map((x) => x.id);

/** Plaka: büyük harf (Türkçe), izinli karakterler, en fazla 9 */
export function cleanPlate(text) {
  return String(text || '')
    .toLocaleUpperCase('tr-TR')
    .replace(/\s+/g, ' ')
    .replace(/[^A-Z0-9ÇĞİÖŞÜ -]/g, '')
    .slice(0, GARAGE.plateMax);
}

/** İsimden varsayılan plaka: "Mustafa" → "MUSTAFA" ya da "NEON 86" */
export function defaultPlate(name) {
  const p = cleanPlate(name).trim();
  return p || 'NEON 86';
}

/** Eksik/bozuk tasarımı tamamla (eski üyeler, bozuk veri) */
export function normalizeDesign(d, { color = '#ff3cac', name = '' } = {}) {
  const x = d && typeof d === 'object' ? d : {};
  const body = HEX.test(x.body) ? x.body.toLowerCase() : (HEX.test(color) ? color.toLowerCase() : '#ff3cac');
  return {
    v: 1,
    body,
    glow: x.glow === null ? null : HEX.test(x.glow) ? x.glow.toLowerCase() : body,
    wheel: ids(GARAGE.wheels).includes(x.wheel) ? x.wheel : GARAGE.defaultWheel,
    spoiler: ids(GARAGE.spoilers).includes(x.spoiler) ? x.spoiler : GARAGE.defaultSpoiler,
    plate: cleanPlate(x.plate).trim() || defaultPlate(name),
    horn: ids(GARAGE.horns).includes(x.horn) ? x.horn : GARAGE.defaultHorn,
  };
}

/** İki tasarımın görünüşü aynı mı (korna hariç) */
export const sameLook = (a, b) => !!a && !!b && a.body === b.body && a.glow === b.glow
  && a.wheel === b.wheel && a.spoiler === b.spoiler && a.plate === b.plate;
