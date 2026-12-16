// ============================================================
// ARABA AYARLARI — birlikte ince ayar yapmak için hepsi burada.
// Birimler: metre ve saniye (hız m/s; km/sa = hız × 3.6)
// ============================================================
export const CAR = {
  maxSpeed: 40,          // ileri en yüksek hız (≈144 km/sa)
  maxReverse: 12,        // geri vites en yüksek hız
  accel: 22,             // gaz basınca hızlanma
  brake: 38,             // fren gücü
  reverseAccel: 14,      // dururken frene basılı tutunca geri gitme ivmesi
  drag: 0.35,            // hava direnci (hız arttıkça yavaşlatır)
  rolling: 4,            // gaz bırakılınca yuvarlanma sürtünmesi
  steerRate: 2.6,        // düşük hızda dönüş keskinliği (rad/s)
  steerAtSpeed: 0.55,    // yüksek hızda direksiyonun ne kadar azaldığı (0-1)
  grip: 9,               // yanal tutuş (yüksek = ray gibi, düşük = kayar)
  driftGrip: 2.2,        // drift sırasında yanal tutuş
  driftMinSpeed: 14,     // drift'in başlayabileceği en düşük hız
  driftSteerBoost: 1.35, // drift'teyken dönüş artışı
  bounce: 0.35,          // duvara çarpınca hızın ne kadarı geri seker
  wallFriction: 0.6,     // duvar boyunca sürtünürken hız kaybı
  collisionRadius: 2.1,  // arabanın çarpışma yarıçapı
};

// Kamera (izometrik takip)
export const CAMERA = {
  distancePortrait: 80,
  distanceLandscape: 66,
  fovPortrait: 58,
  fovLandscape: 40,
  height: 1.3,          // yön vektörünün y bileşeni (eğim)
  lookAhead: 0.45,      // hıza göre ileri bakış (saniye)
  smooth: 5,            // takip yumuşaklığı
};

// Kamera modları (Aşama 5A)
export const CAMERA_MODES = {
  rotateTime: 0.4,      // 90° dönüş süresi (saniye)
  zoomMin: 0.6,         // en yakın (mesafe çarpanı)
  zoomMax: 1.5,         // en uzak
  seeThroughRadius: 0.17, // arabanın etrafındaki saydam alan (ekranın kısa kenarına oranla)
  seeThroughMargin: 4,  // arabadan en az bu kadar (metre) önde olan bina parçaları saydamlaşır
};

// Takip kamerası (arabanın arkası, alçak açı)
export const CHASE = {
  distance: 11,         // dururken arkadaki mesafe
  distancePerSpeed: 0.22, // hız (m/s) başına ek mesafe
  height: 4.2,
  heightPerSpeed: 0.05,
  lookAhead: 7,         // arabanın ne kadar önüne bakılsın
  fov: 62,
  fovPerSpeed: 0.25,    // hızlanınca görüş açısı biraz açılır
  smooth: 6,
  farHigh: 650,         // görüş mesafesi (Grafik: Yüksek)
  farLow: 380,          // görüş mesafesi (Grafik: Düşük)
};

// Fotoğraf modu serbest kamera
export const PHOTO = {
  minRadius: 6, maxRadius: 160,
  minPhi: 0.12, maxPhi: 1.45, // yukarıdan bakış açısı sınırları (radyan)
  exportMax: 2048,      // kaydedilen fotoğrafın uzun kenarı en fazla
};
