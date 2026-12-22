// ============================================================
// YARIŞ VE DRIFT AYARLARI (Aşama 5B)
// Pistler şehrin yollarının üzerinden geçer. Köşe noktaları [x, z] (metre).
// x: doğu (+), z: güney (+). Kapılar köşelerden ve uzun düzlüklerin ortasından otomatik çıkar.
//
// ÖNEMLİ: Pist şekli sunucuda da kayıtlı (sunucu turları kendisi doğrular).
// Burayı değiştirirsen `npm run pistler` çalıştırıp çıkan SQL'in veritabanına
// uygulanması gerekir. Claude'a "pistleri güncelle" demen yeter.
// ============================================================

export const TRACKS = [
  {
    id: 'palmiye',
    name: 'Palmiye Turu',
    emoji: '🌴',
    color: '#ff3cac',
    desc: 'Bulvar, benzinlik, diner. Kısa ve affetmez.',
    path: [[-40, -20], [125, -20], [125, 80], [-40, 80]],
  },
  {
    id: 'sahil',
    name: 'Sahil Sprinti',
    emoji: '🏖️',
    color: '#2de2e6',
    desc: 'İki uzun düzlük, iki keskin dönüş. Gaz pedalının kafa kafaya testi.',
    path: [[50, -120], [125, -120], [125, 145], [50, 145]],
  },
  {
    id: 'kanal',
    name: 'Kanal Kıvrımı',
    emoji: '🌊',
    color: '#f9c80e',
    desc: 'Merdiven gibi zikzak. Fren diye bir şey varmış, burada öğreneceksin.',
    path: [[-130, -120], [-40, -120], [-40, -20], [50, -20], [50, 80], [125, 80], [125, 145], [-130, 145]],
  },
];

export const RACE = {
  sampleHz: 10,          // hayalet ve doğrulama için saniyede örnek sayısı
  gateRadius: 10,        // kapıdan geçmiş sayılmak için merkeze uzaklık (metre)
  midGateMin: 120,       // bundan uzun düzlüklerin ortasına da kapı konur
  halfWidth: 9,          // yol merkezinden bu kadar uzaklaşınca "pist dışı"
  startBack: 6,          // başlangıçta araba 0. kapının kaç metre gerisine konur
  countdown: 3,          // 3-2-1
  maxLapSec: 180,        // daha uzun turlar kaydedilmez
  maxSpeedSlack: 1.3,    // sunucu: iki örnek arası hız, arabanın en yüksek hızının en fazla bu katı
  minLapSpeed: 46,       // sunucu: pist uzunluğu / bu hız (m/sn) = en kısa geçerli tur süresi
  ghostMaxBytes: 24576,  // hayalet verisi en fazla 24 KB
  wishMax: 60,           // bahisli yarış dileği en fazla karakter
  raceMinMinutes: 10,    // bahisli yarış en erken kaç dakika sonra bitebilir
  raceMaxDays: 7,        // en geç kaç gün sonra bitebilir
  maxOpenRaces: 3,       // aynı anda açık bahisli yarış sayısı
};

export const DRIFT = {
  minBank: 150,          // bundan düşük drift zinciri kaydedilmez
  chainGap: 1.4,         // drift arası bu kadar saniyeyi geçerse zincir biter ve puan kasaya girer
  comboEvery: 1.6,       // her bu kadar saniye kesintisiz drift = çarpan +1
  maxMult: 5,            // en yüksek çarpan
  crashHit: 7,           // bu şiddette çarpışma zinciri sıfırlar
  scoreScale: 2.5,       // puan çarpanı (puan = hız × açı × combo × bu)
  maxRate: 750,          // sunucu: saniyede en fazla drift puanı (40 m/sn × 1.5 × 5 × 2.5)
  maxChainSec: 120,      // tek zincir en fazla bu kadar sürebilir
};

// ---------- Pist geometrisi (istemci + sunucu aynı hesabı yapar) ----------
const segLen = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** Pistin kapıları: 0. kapı ilk düzlüğün ortası (başlangıç/bitiş), sonra sırayla köşeler ve uzun düzlük ortaları */
export function trackGates(track) {
  const p = track.path;
  const n = p.length;
  const gates = [mid(p[0], p[1])];
  for (let i = 0; i < n; i++) {
    const corner = p[(i + 1) % n];
    gates.push(corner);
    const j = (i + 1) % n;
    if (j !== 0 && segLen(p[j], p[(j + 1) % n]) > RACE.midGateMin) gates.push(mid(p[j], p[(j + 1) % n]));
  }
  return gates;
}

export function trackLength(track) {
  const p = track.path;
  return p.reduce((s, a, i) => s + segLen(a, p[(i + 1) % p.length]), 0);
}

/** En kısa geçerli tur (ms) */
export function trackMinMs(track) {
  return Math.floor((trackLength(track) / RACE.minLapSpeed) * 1000);
}

/** Başlangıç noktası ve yönü (heading: 0 = +z) */
export function trackStart(track) {
  const [a, b] = track.path;
  const [gx, gz] = mid(a, b);
  const L = segLen(a, b);
  const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
  return { x: gx - dx * RACE.startBack, z: gz - dz * RACE.startBack, heading: Math.atan2(dx, dz) };
}

export const trackById = (id) => TRACKS.find((t) => t.id === id) || null;
