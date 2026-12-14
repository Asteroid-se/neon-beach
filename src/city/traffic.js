// Basit NPC trafiği (tek InstancedMesh) ve denizde süzülen tekneler.
import * as THREE from 'three';
import { TRAFFIC_LOOPS, SHORE_X, rng } from './map.js';
import { carGeometry, lightsGeometry } from './car-model.js';
import { MeshBuilder } from './builder.js';

const NPC_COLORS = ['#ffffff', '#ffd23f', '#2de2e6', '#ff6c11', '#b388ff', '#3df58b', '#f2f2f2', '#ff8fab', '#4d7cff'];

function loopInfo(pts) {
  const segs = [];
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segs.push({ a, b, len, start: total });
    total += len;
  }
  return { segs, total };
}

export function createTraffic({ count, boats: boatCount }) {
  const group = new THREE.Group();
  const r = rng(77);
  const loops = TRAFFIC_LOOPS.map(loopInfo);
  const MAX = 12;

  const bodyMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const body = new THREE.InstancedMesh(carGeometry(), bodyMat, MAX);
  const lights = new THREE.InstancedMesh(lightsGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true }), MAX);
  const col = new THREE.Color();
  const cars = [];
  for (let i = 0; i < MAX; i++) {
    const loop = loops[i % loops.length];
    cars.push({ loop, d: r() * loop.total, speed: 9 + r() * 7, heading: 0 });
    body.setColorAt(i, col.set(NPC_COLORS[i % NPC_COLORS.length]));
  }
  body.frustumCulled = false; lights.frustumCulled = false;
  group.add(body, lights);

  // Tekneler
  const bb = new MeshBuilder();
  bb.box(0, 0, 0, 3.4, 1.2, 9, '#ffffff');
  bb.box(0, 0, 4.2, 2.4, 1.2, 1.6, '#ffffff');
  bb.box(0, 1.2, -0.8, 2.6, 1.3, 3.2, '#2de2e6');
  bb.box(0, 0.5, 0, 3.45, 0.25, 9.05, '#ff3cac', { top: false });
  const boatMesh = new THREE.InstancedMesh(bb.build(), new THREE.MeshLambertMaterial({ vertexColors: true }), 4);
  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });
  const wakeGeo = new THREE.PlaneGeometry(4, 18); wakeGeo.rotateX(-Math.PI / 2); wakeGeo.translate(0, 0, -12);
  const wakes = new THREE.InstancedMesh(wakeGeo, wakeMat, 4);
  const boats = [];
  for (let i = 0; i < 4; i++) {
    boats.push({ cx: SHORE_X + 70 + r() * 90, cz: -140 + i * 95 + r() * 30, rx: 30 + r() * 40, rz: 40 + r() * 50, w: (0.04 + r() * 0.04) * (i % 2 ? 1 : -1), p: r() * 6.28 });
  }
  boatMesh.frustumCulled = false; wakes.frustumCulled = false;
  group.add(boatMesh, wakes);

  let active = Math.min(count, MAX);
  let activeBoats = Math.min(boatCount, 4);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), carScale = new THREE.Vector3(1.25, 1.25, 1.25), up = new THREE.Vector3(0, 1, 0);

  function update(dt, t) {
    body.count = active; lights.count = active;
    for (let i = 0; i < active; i++) {
      const c = cars[i];
      c.d = (c.d + c.speed * dt) % c.loop.total;
      const s = c.loop.segs.find((sg) => c.d >= sg.start && c.d < sg.start + sg.len) || c.loop.segs[0];
      const k = (c.d - s.start) / s.len;
      const x = s.a[0] + (s.b[0] - s.a[0]) * k;
      const z = s.a[1] + (s.b[1] - s.a[1]) * k;
      const target = Math.atan2(s.b[0] - s.a[0], s.b[1] - s.a[1]);
      let dh = target - c.heading;
      dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      c.heading += dh * Math.min(1, dt * 6);
      q.setFromAxisAngle(up, c.heading);
      m.compose(p.set(x, 0, z), q, carScale);
      body.setMatrixAt(i, m);
      lights.setMatrixAt(i, m);
    }
    body.instanceMatrix.needsUpdate = true;
    lights.instanceMatrix.needsUpdate = true;
    if (body.instanceColor) body.instanceColor.needsUpdate = false;

    boatMesh.count = activeBoats; wakes.count = activeBoats;
    for (let i = 0; i < activeBoats; i++) {
      const b = boats[i];
      const a = b.p + t * b.w;
      const x = b.cx + Math.cos(a) * b.rx, z = b.cz + Math.sin(a) * b.rz;
      const dx = -Math.sin(a) * b.rx * b.w, dz = Math.cos(a) * b.rz * b.w;
      q.setFromAxisAngle(up, Math.atan2(dx, dz));
      m.compose(p.set(x, -0.9 + Math.sin(t * 1.6 + i) * 0.15, z), q, one);
      boatMesh.setMatrixAt(i, m);
      m.compose(p.set(x, -1.05, z), q, one);
      wakes.setMatrixAt(i, m);
    }
    boatMesh.instanceMatrix.needsUpdate = true;
    wakes.instanceMatrix.needsUpdate = true;
  }

  return {
    group, update,
    setCounts(n, nb) { active = Math.min(n, MAX); activeBoats = Math.min(nb, 4); },
    /** Arabaların konumları (minimap için) */
    positions() {
      const out = [];
      for (let i = 0; i < active; i++) {
        body.getMatrixAt(i, m);
        p.setFromMatrixPosition(m);
        out.push([p.x, p.z]);
      }
      return out;
    },
  };
}
