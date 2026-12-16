// Pistin neon kapıları: iki direk + üst çubuk. Sıradaki kapı parlar, geçilenler söner.
import * as THREE from 'three';
import { RACE } from '../config/race.js';

const POLE = new THREE.BoxGeometry(0.7, 7.5, 0.7);
const BAR = new THREE.BoxGeometry(1, 0.7, 0.7);
const RING = new THREE.RingGeometry(RACE.gateRadius - 1.2, RACE.gateRadius - 0.4, 48).rotateX(-Math.PI / 2);

export function createGates(track, gates) {
  const group = new THREE.Group();
  const color = new THREE.Color(track.color);
  const span = RACE.halfWidth - 1.5;
  const items = gates.map(([x, z], i) => {
    // kapının yönü: önceki ve sonraki kapıyı birleştiren çizgiye dik
    const p = gates[(i - 1 + gates.length) % gates.length], n = gates[(i + 1) % gates.length];
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = Math.atan2(n[0] - p[0], n[1] - p[1]);
    const mat = new THREE.MeshBasicMaterial({ color: i === 0 ? 0xffffff : color, transparent: true, opacity: 0.9, fog: false });
    const l = new THREE.Mesh(POLE, mat); l.position.set(-span, 3.75, 0);
    const r = new THREE.Mesh(POLE, mat); r.position.set(span, 3.75, 0);
    const top = new THREE.Mesh(BAR, mat); top.scale.x = span * 2 + 0.7; top.position.y = 7.5;
    const ring = new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    ring.position.y = 0.15;
    g.add(l, r, top, ring);
    if (i === 0) {
      // başlangıç/bitiş: damalı bayrak çubuğu
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 8;
      const c = cv.getContext('2d');
      for (let k = 0; k < 16; k++) for (let j = 0; j < 2; j++) { c.fillStyle = (k + j) % 2 ? '#111' : '#fff'; c.fillRect(k * 4, j * 4, 4, 4); }
      const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(span * 2, 1.4), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, fog: false }));
      flag.position.y = 6.6;
      g.add(flag);
    }
    group.add(g);
    return { g, mat, ring };
  });

  let next = 1;
  let t = 0;
  return {
    group,
    setNext(i) { next = i; },
    update(dt) {
      t += dt;
      const pulse = 0.5 + 0.5 * Math.sin(t * 6);
      items.forEach((it, i) => {
        const isNext = i === next;
        it.mat.opacity = isNext ? 1 : 0.35;
        it.g.scale.setScalar(isNext ? 1 + pulse * 0.06 : 1);
        it.ring.material.opacity = isNext ? 0.35 + pulse * 0.4 : 0;
      });
    },
    dispose() {
      group.removeFromParent();
      items.forEach((it) => { it.mat.dispose(); it.ring.material.dispose(); });
    },
  };
}
