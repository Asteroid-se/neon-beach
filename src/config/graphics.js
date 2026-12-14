// Grafik kalitesi: 'auto' | 'low' | 'high'. Otomatikte FPS düşerse düşük moda geçer.
const KEY = 'ns_graphics';

export function getGraphicsSetting() {
  const v = localStorage.getItem(KEY);
  return v === 'low' || v === 'high' ? v : 'auto';
}
export function setGraphicsSetting(v) {
  localStorage.setItem(KEY, v);
}

/** Başlangıç kalitesi: ayar + cihaz tahmini */
export function initialQuality() {
  const s = getGraphicsSetting();
  if (s !== 'auto') return s;
  const weak = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 3;
  return weak ? 'low' : 'high';
}

export const QUALITY = {
  high: { pixelRatio: 2, palms: 1, npc: 9, boats: 3, lampPools: true, antialias: true },
  low: { pixelRatio: 1, palms: 0.5, npc: 4, boats: 2, lampPools: false, antialias: false },
};

export const FPS_TARGET = 45; // otomatik modda bunun altı → düşük mod
