// Safehouse bahçeleri: her obje türü için TEK InstancedMesh (12 evin hepsi aynı çizimde).
// Havuz suyu ayrı bir instanced katman (kayan dalga dokusu); poster her evde farklı foto olduğu için ayrı mesh.
// Konum: evin yerel ızgarası (bkz. config/safehouse.js → GARDEN) → parsel merkezi + evin yönü.
import * as THREE from 'three';
import { MeshBuilder } from './builder.js';
import { applySeeThrough } from '../game/seethrough.js';
import { palmGeometry } from './world.js';
import { PLOTS } from './map.js';
import { GARDEN_ITEMS, GARDEN } from '../config/safehouse.js';
import { footprint } from '../safehouse/design.js';
import { signedUrls } from '../lib/storage.js';

const WHITE = '#f4f1ea';
const PINK = '#ff8fab';
const POOL = { w: 4, d: 3, rim: 0.35, h: 0.4 };
const POSTER = { w: 4, h: 3, legs: 1.3, pic: [3.7, 2.7] };
const PER_HOUSE = GARDEN.max;

// ---------- Geometriler (r = 0'da, ayak izinin ortası orijinde) ----------
function gardenGeometry(id) {
  const b = new MeshBuilder();
  switch (id) {
    case 'palmiye': {
      const g = palmGeometry();
      g.scale(0.8, 0.8, 0.8);
      return g;
    }
    case 'havuz': {
      const { w, d, rim, h } = POOL;
      b.box(0, 0, -d / 2 + rim / 2, w, h, rim, WHITE);
      b.box(0, 0, d / 2 - rim / 2, w, h, rim, WHITE);
      b.box(-w / 2 + rim / 2, 0, 0, rim, h, d - rim * 2, WHITE);
      b.box(w / 2 - rim / 2, 0, 0, rim, h, d - rim * 2, WHITE);
      b.box(0, 0, 0, w - rim * 2, 0.06, d - rim * 2, '#1a5f7a');
      // merdiven tutamakları
      for (const sx of [-0.3, 0.3]) b.box(w / 2 - rim - 0.3 + sx * 0.5, h, -d / 2 + rim + 0.1, 0.06, 0.6, 0.06, '#c0c0c8');
      break;
    }
    case 'flamingo': {
      for (const sx of [-0.08, 0.08]) b.box(sx, 0, 0, 0.05, 0.95, 0.05, '#e05a7a');
      b.box(0, 0.95, 0, 0.42, 0.34, 0.7, PINK);
      b.box(0, 1.18, 0.24, 0.1, 0.55, 0.1, PINK);           // boyun
      b.box(0, 1.7, 0.3, 0.16, 0.16, 0.22, PINK);           // kafa
      b.box(0, 1.68, 0.47, 0.07, 0.07, 0.14, '#2b0f45');    // gaga
      break;
    }
    case 'sezlong': {
      for (const sx of [-0.4, 0.4]) for (const sz of [-0.85, 0.85]) b.box(sx, 0, sz, 0.06, 0.32, 0.06, '#c0c0c8');
      for (let i = 0; i < 4; i++) b.box(0, 0.32, -0.75 + i * 0.36, 0.86, 0.08, 0.32, i % 2 ? WHITE : '#2de2e6');
      const m = new THREE.Matrix4().makeTranslation(0, 0.72, 0.78).multiply(new THREE.Matrix4().makeRotationX(-0.95));
      b.transformedBox(m, 0.86, 0.08, 0.8, '#2de2e6');
      break;
    }
    case 'cit': {
      for (let i = 0; i < 7; i++) b.box(-1.35 + i * 0.45, 0, 0, 0.12, 1.1, 0.08, WHITE);
      for (const y of [0.3, 0.8]) b.box(0, y, -0.07, 3, 0.1, 0.06, WHITE);
      break;
    }
    case 'posta': {
      b.box(0, 0, 0, 0.12, 1.05, 0.12, '#8d6440');
      b.box(0, 1.05, 0, 0.36, 0.34, 0.6, '#2d6cdf');
      b.box(0.21, 1.2, -0.1, 0.04, 0.32, 0.08, '#ff2a4f');
      b.box(0.21, 1.48, -0.05, 0.04, 0.08, 0.2, '#ff2a4f');
      break;
    }
    case 'park': {
      b.box(0, 0, 0, 3, 0.04, 5, '#2f2a44', { walls: false });
      for (const sx of [-1.45, 1.45]) b.box(sx, 0.04, 0, 0.1, 0.02, 5, WHITE, { walls: false });
      b.box(0, 0.04, -2.45, 3, 0.02, 0.1, WHITE, { walls: false });
      b.box(0, 0, -2.05, 1.6, 0.15, 0.25, '#f9c80e'); // tekerlek takozu
      // yerde "P": dikey çubuk + üstte kare
      b.box(-0.35, 0.04, 0.6, 0.18, 0.02, 1.4, WHITE, { walls: false });
      b.box(0, 0.04, 0.05, 0.7, 0.02, 0.16, WHITE, { walls: false });
      b.box(0, 0.04, 0.55, 0.7, 0.02, 0.16, WHITE, { walls: false });
      b.box(0.3, 0.04, 0.3, 0.16, 0.02, 0.6, WHITE, { walls: false });
      break;
    }
    case 'bayrak': {
      b.cylinder(0, 0, 0, 0.05, 0.07, 5, '#c0c0c8', 6);
      b.box(0, 5, 0, 0.16, 0.16, 0.16, '#f9c80e');
      for (let i = 0; i < 3; i++) b.box(0.85, 3.9 + i * 0.32, 0, 1.6, 0.32, 0.04, ['#ff3cac', WHITE, '#2de2e6'][i]);
      break;
    }
    case 'poster': {
      const { w, h, legs } = POSTER;
      for (const sx of [-1.3, 1.3]) b.box(sx, 0, -0.1, 0.18, legs, 0.18, '#3a3550');
      b.box(0, legs, -0.15, w, h, 0.2, '#1c1430');
      b.box(0, legs - 0.08, -0.05, w + 0.1, 0.1, 0.5, '#ff3cac'); // alt ışık rafı
      break;
    }
    default: break;
  }
  return b.build();
}

