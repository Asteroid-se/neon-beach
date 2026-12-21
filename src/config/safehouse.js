// ============================================================
// SAFEHOUSE TASARIMCISI — parça listeleri ve sınırlar.
// DİKKAT: kimlikler (id) sunucudaki private.safehouse_save ile aynı olmalı
// (supabase/migrations/20261221100000_asama7a_safehouse_tasarim.sql). Yeni kimlik = yeni migration.
// Renkler ve paletler serbest (sunucu her #rrggbb rengini kabul eder).
// `unlock`: Aşama 8'de aura ile açılacak parçalar için. null = herkese açık.
// ============================================================

// Stil şablonları: taban ölçüsü (m) + şablonun başlangıç seçimleri. Şablon sadece başlangıç.
export const HOUSE_STYLES = [
  { id: 'deco', w: 10, d: 8, unlock: null, start: { kat: 2, kaydir: 1, cati: 'teras', pencere: 'serit', ekler: ['balkon', 'sutun'] } },
  { id: 'motel', w: 10, d: 6, unlock: null, start: { kat: 1, kaydir: 0, cati: 'egik', pencere: 'serit', ekler: ['tente'] } },
  { id: 'penthouse', w: 7, d: 7, unlock: null, start: { kat: 4, kaydir: 1, cati: 'heli', pencere: 'cam', ekler: ['balkon'] } },
  { id: 'kulube', w: 7, d: 6, unlock: null, start: { kat: 1, kaydir: 0, cati: 'egik', pencere: 'yuvarlak', ekler: ['tente', 'merdiven'] } },
  { id: 'loft', w: 9, d: 8, unlock: null, start: { kat: 2, kaydir: 0, cati: 'havuz', pencere: 'cam', ekler: ['garaj', 'merdiven'] } },
  { id: 'karavan', w: 8, d: 3.4, unlock: null, start: { kat: 1, kaydir: 0, cati: 'kubbe', pencere: 'yuvarlak', ekler: ['tente'] } },
];

export const HOUSE_ROOFS = [
  { id: 'teras', unlock: null },
  { id: 'havuz', unlock: null },
  { id: 'kubbe', unlock: null },
  { id: 'egik', unlock: null },
  { id: 'heli', unlock: null },
];

export const HOUSE_WINDOWS = [
  { id: 'serit', unlock: null },
  { id: 'yuvarlak', unlock: null },
  { id: 'kemer', unlock: null },
  { id: 'cam', unlock: null },
];

export const HOUSE_EXTRAS = [
  { id: 'balkon', unlock: null },
  { id: 'sutun', unlock: null },
  { id: 'garaj', unlock: null },
  { id: 'merdiven', unlock: null },
  { id: 'tente', unlock: null },
];

export const NEON_PLACES = ['cati', 'pencere', 'kose', 'kapi'];
export const NEON_EFFECTS = ['sabit', 'nabiz', 'yanip', 'gokkusagi'];

// Hazır 80'ler paletleri: ana · ikinci · vurgu · neon
export const HOUSE_PALETTES = [
  { id: 'gunbatimi', ana: '#ff6f91', ikinci: '#ffc75f', vurgu: '#845ec2', neon: '#ff3cac' },
  { id: 'miami', ana: '#f4f1ea', ikinci: '#2de2e6', vurgu: '#ff3cac', neon: '#2de2e6' },
  { id: 'gece', ana: '#2b0f45', ikinci: '#7b2ff7', vurgu: '#f9c80e', neon: '#ff3cac' },
  { id: 'nane', ana: '#b8f2e6', ikinci: '#f4f1ea', vurgu: '#ff8fab', neon: '#39ff88' },
  { id: 'atari', ana: '#1c1430', ikinci: '#ff6c11', vurgu: '#2de2e6', neon: '#f9c80e' },
  { id: 'flamingo', ana: '#ff8fab', ikinci: '#ffffff', vurgu: '#2de2e6', neon: '#ff3cac' },
  { id: 'kaset', ana: '#c0c0c8', ikinci: '#1c1430', vurgu: '#ff2a4f', neon: '#ff2a4f' },
  { id: 'vhs', ana: '#4d7cff', ikinci: '#f4f1ea', vurgu: '#f9c80e', neon: '#7b5cff' },
];

// Renk seçicide çıkan hazır renkler (özel renk de seçilebilir)
export const HOUSE_COLORS = ['#ff3cac', '#2de2e6', '#f9c80e', '#ff6c11', '#7b5cff', '#39ff88', '#ff2a4f', '#4d7cff',
  '#ff8fab', '#b8f2e6', '#ffc75f', '#f4f1ea', '#c0c0c8', '#845ec2', '#2b0f45', '#1c1430'];

export const HOUSE = {
  floorH: 3.5,        // kat yüksekliği (m); pencere dokusundaki hücre ile aynı
  maxFloors: 4,
  maxExtras: 5,
  signMax: 16,
  historyMax: 50,     // geri al adımı
  editorFps: 30,
  // tasarımcı kamerası: mesafe = radius + perHeight × ev yüksekliği
  view: { radius: 30, perHeight: 1.5, pivot: 0.5, phi: 1.0, turn: 0.6 },
  plot: { w: 14, d: 12 }, // ev bu alanın dışına taşmaz
};
