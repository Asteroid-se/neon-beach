// Safehouse iç mekânı: ayrı bir sahne + kamera, aynı WebGL bağlamı (motor setView ile bunu çizer).
// Oda 8 × 6 m; arka (z = 0) ve sol (x = 0) duvar var, ön ve sağ açık (bebek evi kesiti).
// Eşyalar iki birleşik geometride: mat (ışık alan) ve glow (kendi parlayan ekran/neon). Kupalar raftan.
// Düşük grafikte nokta ışıkları ve ekran titremesi kapalı.
import * as THREE from 'three';
import { MeshBuilder } from './builder.js';
import { neonTextCanvas, canvasTexture } from './textures.js';
import { ROOM, ROOM_ITEMS } from '../config/safehouse.js';
import { signedUrls } from '../lib/storage.js';

const WALL_T = 0.2;
const FOTO = { w: 1.7, h: 1.25, pic: [1.5, 1.05], y: 1.55 };
const NEON = { w: 2.8, h: 0.9, y: 2.0 };
const SHELF_Y = 2.72;
const CUP_COLORS = { yaris: '#f9c80e', drift: '#2de2e6', ev: '#ff3cac' };

function shade(hex, amt) {
  const c = new THREE.Color(hex);
  const hsl = {};
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + amt)));
  return `#${c.getHexString()}`;
}

/** sub'daki üçgenleri matrisle dönüştürüp main'e ekler */
function append(main, sub, m) {
  const base = main.pos.length / 3;
  const v = new THREE.Vector3();
  const nm = new THREE.Matrix3().getNormalMatrix(m);
  for (let i = 0; i < sub.pos.length; i += 3) {
    v.set(sub.pos[i], sub.pos[i + 1], sub.pos[i + 2]).applyMatrix4(m);
    main.pos.push(v.x, v.y, v.z);
    v.set(sub.nrm[i], sub.nrm[i + 1], sub.nrm[i + 2]).applyMatrix3(nm).normalize();
    main.nrm.push(v.x, v.y, v.z);
  }
  main.uv.push(...sub.uv);
  main.col.push(...sub.col);
  for (const k of sub.idx) main.idx.push(k + base);
}

