// Grafik kalitesi: 'auto' | 'low' | 'medium' | 'high'.
// Otomatikte önce çözünürlük kısılır (dinamik çözünürlük), yetmezse bir alt kademeye inilir.
const KEY = 'ns_graphics';
const TIERS = ['low', 'medium', 'high'];

export function getGraphicsSetting() {
  const v = localStorage.getItem(KEY);
  return TIERS.includes(v) ? v : 'auto';
}
export function setGraphicsSetting(v) {
  localStorage.setItem(KEY, v);
}

/** Başlangıç kalitesi: ayar + cihaz tahmini */
export function initialQuality() {
  const s = getGraphicsSetting();
  if (s !== 'auto') return s;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  const touch = window.matchMedia?.('(pointer: coarse)').matches;
  if (cores <= 4 || mem <= 3) return 'low';
  // Telefon/tablet: neredeyse hepsi 8 çekirdekli; ekran çok yoğun olduğu için Orta başla
  return touch ? 'medium' : 'high';
}

/** Bir alt kademe (en düşükteyse aynısı) */
export const lowerTier = (q) => TIERS[Math.max(0, TIERS.indexOf(q) - 1)];

export const QUALITY = {
  // pixelRatio: en yüksek piksel oranı · minRatio: dinamik çözünürlüğün inebileceği en düşük
  // blur: arayüzde arka plan bulanıklığı · groundSize: zemin dokusu (piksel)
  high: { pixelRatio: 2, minRatio: 1.25, palms: 1, npc: 9, boats: 3, lampPools: true, antialias: true, blur: true, groundSize: 2048, label: 'Yüksek' },
  medium: { pixelRatio: 1.5, minRatio: 1, palms: 0.75, npc: 6, boats: 2, lampPools: true, antialias: false, blur: false, groundSize: 2048, label: 'Orta' },
  low: { pixelRatio: 1, minRatio: 0.75, palms: 0.5, npc: 4, boats: 2, lampPools: false, antialias: false, blur: false, groundSize: 1024, label: 'Düşük' },
};

export const FPS_TARGET = 45; // ortalama bunun altı → çözünürlük kısılır
export const DYN_RES = {
  window: 1,        // saniye: her ölçüm penceresi
  down: 50,         // bu FPS'in altı → bir adım kıs
  up: 57,           // bu FPS'in üstü (art arda upWindows kez) → bir adım aç
  upWindows: 4,
  step: 0.125,      // piksel oranı adımı
  tierDownWindows: 4, // en düşük çözünürlükte bu kadar pencere FPS_TARGET altı → alt kademe (sadece otomatik)
};