/** Havuz suyu: kayan dalga çizgileri */
function rippleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#2de2e6';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(255,255,255,0.55)';
  g.lineWidth = 2;
  for (let row = 0; row < 8; row++) {
    g.beginPath();
    for (let x = 0; x <= 128; x += 4) {
      const y = row * 16 + 8 + Math.sin((x / 128) * Math.PI * 4 + row) * 3;
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(1.6, 1.2);
  return t;
}

export function createGardens() {
  const group = new THREE.Group();
  group.name = 'bahceler';
  const mat = applySeeThrough(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const meshes = new Map(); // tür → InstancedMesh
  const cap = PLOTS.length * PER_HOUSE;
  for (const it of GARDEN_ITEMS) {
    const max = it.max ? PLOTS.length * it.max : cap;
    const m = new THREE.InstancedMesh(gardenGeometry(it.id), mat, max);
    m.count = 0;
    m.frustumCulled = false; // örnekler tüm şehre dağılıyor; sınır küresi tek objeye göre
    m.userData.big = it.big;
    group.add(m);
    meshes.set(it.id, m);
  }
  const water = rippleTexture();
  const waterMat = applySeeThrough(new THREE.MeshBasicMaterial({ map: water, transparent: true, opacity: 0.88 }));
  const waterGeo = new THREE.PlaneGeometry(POOL.w - POOL.rim * 2, POOL.d - POOL.rim * 2).rotateX(-Math.PI / 2).translate(0, POOL.h - 0.08, 0);
  const waterMesh = new THREE.InstancedMesh(waterGeo, waterMat, cap);
  waterMesh.count = 0;
  waterMesh.frustumCulled = false;
  group.add(waterMesh);

  const plots = new Map();   // plot_index → { key, items, photos }
  const posters = new Map(); // plot_index → { mesh, path }
  const textures = new Map(); // path → { tex, refs }
  const picGeo = new THREE.PlaneGeometry(...POSTER.pic);
  let dirty = false;
  let still = false;
  let quality = 'medium';

  /** Bir parselin bahçesini kaydet (null = boş). photos: sahibinin güncel fotoğraf yolları */
  function setPlot(idx, items, photos = []) {
    const list = Array.isArray(items) ? items : [];
    const key = JSON.stringify(list) + '|' + photos.join(',');
    const cur = plots.get(idx);
    if (cur?.key === key) return;
    if (!list.length) plots.delete(idx); else plots.set(idx, { key, items: list, photos });
    dirty = true;
  }

  const m4 = new THREE.Matrix4();
  const rot = new THREE.Matrix4();
  function localMatrix(p, o, f) {
    const facing = p.z < 80 ? 0 : Math.PI;
    const cx = o.x + f.w / 2, cz = o.z + f.d / 2;
    // yerel (cx, cz) → dünya: parsel merkezi + evin yönüne göre döndür
    const wx = p.x + Math.cos(facing) * cx + Math.sin(facing) * cz;
    const wz = p.z - Math.sin(facing) * cx + Math.cos(facing) * cz;
    m4.makeTranslation(wx, 0, wz);
    rot.makeRotationY(facing + (o.r * Math.PI) / 2);
    return m4.multiply(rot);
  }

  function acquireTexture(path) {
    let t = textures.get(path);
    if (t) { t.refs++; return t.tex; }
    const tex = new THREE.Texture();
    tex.colorSpace = THREE.SRGBColorSpace;
    t = { tex, refs: 1 };
    textures.set(path, t);
    signedUrls('safehouse', [path]).then((urls) => {
      const url = urls[path];
      if (!url) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        // ortadan kırp: poster 3.7:2.7
        const want = POSTER.pic[0] / POSTER.pic[1], have = img.width / img.height;
        if (have > want) { tex.repeat.set(want / have, 1); tex.offset.set((1 - want / have) / 2, 0); }
        else { tex.repeat.set(1, have / want); tex.offset.set(0, (1 - have / want) / 2); }
        tex.image = img;
        tex.needsUpdate = true;
      };
      img.src = url;
    }).catch(() => {});
    return tex;
  }
  function releaseTexture(path) {
    const t = textures.get(path);
    if (!t) return;
    if (--t.refs <= 0) { t.tex.dispose(); textures.delete(path); }
  }

  function rebuild() {
    dirty = false;
    const counts = new Map(GARDEN_ITEMS.map((i) => [i.id, 0]));
    let wcount = 0;
    const wantPosters = new Map();
    for (const [idx, { items, photos }] of plots) {
      const p = PLOTS[idx];
      for (const o of items) {
        const mesh = meshes.get(o.t);
        if (!mesh) continue;
        const n = counts.get(o.t);
        if (n >= mesh.instanceMatrix.count) continue;
        const f = footprint(o);
        const mtx = localMatrix(p, o, f);
        mesh.setMatrixAt(n, mtx);
        counts.set(o.t, n + 1);
        if (o.t === 'havuz') waterMesh.setMatrixAt(wcount++, mtx);
        if (o.t === 'poster' && photos.includes(o.foto)) wantPosters.set(idx, { path: o.foto, mtx: mtx.clone() });
      }
    }
    for (const [id, mesh] of meshes) {
      mesh.count = counts.get(id);
      mesh.instanceMatrix.needsUpdate = true;
    }
    waterMesh.count = wcount;
    waterMesh.instanceMatrix.needsUpdate = true;
    // posterler: değişenleri yeniden kur
    for (const [idx, cur] of posters) {
      const want = wantPosters.get(idx);
      if (want && want.path === cur.path) continue;
      group.remove(cur.mesh);
      cur.mesh.material.dispose();
      releaseTexture(cur.path);
      posters.delete(idx);
    }
    for (const [idx, want] of wantPosters) {
      let cur = posters.get(idx);
      if (!cur) {
        const pm = applySeeThrough(new THREE.MeshBasicMaterial({ map: acquireTexture(want.path), color: 0xffffff }));
        cur = { mesh: new THREE.Mesh(picGeo, pm), path: want.path };
        cur.mesh.matrixAutoUpdate = false;
        group.add(cur.mesh);
        posters.set(idx, cur);
      }
      // resim çerçevenin ön yüzünde (yerel +z)
      cur.mesh.matrix.copy(want.mtx).multiply(new THREE.Matrix4().makeTranslation(0, POSTER.legs + POSTER.h / 2, -0.04));
    }
    applyQuality();
  }

  function applyQuality() {
    for (const mesh of meshes.values()) mesh.visible = quality !== 'low' || mesh.userData.big;
  }

  function setQuality(q) {
    quality = q;
    still = q === 'low';
    applyQuality();
  }

  function update(dt, envNeon = 1) {
    if (dirty) rebuild();
    if (!still && waterMesh.count) {
      water.offset.x = (water.offset.x + dt * GARDEN.rippleSpeed) % 1;
      water.offset.y = (water.offset.y + dt * GARDEN.rippleSpeed * 0.6) % 1;
    }
    // gece posterler hafif kısık, su hafif parlak kalsın
    const k = 0.55 + envNeon * 0.45;
    waterMat.color.setScalar(0.6 + envNeon * 0.4);
    for (const p of posters.values()) p.mesh.material.color.setScalar(k);
  }

  return { group, setPlot, update, setQuality, flush: () => { if (dirty) rebuild(); } };
}