// ---- Eşya modelleri: r = 0 hâli, ayak izinin ortası (0,0), ön yüz +z ----
// b: ışık alan gövde, g: kendi parlayan kısımlar
const MODELS = {
  kanepe(b, g, c) {
    b.box(0, 0, 0.05, 2.9, 0.42, 0.8, c.vurgu);
    b.box(0, 0.42, 0.12, 2.5, 0.16, 0.62, c.ikinci);              // minder
    b.box(0, 0, -0.33, 2.9, 0.95, 0.24, c.vurgu);                 // sırt
    b.box(-1.36, 0, 0.05, 0.22, 0.68, 0.84, shade(c.vurgu, -0.08)); // kolçaklar
    b.box(1.36, 0, 0.05, 0.22, 0.68, 0.84, shade(c.vurgu, -0.08));
    b.box(-0.7, 0.58, -0.12, 0.6, 0.4, 0.16, c.ana);               // yastıklar
    b.box(0.75, 0.58, -0.12, 0.6, 0.4, 0.16, c.neon);
  },
  arcade(b, g, c) {
    b.box(0, 0, -0.05, 0.78, 1.85, 0.62, '#22143a');
    b.box(-0.4, 0, -0.05, 0.04, 1.86, 0.64, c.ana);
    b.box(0.4, 0, -0.05, 0.04, 1.86, 0.64, c.ana);
    b.box(0, 0.95, 0.24, 0.74, 0.08, 0.28, '#3a2a5a');             // kumanda paneli
    b.box(-0.15, 1.03, 0.24, 0.06, 0.12, 0.06, '#111111');         // joystick
    g.box(0.12, 1.03, 0.26, 0.08, 0.03, 0.08, '#ff3cac');          // tuşlar
    g.box(0.25, 1.03, 0.22, 0.08, 0.03, 0.08, '#2de2e6');
    g.quad([-0.3, 1.15, 0.27], [0.3, 1.15, 0.27], [0.3, 1.6, 0.22], [-0.3, 1.6, 0.22], [0, 0.1, 1], [[0, 0], [0, 0], [0, 0], [0, 0]], '#6ff7ff');
    g.box(0, 1.68, 0.2, 0.7, 0.16, 0.06, c.neon);                 // üst tabela
  },
  tv(b, g, c) {
    b.box(0, 0, 0, 0.9, 0.48, 0.62, '#5a3a2a');
    b.box(0, 0.48, -0.04, 0.82, 0.66, 0.6, '#2b2b36');
    g.quad([-0.31, 0.56, 0.27], [0.31, 0.56, 0.27], [0.31, 1.06, 0.27], [-0.31, 1.06, 0.27], [0, 0, 1], [[0, 0], [0, 0], [0, 0], [0, 0]], '#9fe8ff');
    const tilt = (a) => new THREE.Matrix4().makeTranslation(0, 1.14, -0.04).multiply(new THREE.Matrix4().makeRotationZ(a)).multiply(new THREE.Matrix4().makeTranslation(0, 0.25, 0));
    b.transformedBox(tilt(0.45), 0.03, 0.5, 0.03, '#bbbbbb');      // anten
    b.transformedBox(tilt(-0.45), 0.03, 0.5, 0.03, '#bbbbbb');
  },
  kaset(b, g, c) {
    const W = 1.86, H = 1.4, D = 0.38, z = -0.25;
    b.box(-W / 2 + 0.03, 0, z, 0.06, H, D, '#3b2a4f');
    b.box(W / 2 - 0.03, 0, z, 0.06, H, D, '#3b2a4f');
    b.box(0, 0, z - D / 2 + 0.02, W, H, 0.04, '#2a1d3a');
    const cols = [c.ana, c.vurgu, c.neon, '#f9c80e', '#f4f1ea', '#2de2e6'];
    for (let s = 0; s < 4; s++) {
      const y = s * 0.45;
      b.box(0, y, z, W, 0.05, D, '#3b2a4f');
      if (s === 3) break;
      for (let i = 0; i < 9; i++) {
        const h = 0.28 + ((i * 7 + s * 3) % 4) * 0.02;
        b.box(-W / 2 + 0.2 + i * 0.18, y + 0.05, z + 0.02, 0.13, h, 0.26, cols[(i + s * 2) % cols.length]);
      }
    }
  },
  bitki(b, g, c) {
    b.cylinder(0, 0, 0, 0.26, 0.2, 0.42, c.ana, 10);
    b.box(0, 0.4, 0, 0.42, 0.02, 0.42, '#3a2616');
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const m = new THREE.Matrix4().makeTranslation(0, 0.42, 0)
        .multiply(new THREE.Matrix4().makeRotationY(a))
        .multiply(new THREE.Matrix4().makeRotationX(0.5 + (i % 3) * 0.15))
        .multiply(new THREE.Matrix4().makeTranslation(0, 0.38 + (i % 2) * 0.12, 0));
      b.transformedBox(m, 0.16, 0.8, 0.05, i % 2 ? '#2f9e57' : '#3fbf6a');
    }
  },
  hali(b, g, c) {
    b.box(0, 0.005, 0, 2.9, 0.025, 1.9, c.vurgu);
    b.box(0, 0.012, 0, 2.5, 0.025, 1.5, shade(c.ana, -0.12));
    b.box(0, 0.019, 0, 1.6, 0.025, 0.6, c.neon);
  },
};

function floorTexture(a, b) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 192;
  const g = cv.getContext('2d');
  const s = 16;
  for (let y = 0; y < 12; y++) for (let x = 0; x < 16; x++) {
    g.fillStyle = (x + y) % 2 ? a : b;
    g.fillRect(x * s, y * s, s, s);
  }
  return canvasTexture(cv);
}

