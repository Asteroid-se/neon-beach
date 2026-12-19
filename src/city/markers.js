// Haritadaki etkileşim noktaları (yerde parlayan halka + simge) ve "Oraya git" oku.
import * as THREE from 'three';
import { iconCanvas, canvasTexture } from './textures.js';

export function createMarkers({ glowTex }) {
  const group = new THREE.Group();
  const items = new Map(); // id → { obj, x, z, radius, ... }
  const ringGeo = new THREE.RingGeometry(4.2, 5, 40);
  ringGeo.rotateX(-Math.PI / 2);
  const discGeo = new THREE.PlaneGeometry(12, 12);
  discGeo.rotateX(-Math.PI / 2);
  const iconCache = new Map();

  function iconTex(emoji, color) {
    const k = emoji + color;
    if (!iconCache.has(k)) iconCache.set(k, canvasTexture(iconCanvas(emoji, color)));
    return iconCache.get(k);
  }

  function add({ id, x, z, emoji, color = '#2de2e6', label, action, radius = 7, small = false }) {
    remove(id);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false }));
    ring.position.y = 0.12;
    const disc = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
    disc.position.y = 0.1;
    const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTex(emoji, color), depthWrite: false, fog: false }));
    const sc = small ? 4.5 : 6;
    icon.scale.set(sc, sc, 1);
    icon.position.y = small ? 6 : 8;
    icon.renderOrder = 4;
    g.add(ring, disc, icon);
    if (small) ring.scale.setScalar(0.7);
    group.add(g);
    items.set(id, { id, obj: g, icon, ring, disc, x, z, radius, label, action, emoji, color, phase: Math.random() * 6 });
  }

  function remove(id) {
    const it = items.get(id);
    if (!it) return;
    group.remove(it.obj);
    // her işaretin kendi malzemeleri var (dokular önbellekte, paylaşılıyor: onlara dokunma)
    it.ring.material.dispose();
    it.disc.material.dispose();
    it.icon.material.dispose();
    items.delete(id);
  }

  function removeWhere(pred) {
    for (const id of [...items.keys()]) if (pred(id)) remove(id);
  }

  /** Araba hangi işaretin içinde? */
  function nearest(x, z) {
    let best = null, bd = Infinity;
    for (const it of items.values()) {
      if (!it.action) continue;
      const d = Math.hypot(it.x - x, it.z - z);
      if (d < it.radius && d < bd) { best = it; bd = d; }
    }
    return best;
  }

  // ---- Navigasyon oku ----
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 3.2); arrowShape.lineTo(2, 0.4); arrowShape.lineTo(0.7, 0.4);
  arrowShape.lineTo(0.7, -2); arrowShape.lineTo(-0.7, -2); arrowShape.lineTo(-0.7, 0.4); arrowShape.lineTo(-2, 0.4);
  const arrowGeo = new THREE.ExtrudeGeometry(arrowShape, { depth: 0.5, bevelEnabled: false });
  arrowGeo.rotateX(-Math.PI / 2); // yerde yatık, +z yönünü göstersin
  arrowGeo.rotateY(Math.PI);
  const arrow = new THREE.Mesh(arrowGeo, new THREE.MeshBasicMaterial({ color: 0xf9c80e, fog: false }));
  arrow.visible = false;
  arrow.renderOrder = 5;
  group.add(arrow);
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(2.5, 2.5, 60, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xf9c80e, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
  );
  beacon.geometry.translate(0, 30, 0);
  beacon.visible = false;
  group.add(beacon);
  let nav = null;

  function setNav(target) {
    nav = target;
    arrow.visible = !!target;
    beacon.visible = !!target;
    if (target) beacon.position.set(target.x, 0, target.z);
  }

  function update(dt, t, car) {
    for (const it of items.values()) {
      it.icon.position.y = (it.icon.scale.x < 5 ? 6 : 8) + Math.sin(t * 2 + it.phase) * 0.6;
      it.ring.rotation.y = t * 0.6;
    }
    if (nav && car) {
      const dx = nav.x - car.x, dz = nav.z - car.z;
      const d = Math.hypot(dx, dz);
      arrow.position.set(car.x + (dx / (d || 1)) * 7, 4.5 + Math.sin(t * 4) * 0.3, car.z + (dz / (d || 1)) * 7);
      arrow.rotation.y = Math.atan2(dx, dz);
      return d;
    }
    return null;
  }

  return { group, add, remove, removeWhere, nearest, setNav, get nav() { return nav; }, update, items };
}
