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

// ---------- Bahçe (Aşama 7B) ----------
// Izgara evin yerel koordinatında, 1 m'lik hücreler: x ∈ [x1, x2), z ∈ [z1, z2), +z yola doğru.
// w × d = r 0'daki hücre ölçüsü (r tekse yer değiştirir). big: Grafik Düşük'te de çizilir.
// DİKKAT: ölçüler ve kimlikler private.safehouse_garden ile aynı olmalı
// (supabase/migrations/20261222100000_asama7b_safehouse_bahce.sql).
export const GARDEN_ITEMS = [
  { id: 'palmiye', w: 1, d: 1, big: true, unlock: null },
  { id: 'havuz', w: 4, d: 3, big: true, unlock: null },
  { id: 'flamingo', w: 1, d: 1, big: false, unlock: null },
  { id: 'sezlong', w: 1, d: 2, big: false, unlock: null },
  { id: 'cit', w: 3, d: 1, big: true, unlock: null },
  { id: 'posta', w: 1, d: 1, big: false, unlock: null },
  { id: 'park', w: 3, d: 5, big: true, unlock: null },
  { id: 'bayrak', w: 1, d: 1, big: false, unlock: null },
  { id: 'poster', w: 4, d: 1, big: true, unlock: null, max: 1 },
];

export const GARDEN = {
  x1: -10, x2: 10, z1: -4, z2: 16,
  max: 24,
  // evin çevresinde boş kalan pay (m): yanlar, sağdaki dış merdiven, ön (sütun, tente)
  margin: { side: 1, stairs: 1.5, front: 2 },
  cell: 16,          // editördeki haritada bir hücre (px); ekrana sığmazsa küçülür
  rippleSpeed: 0.08, // havuz suyu dokusunun kayma hızı
  // Bahçe sekmesinde kamera: bahçenin ortasına, yoldan eve doğru, yukarıdan
  view: { center: 6, radius: 40, phi: 0.62 },
};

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

// ---------- İç mekân ----------
// Ölçüler sunucudaki private.safehouse_interior ile aynı olmalı.
// Yer eşyası: w × d hücre (1 hücre = 1 m). rug: halı ayrı katmanda, üstüne eşya konur.
// Duvar eşyası (wall): len hücre; r = 0 arka duvar, r = 1 sol duvar.
export const ROOM_ITEMS = [
  { id: 'kanepe', w: 3, d: 1, unlock: null },
  { id: 'arcade', w: 1, d: 1, unlock: null },
  { id: 'tv', w: 1, d: 1, unlock: null },
  { id: 'kaset', w: 2, d: 1, unlock: null },
  { id: 'bitki', w: 1, d: 1, unlock: null },
  { id: 'hali', w: 3, d: 2, rug: true, unlock: null },
  { id: 'neon', wall: true, len: 3, max: 2, unlock: null },
  { id: 'foto', wall: true, len: 2, max: 6, unlock: null },
];

export const ROOM = {
  w: 8, d: 6,          // oda (m): x sağa, z öne; arka duvar z = 0, sol duvar x = 0
  h: 3.4,              // duvar yüksekliği
  max: 20,
  cell: 34,            // editördeki oda haritasında bir hücre (px); sığmazsa küçülür
  // kamera: odanın ortasına, sağ önden, yukarıdan. theta sınırları duvarlar arkada kalsın diye.
  view: { radius: 15.5, phi: 0.98, theta: 0.72, min: 0.18, max: 1.38, fov: 42 },
  fps: 30,             // iç mekândayken kare sınırı
  shelfMax: 12,        // rafta en fazla kupa
};