export function createInterior(engine) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#120822');
  const camera = new THREE.PerspectiveCamera(ROOM.view.fov, 1, 0.5, 120);
  const hemi = new THREE.HemisphereLight(0xffe6ff, 0x302040, 2.2);
  const dir = new THREE.DirectionalLight(0xfff0f8, 1.3);
  dir.position.set(10, 14, 12);
  scene.add(hemi, dir);
  const lamps = new THREE.Group(); // sadece düşük olmayan grafikte
  const neonLight = new THREE.PointLight(0xff3cac, 14, 12, 1.6);
  neonLight.position.set(3.2, 2.8, 1.2);
  const screenLight = new THREE.PointLight(0x6ff7ff, 8, 7, 1.6);
  screenLight.position.set(5.5, 1.4, 3.2);
  lamps.add(neonLight, screenLight);
  scene.add(lamps);

  const room = new THREE.Group();
  scene.add(room);
  const target = new THREE.Vector3(ROOM.w / 2, 0.9, ROOM.d / 2);
  const orbit = { theta: ROOM.view.theta, phi: ROOM.view.phi, zoom: 1 };
  let q = engine.quality;
  let active = false;
  let glowMat = null;
  const disposables = [];
  let photoToken = 0;
  const photoTex = new Map(); // path → texture (bu kurulumda)

  function applyQuality() {
    lamps.visible = q !== 'low';
    hemi.intensity = q === 'low' ? 2.9 : 2.2;
  }
  applyQuality();

  function clear() {
    room.clear();
    disposables.splice(0).forEach((x) => x.dispose());
    photoTex.clear();
    glowMat = null;
  }

  function photoTexture(path) {
    if (photoTex.has(path)) return photoTex.get(path);
    const tex = new THREE.Texture();
    tex.colorSpace = THREE.SRGBColorSpace;
    photoTex.set(path, tex);
    disposables.push(tex);
    const token = photoToken;
    signedUrls('safehouse', [path]).then((urls) => {
      if (token !== photoToken || !urls[path]) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (token !== photoToken) return;
        const want = FOTO.pic[0] / FOTO.pic[1], have = img.width / img.height;
        if (have > want) { tex.repeat.set(want / have, 1); tex.offset.set((1 - want / have) / 2, 0); }
        else { tex.repeat.set(1, have / want); tex.offset.set(0, (1 - have / want) / 2); }
        tex.image = img;
        tex.needsUpdate = true;
      };
      img.src = urls[path];
    }).catch(() => {});
    return tex;
  }

  /** Duvar eşyasının duvardaki matrisi: r = 0 arka duvar (+z'ye bakar), r = 1 sol duvar (+x'e bakar) */
  function wallMatrix(o, len, y) {
    const m = new THREE.Matrix4();
    if (o.r === 0) m.makeTranslation(o.x + len / 2, y, 0.03);
    else m.makeTranslation(0.03, y, o.z + len / 2).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
    return m;
  }

  /**
   * Odayı kur.
   * design: ev tasarımı (renk, neon, ic); sign: tabela yazısı (neon duvar yazısı); trophies: { yaris, drift, ev }
   */
  function show(design, { sign = '', trophies = null } = {}) {
    clear();
    photoToken++;
    const c = { ana: design.renk.ana, ikinci: design.renk.ikinci, vurgu: design.renk.vurgu, neon: design.neon.renk };
    neonLight.color.set(c.neon);

    const b = new MeshBuilder(), g = new MeshBuilder();
    // duvarlar + süpürgelik + tavan şeridi
    const wall = shade(c.ana, -0.28);
    b.box(ROOM.w / 2 - WALL_T / 2, 0, -WALL_T / 2, ROOM.w + WALL_T, ROOM.h, WALL_T, wall, { topColor: shade(wall, -0.1) });
    b.box(-WALL_T / 2, 0, ROOM.d / 2, WALL_T, ROOM.h, ROOM.d, shade(wall, -0.06), { topColor: shade(wall, -0.1) });
    b.box(ROOM.w / 2, 0, 0.03, ROOM.w, 0.16, 0.06, c.vurgu);
    b.box(0.03, 0, ROOM.d / 2, 0.06, 0.16, ROOM.d, c.vurgu);
    g.box(ROOM.w / 2, ROOM.h - 0.12, 0.04, ROOM.w, 0.06, 0.06, c.neon);
    g.box(0.04, ROOM.h - 0.12, ROOM.d / 2, 0.06, 0.06, ROOM.d, c.neon);
    // zemin kenarı (kesit)
    b.box(ROOM.w / 2, -0.35, ROOM.d / 2, ROOM.w, 0.35, ROOM.d, '#1c1030', { top: false });

    // kupa rafı: arka duvarda, eşyaların üstünde
    b.box(ROOM.w / 2, SHELF_Y, 0.17, ROOM.w - 0.8, 0.07, 0.3, '#6b4a32');
    const cups = [];
    if (trophies) {
      for (const k of ['ev', 'yaris', 'drift']) for (let i = 0; i < (trophies[k] || 0); i++) cups.push(k);
    }
    const shown = cups.slice(0, ROOM.shelfMax);
    const gap = (ROOM.w - 1.4) / Math.max(1, ROOM.shelfMax - 1);
    shown.forEach((k, i) => {
      const x = 0.7 + i * gap, y = SHELF_Y + 0.07, col = CUP_COLORS[k];
      b.box(x, y, 0.17, 0.26, 0.06, 0.24, '#2a1d3a');
      b.cylinder(x, y + 0.06, 0.17, 0.045, 0.07, 0.14, col, 8);
      b.cylinder(x, y + 0.2, 0.17, 0.2, 0.08, 0.32, col, 10);
      b.box(x - 0.23, y + 0.3, 0.17, 0.06, 0.13, 0.04, col);
      b.box(x + 0.23, y + 0.3, 0.17, 0.06, 0.13, 0.04, col);
    });

    const floorTex = floorTexture(shade(c.ikinci, -0.15), '#1b1130');
    disposables.push(floorTex);
    const floorMat = new THREE.MeshLambertMaterial({ map: floorTex });
    disposables.push(floorMat);
    const floorGeo = new THREE.PlaneGeometry(ROOM.w, ROOM.d);
    disposables.push(floorGeo);
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(ROOM.w / 2, 0, ROOM.d / 2);
    room.add(floor);

    let neonTex = null;
    for (const o of design.ic || []) {
      const it = ROOM_ITEMS.find((x) => x.id === o.t);
      if (!it) continue;
      if (o.t === 'neon') {
        if (!neonTex) {
          neonTex = canvasTexture(neonTextCanvas((sign || 'NEON SAHİL').toUpperCase(), c.neon, { width: 512, height: Math.round(512 * NEON.h / NEON.w) }));
          disposables.push(neonTex);
        }
        const mat = new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, depthWrite: false });
        const geo = new THREE.PlaneGeometry(NEON.w, NEON.h);
        disposables.push(mat, geo);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.applyMatrix4(wallMatrix(o, it.len, NEON.y));
        mesh.renderOrder = 2;
        room.add(mesh);
        continue;
      }
      if (o.t === 'foto') {
        const fm = new MeshBuilder();
        fm.box(0, -FOTO.h / 2, 0.02, FOTO.w, FOTO.h, 0.05, c.vurgu);
        append(b, fm, wallMatrix(o, it.len, FOTO.y));
        const mat = new THREE.MeshBasicMaterial({ map: photoTexture(o.foto), color: 0xe8e8e8 });
        const geo = new THREE.PlaneGeometry(FOTO.pic[0], FOTO.pic[1]);
        disposables.push(mat, geo);
        const pic = new THREE.Mesh(geo, mat);
        pic.applyMatrix4(wallMatrix(o, it.len, FOTO.y).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.05)));
        room.add(pic);
        continue;
      }
      const sb = new MeshBuilder(), sg = new MeshBuilder();
      MODELS[o.t](sb, sg, c);
      const f = o.r % 2 ? { w: it.d, d: it.w } : { w: it.w, d: it.d };
      const m = new THREE.Matrix4().makeTranslation(o.x + f.w / 2, 0, o.z + f.d / 2)
        .multiply(new THREE.Matrix4().makeRotationY((o.r * Math.PI) / 2));
      append(b, sb, m);
      append(g, sg, m);
    }

    const bodyMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const bodyGeo = b.build();
    disposables.push(bodyMat, bodyGeo);
    room.add(new THREE.Mesh(bodyGeo, bodyMat));
    if (!g.empty) {
      glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
      const glowGeo = g.build();
      disposables.push(glowMat, glowGeo);
      room.add(new THREE.Mesh(glowGeo, glowMat));
    }
    const hasScreen = (design.ic || []).some((o) => o.t === 'tv' || o.t === 'arcade');
    screenLight.visible = hasScreen;
    const tv = (design.ic || []).find((o) => o.t === 'tv' || o.t === 'arcade');
    if (tv) screenLight.position.set(tv.x + 0.5, 1.3, tv.z + 1.2);
  }

  function placeCamera() {
    const cv = engine.renderer.domElement;
    const w = cv.clientWidth || 1, h = cv.clientHeight || 1;
    const aspect = w / h;
    if (Math.abs(camera.aspect - aspect) > 0.001) { camera.aspect = aspect; camera.updateProjectionMatrix(); }
    // dar (dikey) ekranda odanın tamamı sığsın diye uzaklaş
    const half = Math.tan(THREE.MathUtils.degToRad(ROOM.view.fov / 2));
    const r = Math.max(ROOM.view.radius, 5.8 / (half * Math.min(aspect, 1.6))) * orbit.zoom;
    const s = Math.sin(orbit.phi);
    camera.position.set(target.x + r * s * Math.sin(orbit.theta), target.y + r * Math.cos(orbit.phi), target.z + r * s * Math.cos(orbit.theta));
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }

  function update(dt, t) {
    placeCamera();
    if (q !== 'low') {
      neonLight.intensity = 14 + Math.sin(t * 2.2) * 2;
      if (glowMat) glowMat.color.setScalar(0.92 + Math.sin(t * 23) * 0.04 + Math.sin(t * 3.1) * 0.04);
    } else if (glowMat) glowMat.color.setScalar(1);
  }

  return {
    scene, camera, show,
    get active() { return active; },
    /** Motorun çizdiği sahneyi değiştir: içeri gir / dışarı çık */
    enter() {
      if (active) return;
      active = true;
      orbit.theta = ROOM.view.theta; orbit.phi = ROOM.view.phi; orbit.zoom = 1;
      placeCamera();
      engine.setView({ scene, camera });
      engine.limitFps('ic', ROOM.fps);
    },
    exit() {
      if (!active) return;
      active = false;
      engine.setView(null);
      engine.limitFps('ic', null);
      camera.clearViewOffset();
      photoToken++;
      clear();
    },
    update,
    orbitBy(dTheta, dPhi) {
      orbit.theta = THREE.MathUtils.clamp(orbit.theta + dTheta, ROOM.view.min, ROOM.view.max);
      orbit.phi = THREE.MathUtils.clamp(orbit.phi + dPhi, 0.62, 1.2);
    },
    dolly(f) { orbit.zoom = THREE.MathUtils.clamp(orbit.zoom * f, 0.6, 1.4); },
    pan() {},
    setQuality(nq) { q = nq; applyQuality(); },
  };
}
