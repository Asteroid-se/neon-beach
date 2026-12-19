// Tur yarışı denetleyicisi: geri sayım, kapılar, pist dışı cezası, 10 Hz örnekleme,
// hayalet araba ve tur gönderimi. Sunucu her turu örneklerden yeniden hesaplar.
import * as THREE from 'three';
import { RACE, trackById, trackGates, trackStart } from '../config/race.js';
import { isOffTrack, encodeGhost, decodeGhost, ghostAt } from './geometry.js';
import { createGates } from './gates.js';
import { startSession, submitLap, loadGhost } from './data.js';
import { makeCar } from '../city/car-model.js';
import { state } from '../lib/state.js';

const STEP = 1 / RACE.sampleHz;
const up = new THREE.Vector3(0, 1, 0);

function ghostCar(glowTex) {
  const g = makeCar('#9fe8ff', { glowTex, underglow: false, plate: false });
  g.traverse((o) => {
    if (o.material) {
      o.material = o.material.clone();
      o.material.transparent = true;
      o.material.opacity = 0.38;
      o.material.depthWrite = false;
    }
  });
  if (g.userData.beam) g.userData.beam.visible = false;
  g.visible = false;
  return g;
}

export function createRace({ scene, glowTex, emit }) {
  let s = null; // aktif oturum
  const ghostObj = ghostCar(glowTex);
  scene.add(ghostObj);

  function newLap(x, z, h) {
    s.lap = { t: 0, nextSample: STEP, samples: [[x, z, h]], penalty: 0, next: 1, last: 0, invalid: false, prev: { x, z } };
    s.gates.setNext(1);
  }

  async function finishLap(p) {
    const lap = s.lap;
    const f = Math.max(1, Math.min(100, Math.round((lap.t - (lap.nextSample - STEP)) * 1000)));
    lap.samples.push([p.x, p.z, p.heading]);
    if (isOffTrack(s.track.path, p.x, p.z)) lap.penalty += f;
    const raw = (lap.samples.length - 2) * 100 + f;
    const entry = { n: s.laps.length + 1, raw, penalty: lap.penalty, total: raw + lap.penalty, valid: !lap.invalid, status: 'bekliyor' };
    s.laps.push(entry);
    const ghost = encodeGhost(lap.samples, f);
    const sess = s;
    newLap(p.x, p.z, p.heading);
    emit('race', { type: 'lap', lap: entry });
    if (!entry.valid) { entry.status = 'gecersiz'; return; }
    if (raw > RACE.maxLapSec * 1000) { entry.status = 'gecersiz'; entry.valid = false; return; }
    try {
      const res = await submitLap(sess.sessionId, ghost);
      entry.total = res.total_ms; entry.penalty = res.penalty_ms;
      entry.status = 'kaydedildi'; entry.pb = res.kisisel_rekor; entry.rekor = res.grup_rekoru;
      if (res.kisisel_rekor && sess.ghostMode === 'kendi') sess.ghost = decodeGhost(ghost);
      if (res.grup_rekoru && sess.ghostMode === 'grup') sess.ghost = decodeGhost(ghost);
    } catch (e) {
      entry.status = 'hata'; entry.error = e;
    }
    emit('race', { type: 'lap-saved', lap: entry });
  }

  return {
    get active() { return !!s; },
    get session() { return s; },

    /** Pist başına ışınla ve 3-2-1 başlat. Önce sunucudan oturum alınır. */
    async start(trackId, physics, { raceId = null, ghostMode = 'kendi' } = {}) {
      const track = trackById(trackId);
      if (!track) throw new Error('gecersiz');
      if (s) this.stop();
      const [sess, ghostRow] = await Promise.all([
        startSession(trackId, raceId),
        ghostMode === 'yok' ? null : loadGhost(trackId, { memberId: ghostMode === 'kendi' ? state.user.id : null }).catch(() => null),
      ]);
      const gates = trackGates(track);
      const gateObj = createGates(track, gates);
      scene.add(gateObj.group);
      const st = trackStart(track);
      physics.x = st.x; physics.z = st.z; physics.heading = st.heading; physics.vx = physics.vz = 0;
      s = {
        track, gatePts: gates, gates: gateObj, sessionId: sess.oturum, raceId, ghostMode,
        ghost: ghostRow ? decodeGhost(ghostRow.ghost) : null, ghostMs: ghostRow?.total_ms ?? null,
        phase: 'countdown', countdown: RACE.countdown, laps: [], lap: null, off: false,
      };
      emit('race', { type: 'start', track });
      emit('race', { type: 'countdown', n: RACE.countdown });
      return s;
    },

    /** Geri sayımda araba kıpırdamaz */
    filterInput(input) {
      if (s?.phase === 'countdown') return { steer: 0, throttle: 0, brake: 1 };
      return input;
    },

    /** Fizik adımından sonra her karede */
    update(dt, p) {
      if (!s) return;
      s.gates.update(dt);
      if (s.phase === 'countdown') {
        const st = trackStart(s.track);
        p.x = st.x; p.z = st.z; p.heading = st.heading; p.vx = p.vz = 0;
        const before = Math.ceil(s.countdown);
        s.countdown -= dt;
        const after = Math.ceil(s.countdown);
        if (after !== before) emit('race', { type: 'countdown', n: Math.max(0, after) });
        if (s.countdown <= 0) { s.phase = 'run'; newLap(p.x, p.z, p.heading); }
        ghostObj.visible = false;
        return;
      }
      const lap = s.lap;
      const t0 = lap.t;
      lap.t += dt;
      // 10 Hz örnekler: kare arası konumdan ara değerle
      while (lap.nextSample <= lap.t + 1e-9) {
        const k = dt > 0 ? (lap.nextSample - t0) / dt : 1;
        const x = lap.prev.x + (p.x - lap.prev.x) * k, z = lap.prev.z + (p.z - lap.prev.z) * k;
        lap.samples.push([x, z, p.heading]);
        if (isOffTrack(s.track.path, x, z)) lap.penalty += 100;
        lap.nextSample += STEP;
      }
      lap.prev = { x: p.x, z: p.z };
      s.off = isOffTrack(s.track.path, p.x, p.z);

      // kapılar
      const R = RACE.gateRadius;
      const n = s.gatePts.length;
      const inGate = (i) => Math.hypot(p.x - s.gatePts[i][0], p.z - s.gatePts[i][1]) <= R;
      if (lap.invalid) {
        // geçersiz tur: başlangıç kapısına dönünce yeni tur başlar
        if (inGate(0) && lap.t > 1) newLap(p.x, p.z, p.heading);
      } else if (lap.next < n && inGate(lap.next)) {
        lap.last = lap.next; lap.next += 1;
        s.gates.setNext(lap.next % n);
        emit('race', { type: 'gate', i: lap.last });
      } else if (lap.next === n && inGate(0)) {
        finishLap(p);
      } else {
        for (let i = 0; i < n; i++) {
          if (i !== lap.next && i !== lap.last && !(i === 0 && lap.next === n) && inGate(i)) {
            lap.invalid = true;
            emit('race', { type: 'invalid' });
            break;
          }
        }
      }
      if (s.lap.t > RACE.maxLapSec && !s.lap.invalid) { s.lap.invalid = true; emit('race', { type: 'invalid' }); }

      // hayalet
      if (s.ghost) {
        const g = ghostAt(s.ghost, s.lap.t);
        const done = s.lap.t > (s.ghost.samples.length - 2) * STEP + s.ghost.f / 1000;
        ghostObj.visible = !!g && !done;
        if (g) { ghostObj.position.set(g.x, 0, g.z); ghostObj.quaternion.setFromAxisAngle(up, g.h); }
      }
    },

    /** HUD için anlık bilgi */
    hud() {
      if (!s) return null;
      const best = s.laps.filter((l) => l.valid && l.status !== 'hata').reduce((m, l) => Math.min(m, l.total), Infinity);
      return {
        phase: s.phase, countdown: s.countdown, track: s.track,
        time: s.lap ? s.lap.t * 1000 + s.lap.penalty : 0,
        penalty: s.lap?.penalty || 0, off: s.off, invalid: s.lap?.invalid,
        gate: s.lap ? Math.min(s.lap.next, s.gatePts.length) - 1 : 0, gates: s.gatePts.length - 1,
        lapNo: s.laps.length + 1, best: Number.isFinite(best) ? best : null, ghostMs: s.ghostMs,
      };
    },

    /** Mini harita: sıradaki kapı ve pist çizgisi */
    mapInfo() {
      if (!s) return null;
      const i = s.lap ? s.lap.next % s.gatePts.length : 0;
      return { path: s.track.path, next: s.gatePts[i], color: s.track.color };
    },

    /** Oturumu bitir, özet döndür */
    stop() {
      if (!s) return null;
      const out = { track: s.track, raceId: s.raceId, laps: s.laps };
      s.gates.dispose();
      ghostObj.visible = false;
      s = null;
      emit('race', { type: 'stop', summary: out });
      return out;
    },
  };
}
