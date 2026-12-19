// ============================================================
// SES AYARLARI — hepsi sentez (dosya yok). Ses seviyeleri 0..1.
// ============================================================
export const AUDIO = {
  defaultVolume: 0.7,    // ilk açılışta ana ses
  layers: {              // katmanların birbirine göre seviyesi
    engine: 0.22,        // motor
    tires: 0.28,         // drift lastik sesi
    crash: 0.6,          // çarpma
    horn: 0.5,           // korna (kendi ve arkadaşlarınki)
    neon: 0.05,          // neon vızıltısı (gece artar)
    waves: 0.16,         // dalgalar (sahile yaklaşınca)
    rain: 0.2,           // yağmur (Aşama 10'da açılacak)
  },
  engine: {
    idleHz: 46,          // rölanti temel frekansı
    topHz: 165,          // en yüksek hızdaki frekans
    gears: 4,            // vites sayısı (hız aralığı bölünür → devir düşüp yükselir)
    filterIdle: 380,     // rölantide boğuk
    filterTop: 1700,     // hızlanınca açılır
  },
  crashMin: 6,           // bu hızın (m/s) altındaki sürtünmeler sessiz
  waveRange: 90,         // sahile bu kadar metre yakınken dalga duyulur
};

// Korna
export const HORN = {
  radius: 40,            // metre: bu mesafedeki arkadaşlar duyar
  cooldownMs: 1500,      // gönderen tarafta spam sınırı
  receiveGapMs: 1400,    // alıcı tarafta aynı kişiden en sık bu aralıkla çalar
  maxRecordMs: 2500,     // kayıt sınırı
  minRecordMs: 250,
  maxBytes: 200 * 1024,  // sunucudaki bucket sınırıyla aynı
  // kayıt biçimleri: ilk desteklenen seçilir (iOS mp4/aac, Android/Chrome webm/opus)
  mimeOrder: ['audio/mp4', 'audio/aac', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'],
};
