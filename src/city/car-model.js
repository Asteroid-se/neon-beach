// 80'ler tarzı alçak spor araba — tamamen kodla üretilir (dışarıdan model yok).
import * as THREE from 'three';
import { MeshBuilder } from './builder.js';

/** Arabanın gövde geometrisi (renk sonradan instance/material ile verilir) */
export function carGeometry() {
  const b = new MeshBuilder();
  const W = '#ffffff'; // gövde: beyaz vertex rengi × materyal rengi
  // Araba +z yönüne bakar. Uzunluk 4.6, genişlik 2.
  b.box(0, 0.35, 0, 2.0, 0.55, 4.6, W);              // alt gövde
  b.box(0, 0.9, 0.35, 1.9, 0.12, 2.0, W);            // kaput yüzeyi
  b.box(0, 0.9, -0.45, 1.6, 0.55, 1.7, '#1a1030');   // kabin (koyu cam)
  b.box(0, 1.45, -0.55, 1.5, 0.08, 1.3, W);          // tavan
  b.box(0, 0.9, -2.15, 2.0, 0.1, 0.35, '#1a1030');   // spoyler
  for (const x of [-0.85, 0.85]) b.box(x, 0.9, -2.15, 0.12, 0.25, 0.2, '#1a1030');
  // tekerler
  for (const [x, z] of [[-1.02, 1.45], [1.02, 1.45], [-1.02, -1.45], [1.02, -1.45]]) {
    b.box(x, 0, z, 0.3, 0.7, 0.85, '#111111');
  }
  // yan şerit (80'ler)
  for (const x of [-1.005, 1.005]) b.box(x, 0.6, 0, 0.02, 0.12, 4.2, '#ff3cac', { top: false });
  return b.build();
}

/** Far ve stop lambaları (parlak, ışıktan etkilenmez) */
export function lightsGeometry() {
  const b = new MeshBuilder();
  for (const x of [-0.65, 0.65]) {
    b.box(x, 0.6, 2.31, 0.5, 0.18, 0.02, '#fff6d0');
    b.box(x, 0.6, -2.31, 0.6, 0.16, 0.02, '#ff2040');
  }
  return b.build();
}

/** Oyuncu/çevrimiçi üye arabası: grup döndürür */
export function makeCar(color = '#ff3cac', { glowTex, underglow = true } = {}) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(sharedGeo().body, new THREE.MeshLambertMaterial({ vertexColors: true, color }));
  const lights = new THREE.Mesh(sharedGeo().lights, new THREE.MeshBasicMaterial({ vertexColors: true }));
  g.add(body, lights);
  if (underglow && glowTex) {
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 7.5),
      new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.06;
    g.add(glow);
    g.userData.glow = glow;
  }
  // farların yere düşen ışığı
  if (glowTex) {
    const beam = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 9),
      new THREE.MeshBasicMaterial({ map: glowTex, color: 0xfff1c0, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(0, 0.07, 6);
    g.add(beam);
    g.userData.beam = beam;
  }
  g.userData.body = body;
  g.scale.setScalar(1.25); // izometrik uzaklıkta okunaklı olsun
  return g;
}

let _shared;
function sharedGeo() {
  if (!_shared) _shared = { body: carGeometry(), lights: lightsGeometry() };
  return _shared;
}
