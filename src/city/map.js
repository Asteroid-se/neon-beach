// ============================================================
// Şehir yerleşimi. Birim ≈ metre. x: doğu (+), z: güney (+).
// Her şey "tohumlu" rastgele sayılarla üretilir: herkesin telefonunda şehir aynıdır.
// ============================================================

export const BOUNDS = { minX: -200, maxX: 240, minZ: -200, maxZ: 216 };
export const SHORE_X = 170;            // bundan doğusu deniz
export const BEACH_X = 133;            // kumsal başlangıcı
export const CANAL = { z1: 158, z2: 186 }; // kanal; köprüyle geçilir
export const BRIDGE = { x1: 118, x2: 132 };
export const PIER = { x1: 131, x2: 232, z1: -25, z2: -15 };

/** Tohumlu rastgele sayı üreteci (mulberry32) */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Yollar ----------
// {x1,z1,x2,z2,w}: eksene paralel dikdörtgen şeritler
const NS = (x, z1, z2, w = 12) => ({ x1: x - w / 2, x2: x + w / 2, z1, z2, w, dir: 'ns', c: x });
const EW = (z, x1, x2, w = 12) => ({ x1, x2, z1: z - w / 2, z2: z + w / 2, w, dir: 'ew', c: z });

export const ROADS = [
  NS(-130, -196, 152),
  NS(-40, -196, 152),
  NS(50, -196, 152),
  NS(125, -196, 210),          // sahil yolu (köprüden geçer)
  EW(-120, -196, 131),
  EW(-20, -196, 131, 18),      // Palmiye Bulvarı (geniş)
  EW(80, -196, 131),
  EW(145, -196, 131),
  EW(200, -110, 131, 10),      // ada yolu
];

// ---------- Bloklar ----------
const XS = [[-196, -136], [-124, -46], [-34, 44], [56, 119]];
const ZS = [[-196, -126], [-114, -29], [-11, 74], [86, 139]];
export const BLOCKS = [];
ZS.forEach(([z1, z2], zi) => XS.forEach(([x1, x2], xi) => BLOCKS.push({ x1, x2, z1, z2, xi, zi })));

// ---------- Safehouse parselleri (12 tane) ----------
// front: arabanın girdiği işaretin yeri (yolun kenarı)
export const PLOTS = [
  { x: -112, z: 110 }, { x: -85, z: 110 }, { x: -58, z: 110 },
  { x: -22, z: 110 }, { x: 5, z: 110 }, { x: 32, z: 110 },
  { x: -184, z: 110 }, { x: -152, z: 110 },
  { x: -184, z: 54 }, { x: -152, z: 54 }, { x: -108, z: 54 }, { x: -62, z: 54 },
].map((p, i) => ({ ...p, index: i, front: { x: p.x, z: p.z < 80 ? 71 : 92 } }));

// ---------- Önemli yerler (işaret noktaları) ----------
export const PLACES = {
  diner: { x: -16, z: 6 },
  motel: { x: 68, z: -42 },
  gas: { x: 86, z: 22 },
  pier: { x: 222, z: -20 },
  beach: { x: 150, z: 60 },
  downtown: { x: -40, z: -75 },
  police: { x: 70, z: 92 },
  bridge: { x: 125, z: 172 },
  lighthouse: { x: 138, z: 193 },
};

export function placePos(key) {
  if (!key) return null;
  if (key.startsWith('safehouse:')) {
    const p = PLOTS[Number(key.split(':')[1])];
    return p ? p.front : null;
  }
  return PLACES[key] || null;
}

// ---------- Bölgeler (sol üstte görünen isim) ----------
export function regionAt(x, z) {
  if (x > SHORE_X - 2 && z > PIER.z1 - 4 && z < PIER.z2 + 4) return 'pier';
  if (z > CANAL.z1 - 2 && x > BRIDGE.x1 - 10 && x < BRIDGE.x2 + 10 && z < CANAL.z2 + 4) return 'bridge';
  if (x > BEACH_X - 2) return 'beach';
  if (z > -29 && z < -11) return 'boulevard';
  if (x < -40 && z < -29) return 'downtown';
  if (x > 50 && z < -29 && z > -120) return 'motel';
  if (x > 50 && z > -11 && z < 80) return 'gas';
  if (x > -40 && x < 50 && z > -11 && z < 80) return 'diner';
  return 'boulevard';
}

// ---------- Binalar (tohumlu üretim) ----------
// Her bina: {x,z,w,d,h,color,style,neon?,sign?}
const PASTELS = ['#ffd1e8', '#b8f2e6', '#d7c4ff', '#ffe3c2', '#ffffff', '#c3f0ff', '#ffc6c6', '#f6f1a8'];
const TOWER = ['#e8e2ff', '#c9e9ff', '#ffd9ec', '#bfe9e0', '#f2f2f2', '#d9d0ff'];
const NEONS = ['#ff3cac', '#2de2e6', '#f9c80e', '#7b2ff7', '#3df58b', '#ff6c11'];

