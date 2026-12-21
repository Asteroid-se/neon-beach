// Kamera düzeneği: 3 mod.
//  sehir: izometrik, 90° adımlarla döner, sınırlı yakınlaşır
//  takip: arabanın arkasında alçak açı, hızlandıkça geri çekilir
//  foto : serbest yörünge kamerası (oyun dururken)
import * as THREE from 'three';
import { CAMERA, CAMERA_MODES, CHASE, PHOTO } from '../config/car.js';
import { HOUSE, GARDEN } from '../config/safehouse.js';

const MODE_KEY = 'ns_cam_mode';
const YAW_KEY = 'ns_cam_yaw';
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createCameraRig(camera) {
  const baseDir = new THREE.Vector3(-1, CAMERA.height, 1).normalize();
  const target = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const chasePos = new THREE.Vector3();
  const chaseLook = new THREE.Vector3();
  let layout = { distance: CAMERA.distancePortrait, fov: CAMERA.fovPortrait };
  let quality = 'high';

  // sehir modu
  let step = Number(localStorage.getItem(YAW_KEY)) || 0; // 90° adım sayısı
  let yaw = step * (Math.PI / 2);
  let anim = null; // { from, to, t }
  let zoom = 1;

  // foto modu
  const pivot = new THREE.Vector3();
  const orbit = { theta: 0, phi: 0.8, radius: 40 };

  let mode = localStorage.getItem(MODE_KEY) === 'takip' ? 'takip' : 'sehir';
  let prevMode = mode;
  let chaseReady = false;
  const listeners = new Set();
  const emit = () => listeners.forEach((f) => f(api));

  function setLayout(l) { layout = l; }

  function rotate(dirSign) {
    if (mode !== 'sehir') return;
    step += dirSign;
    localStorage.setItem(YAW_KEY, String(((step % 4) + 4) % 4));
    anim = { from: yaw, to: step * (Math.PI / 2), t: 0 };
    emit();
  }

  function setZoom(z) {
    zoom = THREE.MathUtils.clamp(z, CAMERA_MODES.zoomMin, CAMERA_MODES.zoomMax);
  }

  function resetView() {
    zoom = 1;
    if (step % 4 !== 0) {
      // en kısa yoldan sıfıra dön
      const k = ((step % 4) + 4) % 4;
      step += k <= 2 ? -k : 4 - k;
      localStorage.setItem(YAW_KEY, '0');
      anim = { from: yaw, to: step * (Math.PI / 2), t: 0 };
    }
    emit();
  }

  function setMode(m) {
    if (m === mode) return;
    if (m === 'foto') {
      prevMode = mode;
      // mevcut kamera konumundan yörüngeye geç
      pivot.copy(target);
      const off = camera.position.clone().sub(pivot);
      orbit.radius = THREE.MathUtils.clamp(off.length(), PHOTO.minRadius, PHOTO.maxRadius);
      orbit.phi = THREE.MathUtils.clamp(Math.acos(off.y / off.length()), PHOTO.minPhi, PHOTO.maxPhi);
      orbit.theta = Math.atan2(off.x, off.z);
    } else {
      localStorage.setItem(MODE_KEY, m);
    }
    if (m === 'takip') chaseReady = false;
    mode = m;
    emit();
  }

  function exitPhoto() { setMode(prevMode === 'foto' ? 'sehir' : prevMode); }

  /** Garaj: arabaya yakın, hafif alçak açıdan yörünge (çıkış: exitPhoto) */
  function showroom(car) {
    setMode('foto');
    pivot.set(car.x, 1.1, car.z);
    orbit.radius = 15;
    orbit.phi = 1.1;
    orbit.theta = car.heading + 2.4; // sol arka çapraz: plaka ve spoiler görünsün
  }

  /** Safehouse editörü: evin çevresinde yörünge (çıkış: exitPhoto) */
  /** keepAngle: kullanıcının çevirdiği açı kalsın, sadece mesafe ve yükseklik ev boyuna uysun */
  function houseView({ x, z, facing, height, keepAngle = false, garden = false }) {
    if (mode !== 'foto') setMode('foto');
    if (garden) { // bahçe: harita gibi, yol aşağıda ev yukarıda
      const g = GARDEN.view;
      pivot.set(x + Math.sin(facing) * g.center, 1, z + Math.cos(facing) * g.center);
      orbit.radius = g.radius;
      orbit.phi = g.phi;
      orbit.theta = facing;
      return;
    }
    const v = HOUSE.view;
    pivot.set(x, Math.max(3, height * v.pivot), z);
    orbit.radius = Math.min(PHOTO.maxRadius, v.radius + height * v.perHeight);
    if (keepAngle) return;
    orbit.phi = v.phi;
    orbit.theta = facing + v.turn; // ön cephe ve bir yan görünsün
  }

  /** car: { x, z, vx, vz, heading, speed } */
  function update(dt, car, snap = false) {
    if (anim) {
      anim.t = Math.min(1, anim.t + dt / CAMERA_MODES.rotateTime);
      yaw = anim.from + (anim.to - anim.from) * easeInOut(anim.t);
      if (anim.t >= 1) { yaw = anim.to; anim = null; emit(); }
    }
    const k = snap ? 1 : 1 - Math.exp(-CAMERA.smooth * dt);
    const ax = car.x + car.vx * CAMERA.lookAhead, az = car.z + car.vz * CAMERA.lookAhead;
    target.x += (ax - target.x) * k;
    target.z += (az - target.z) * k;
    target.y = 0;

    if (mode === 'sehir') {
      dir.copy(baseDir).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
      camera.position.copy(target).addScaledVector(dir, layout.distance * zoom);
      camera.lookAt(target);
      setLens(layout.fov, 900);
    } else if (mode === 'takip') {
      const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
      const sp = Math.abs(car.speed || 0);
      const d = CHASE.distance + sp * CHASE.distancePerSpeed;
      const h = CHASE.height + sp * CHASE.heightPerSpeed;
      const want = new THREE.Vector3(car.x - fx * d, h, car.z - fz * d);
      const look = new THREE.Vector3(car.x + fx * CHASE.lookAhead, 1.4, car.z + fz * CHASE.lookAhead);
      const c = snap || !chaseReady ? 1 : 1 - Math.exp(-CHASE.smooth * dt);
      chasePos.lerp(want, c);
      chaseLook.lerp(look, snap || !chaseReady ? 1 : Math.min(1, c * 1.6));
      chaseReady = true;
      camera.position.copy(chasePos);
      camera.lookAt(chaseLook);
      setLens(CHASE.fov + sp * CHASE.fovPerSpeed, quality === 'low' ? CHASE.farLow : CHASE.farHigh);
    } else {
      const s = Math.sin(orbit.phi);
      camera.position.set(
        pivot.x + orbit.radius * s * Math.sin(orbit.theta),
        pivot.y + orbit.radius * Math.cos(orbit.phi),
        pivot.z + orbit.radius * s * Math.cos(orbit.theta),
      );
      camera.lookAt(pivot);
      setLens(layout.fov, 900);
    }
  }

  function setLens(fov, far) {
    if (Math.abs(camera.fov - fov) > 0.05 || camera.far !== far) {
      camera.fov = fov; camera.far = far;
      camera.updateProjectionMatrix();
    }
  }

  // ---- foto modu hareketleri ----
  function orbitBy(dTheta, dPhi) {
    orbit.theta += dTheta;
    orbit.phi = THREE.MathUtils.clamp(orbit.phi + dPhi, PHOTO.minPhi, PHOTO.maxPhi);
  }
  function dolly(factor) {
    orbit.radius = THREE.MathUtils.clamp(orbit.radius * factor, PHOTO.minRadius, PHOTO.maxRadius);
  }
  function pan(dxPx, dyPx, viewH) {
    // ekran pikselini dünya birimine çevir (pivot uzaklığında)
    const worldPerPx = (2 * orbit.radius * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / viewH;
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
    pivot.addScaledVector(right, -dxPx * worldPerPx);
    pivot.addScaledVector(fwd, dyPx * worldPerPx);
    pivot.y = THREE.MathUtils.clamp(pivot.y, 0, 40);
  }

  /** Mini harita dönüşü: kameranın baktığı yön haritada yukarıda olsun */
  function mapRotation() {
    const f = new THREE.Vector3(); camera.getWorldDirection(f);
    if (Math.hypot(f.x, f.z) < 1e-3) return -Math.PI / 4;
    return -Math.atan2(f.x, -f.z);
  }

  /** Tabelaların yönü: 90° adımına göre iki köşegenden biri (iki yüzlü tabelalar) */
  function facing() {
    const k = ((Math.round(yaw / (Math.PI / 2)) % 2) + 2) % 2;
    return -Math.PI / 4 + k * (Math.PI / 2);
  }

  const api = {
    update, setLayout, rotate, setZoom, resetView, setMode, exitPhoto, showroom, houseView,
    orbitBy, dolly, pan, mapRotation, facing,
    setQuality(q) { quality = q; },
    get mode() { return mode; },
    get zoom() { return zoom; },
    get yaw() { return yaw; },
    get rotating() { return !!anim; },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
  return api;
}
