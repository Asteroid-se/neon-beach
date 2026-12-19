// ============================================================
// GARAJ AYARLARI — seçenek listeleri.
// DİKKAT: jant/spoiler/korna kimlikleri sunucudaki private.garage_save ile aynı olmalı
// (supabase/migrations/20261219100000_asama6_garaj_korna.sql). Yeni kimlik eklemek = yeni migration.
// Renk listeleri serbest (sunucu her #rrggbb rengini kabul eder).
// `unlock`: ileride (Aşama 9 ekonomi) parça kilidi için. null = herkese açık.
// ============================================================
export const GARAGE = {
  bodyColors: ['#ff3cac', '#2de2e6', '#f9c80e', '#ff6c11', '#7b5cff', '#39ff88', '#ff2a4f', '#4d7cff', '#ff8fab', '#f4f1ea', '#c0c0c8', '#1c1430'],
  glowColors: [null, '#ff3cac', '#2de2e6', '#f9c80e', '#7b5cff', '#39ff88', '#ff6c11', '#ffffff'],
  wheels: [
    { id: 'klasik', unlock: null },
    { id: 'yildiz', unlock: null },
    { id: 'tel', unlock: null },
    { id: 'disk', unlock: null },
  ],
  spoilers: [
    { id: 'yok', unlock: null },
    { id: 'kucuk', unlock: null },
    { id: 'kanat', unlock: null },
    { id: 'gt', unlock: null },
  ],
  horns: [
    { id: 'kendi', unlock: null }, // kendi kaydın (yoksa klasik çalar)
    { id: 'klasik', unlock: null },
    { id: 'kamyon', unlock: null },
    { id: 'kaz', unlock: null },
    { id: 'disko', unlock: null },
    { id: 'gemi', unlock: null },
  ],
  plateMax: 9,
  plateChars: /^[A-Z0-9ÇĞİÖŞÜ -]+$/,
  defaultWheel: 'klasik',
  defaultSpoiler: 'kanat',
  defaultHorn: 'kendi',
};