function subdivide(block, r, minLot, maxLot, gap) {
  const lots = [];
  const cut = (a1, a2) => {
    const out = [];
    let a = a1;
    while (a2 - a > minLot) {
      const size = Math.min(a2 - a, minLot + r() * (maxLot - minLot));
      const rest = a2 - (a + size + gap);
      if (rest < minLot) { out.push([a, a2]); a = a2; break; }
      out.push([a, a + size]);
      a += size + gap;
    }
    if (a < a2 - 4) out.push([a, a2]);
    return out;
  };
  for (const [x1, x2] of cut(block.x1 + 2, block.x2 - 2)) {
    for (const [z1, z2] of cut(block.z1 + 2, block.z2 - 2)) lots.push({ x1, x2, z1, z2 });
  }
  return lots;
}

export function generateBuildings() {
  const r = rng(1986);
  const list = [];
  const add = (b) => list.push(b);
  const lotToBuilding = (lot, hMin, hMax, palette, style) => {
    const w = lot.x2 - lot.x1, d = lot.z2 - lot.z1;
    return {
      x: (lot.x1 + lot.x2) / 2, z: (lot.z1 + lot.z2) / 2, w, d,
      h: hMin + r() * (hMax - hMin),
      color: palette[Math.floor(r() * palette.length)],
      neon: NEONS[Math.floor(r() * NEONS.length)],
      style,
    };
  };

  for (const b of BLOCKS) {
    // Neon Merkez: gökdelenler
    if (b.zi <= 1 && b.xi <= 1) {
      for (const lot of subdivide(b, r, 16, 26, 5)) add(lotToBuilding(lot, 26, 78, TOWER, 'tower'));
    } else if (b.zi <= 1 && b.xi === 2) {
      for (const lot of subdivide(b, r, 14, 22, 5)) add(lotToBuilding(lot, 12, 32, PASTELS, 'mid'));
    } else if (b.zi === 0 && b.xi === 3) {
      // Sahil otelleri (art deco)
      for (const lot of subdivide(b, r, 18, 24, 6)) add(lotToBuilding(lot, 12, 20, PASTELS, 'deco'));
    } else if (b.zi === 2 && b.xi <= 1) {
      // Bulvar dükkânları (bloğun ön yarısı; arka yarıda safehouse parselleri)
      const front = { ...b, z2: b.z1 + 26 };
      for (const lot of subdivide(front, r, 12, 18, 4)) add(lotToBuilding(lot, 7, 13, PASTELS, 'shop'));
    } else if (b.zi === 0 && b.xi === 2) {
      // (zaten mid'e dahil)
    }
  }
  // Sinyal: en yüksek gökdelenlerin çatısına tabela
  const towers = list.filter((b) => b.style === 'tower').sort((a, b) => b.h - a.h);
  towers.slice(0, 10).forEach((b, i) => { b.sign = i; });
  return list;
}

// ---------- Simge yapılar (çarpışma için ayak izleri) ----------
export const LANDMARKS = {
  motel: [{ x: 98, z: -86, w: 30, d: 12, h: 8 }, { x: 108, z: -62, w: 12, d: 30, h: 8 }],
  diner: [{ x: 14, z: 30, w: 36, d: 14, h: 6 }],
  gasKiosk: [{ x: 104, z: 56, w: 18, d: 12, h: 5 }],
  police: [{ x: 92, z: 114, w: 34, d: 22, h: 9 }],
};

// ---------- Çarpışma ----------
/** Statik engeller: dikdörtgenler {x1,x2,z1,z2} */
export function buildColliders(buildings) {
  const rects = [];
  const pushRect = (b, m = 0) => rects.push({ x1: b.x - b.w / 2 - m, x2: b.x + b.w / 2 + m, z1: b.z - b.d / 2 - m, z2: b.z + b.d / 2 + m });
  buildings.forEach((b) => pushRect(b));
  Object.values(LANDMARKS).flat().forEach((b) => pushRect(b));
  PLOTS.forEach((p) => pushRect({ x: p.x, z: p.z, w: 14, d: 12 }));
  // Fener
  rects.push({ x1: 136, x2: 144, z1: 200, z2: 208 });
  return rects;
}

/** Bu nokta sürülebilir mi? (deniz ve kanal hariç) */
export function isDrivable(x, z) {
  if (x < BOUNDS.minX || x > BOUNDS.maxX || z < BOUNDS.minZ || z > BOUNDS.maxZ) return false;
  // iskele
  if (x >= PIER.x1 && x <= PIER.x2 && z >= PIER.z1 && z <= PIER.z2) return true;
  if (x > SHORE_X) return false;
  // kanal (köprü hariç)
  if (z > CANAL.z1 && z < CANAL.z2 && !(x > BRIDGE.x1 && x < BRIDGE.x2)) return false;
  return true;
}

// ---------- NPC trafik güzergâhları (sağ şerit) ----------
function loop(x1, z1, x2, z2) {
  // saat yönünde dikdörtgen tur (sağdan gidiş için şerit kayması)
  return [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];
}
export const TRAFFIC_LOOPS = [
  loop(-127, -117, 47, -23),
  loop(-37, -17, 122, 77),
  loop(-127, -17, -43, 142),
  loop(53, -117, 122, 142),
  loop(-127, 83, 122, 142),
  loop(-37, 83, 47, 142),
];
