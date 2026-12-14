// Arcade araba fiziği: eğlenceli, affedici, hafif drift.
// Ayarlar src/config/car.js'te.
import { CAR } from '../config/car.js';
import { isDrivable } from '../city/map.js';

export class CarPhysics {
  constructor(x = 0, z = 0, heading = 0) {
    this.x = x; this.z = z;
    this.heading = heading;   // radyan; 0 = +z yönü
    this.vx = 0; this.vz = 0; // dünya hızı
    this.speed = 0;           // ileri yöndeki hız (işaretli)
    this.drifting = false;
    this.hit = 0;             // son çarpışmanın şiddeti (titreşim için)
  }

  get forward() { return [Math.sin(this.heading), Math.cos(this.heading)]; }

  /**
   * input: { steer: -1..1 (sağ +), throttle: 0..1, brake: 0..1 }
   * colliders: [{x1,x2,z1,z2}]
   */
  step(dt, input, colliders) {
    const [fx, fz] = this.forward;
    const rx = fz, rz = -fx; // sağ yön (heading'e göre)
    let fwd = this.vx * fx + this.vz * fz;
    let lat = this.vx * rx + this.vz * rz;

    // --- ileri/geri ---
    if (input.throttle > 0) {
      if (fwd < -0.5) fwd += CAR.brake * input.throttle * dt;
      else fwd += CAR.accel * input.throttle * (1 - Math.max(0, fwd) / (CAR.maxSpeed * 1.05)) * dt;
    }
    if (input.brake > 0) {
      if (fwd > 0.5) fwd -= CAR.brake * input.brake * dt;
      else fwd -= CAR.reverseAccel * input.brake * dt;
    }
    if (!input.throttle && !input.brake) {
      const r = CAR.rolling * dt;
      fwd = Math.abs(fwd) <= r ? 0 : fwd - Math.sign(fwd) * r;
    }
    fwd -= fwd * CAR.drag * 0.02 * Math.abs(fwd) * dt;
    fwd = Math.max(-CAR.maxReverse, Math.min(CAR.maxSpeed, fwd));

    // --- direksiyon ---
    const speedK = Math.min(1, Math.abs(fwd) / 6); // dururken dönmez
    const highK = 1 - CAR.steerAtSpeed * Math.min(1, Math.abs(fwd) / CAR.maxSpeed);
    this.drifting = Math.abs(fwd) > CAR.driftMinSpeed && Math.abs(input.steer) > 0.7 && (input.brake > 0 || Math.abs(lat) > 4);
    const boost = this.drifting ? CAR.driftSteerBoost : 1;
    this.heading -= input.steer * CAR.steerRate * speedK * highK * boost * Math.sign(fwd || 1) * dt;

    // --- yanal tutuş (kayma) ---
    const grip = this.drifting ? CAR.driftGrip : CAR.grip;
    lat -= lat * Math.min(1, grip * dt);

     // yeni yönle hız vektörünü kur
    const [nfx, nfz] = this.forward;
    const nrx = nfz, nrz = -nfx;
    this.vx = nfx * fwd + nrx * lat;
    this.vz = nfz * fwd + nrz * lat;

    // --- hareket + çarpışma ---
    this.hit = 0;
    const steps = Math.ceil((Math.hypot(this.vx, this.vz) * dt) / 1.0) || 1;
    for (let i = 0; i < steps; i++) {
      const nx = this.x + (this.vx * dt) / steps;
      const nz = this.z + (this.vz * dt) / steps;
      this.moveTo(nx, nz, colliders);
    }
    this.speed = this.vx * nfx + this.vz * nfz;
  }

  moveTo(nx, nz, colliders) {
    const R = CAR.collisionRadius;
    // deniz/kanal: her eksen ayrı denenir → kıyı boyunca kayar
    if (!isDrivable(nx, nz)) {
      if (isDrivable(nx, this.z)) nz = this.z;
      else if (isDrivable(this.x, nz)) nx = this.x;
      else { this.bounce(1, 1); return; }
      this.hit = Math.max(this.hit, 0.3);
    }
    for (const c of colliders) {
      if (nx + R < c.x1 || nx - R > c.x2 || nz + R < c.z1 || nz - R > c.z2) continue;
      // en yakın noktaya göre itme
      const cx = Math.max(c.x1, Math.min(nx, c.x2));
      const cz = Math.max(c.z1, Math.min(nz, c.z2));
      let dx = nx - cx, dz = nz - cz;
      let d = Math.hypot(dx, dz);
      if (d >= R) continue;
      if (d < 1e-4) { // merkez kutunun içinde: en kısa kenardan çık
        const opts = [[nx - c.x1, -1, 0], [c.x2 - nx, 1, 0], [nz - c.z1, 0, -1], [c.z2 - nz, 0, 1]].sort((a, b) => a[0] - b[0]);
        dx = opts[0][1]; dz = opts[0][2]; d = 0;
        nx += dx * (opts[0][0] + R); nz += dz * (opts[0][0] + R);
      } else {
        dx /= d; dz /= d;
        nx += dx * (R - d); nz += dz * (R - d);
      }
      // hızın duvara dik bileşeni geri seker
      const vn = this.vx * dx + this.vz * dz;
      if (vn < 0) {
        this.hit = Math.max(this.hit, -vn);
        this.vx -= (1 + CAR.bounce) * vn * dx;
        this.vz -= (1 + CAR.bounce) * vn * dz;
        this.vx *= CAR.wallFriction + (1 - CAR.wallFriction) * 0.5;
        this.vz *= CAR.wallFriction + (1 - CAR.wallFriction) * 0.5;
      }
    }
    this.x = nx; this.z = nz;
  }

  bounce() {
    this.hit = Math.max(this.hit, Math.hypot(this.vx, this.vz));
    this.vx *= -CAR.bounce; this.vz *= -CAR.bounce;
  }
}

/** Çarpışma kontrolünü hızlandırmak için basit ızgara */
export class ColliderGrid {
  constructor(rects, cell = 40) {
    this.cell = cell;
    this.map = new Map();
    for (const r of rects) {
      for (let gx = Math.floor(r.x1 / cell); gx <= Math.floor(r.x2 / cell); gx++) {
        for (let gz = Math.floor(r.z1 / cell); gz <= Math.floor(r.z2 / cell); gz++) {
          const k = `${gx},${gz}`;
          if (!this.map.has(k)) this.map.set(k, []);
          this.map.get(k).push(r);
        }
      }
    }
  }
  near(x, z) {
    const out = new Set();
    const c = this.cell;
    for (let gx = Math.floor((x - 6) / c); gx <= Math.floor((x + 6) / c); gx++) {
      for (let gz = Math.floor((z - 6) / c); gz <= Math.floor((z + 6) / c); gz++) {
        const l = this.map.get(`${gx},${gz}`);
        if (l) l.forEach((r) => out.add(r));
      }
    }
    return [...out];
  }
}
