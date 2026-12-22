// Şehri bir araya getiren modül: dünya + araba + trafik + safehouse + işaretler + çok oyunculu.
import * as THREE from 'three';
import { createEngine } from '../game/engine.js';
import { createControls } from '../game/controls.js';
import { CarPhysics, ColliderGrid } from '../game/car-physics.js';
import { createMultiplayer } from '../game/multiplayer.js';
import { buildWorld } from './world.js';
import { createTraffic } from './traffic.js';
import { createSafehouses } from './safehouses.js';
import { createInterior } from './interior.js';
import { createMarkers } from './markers.js';
import { createBillboards } from './billboards.js';
import { makeCar, applyDesign, disposeCar } from './car-model.js';
import { labelCanvas, canvasTexture } from './textures.js';
import { buildColliders, PLOTS, PLACES, regionAt, isDrivable, placePos } from './map.js';
import { environmentAt, istanbulHour } from './daycycle.js';
import { initialQuality, QUALITY } from '../config/graphics.js';
import { city, loadCityData, subscribeCityData, unsubscribeCityData, onCityData, wantedStars, safehouseOf, designRow, memberById, crownedMember, auraLeader } from './data.js';
import { state } from '../lib/state.js';
import { vibrate } from '../lib/device.js';
import { PLACE_NAMES } from '../content.js';
import { setFacing } from './facing.js';
import { attachGestures } from '../game/gestures.js';
import { createRace } from '../race/race.js';
import { createDrift } from '../race/drift.js';
import { submitDrift, latestFinishedRace } from '../race/data.js';
import { TRACKS, trackGates } from '../config/race.js';
import { createCitySounds } from '../audio/city-sounds.js';
import { startHornBank, playHornOf } from '../audio/horn-bank.js';
import { normalizeDesign, sameLook } from '../garage/design.js';
import { HORN } from '../config/audio.js';

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
const POS_KEY = 'ns_car_pos';
const IDLE_AFTER = 1.5;  // saniye hareketsizlikten sonra
const IDLE_FPS = 30;

/** Etkileşimli yerler: hangi panel açılır */
export const PLACE_ACTIONS = {
  diner: { emoji: '📋', color: '#2de2e6', label: 'Görev panosu', action: 'missions' },
  police: { emoji: '🚨', color: '#4d7cff', label: 'Aranıyor listesi', action: 'crimes' },
  pier: { emoji: '📻', color: '#f9c80e', label: 'Radyo istasyonları', action: 'radio' },
  downtown: { emoji: '🖼️', color: '#ff3cac', label: 'Reklam ofisi (billboard)', action: 'billboards' },
  motel: { emoji: '🏨', color: '#ff8fab', label: PLACE_NAMES.motel },
  gas: { emoji: '⛽', color: '#ff6c11', label: PLACE_NAMES.gas },
  beach: { emoji: '🏖️', color: '#f6d5a8', label: PLACE_NAMES.beach },
  lighthouse: { emoji: '🗼', color: '#ffffff', label: PLACE_NAMES.lighthouse },
};

export async function createCity(container, { onProgress = () => {} } = {}) {
  let quality = initialQuality();
  const q = () => QUALITY[quality];
  onProgress(0.05);

  // Veriler arka planda yüklensin
  const dataPromise = loadCityData((p) => onProgress(0.05 + p * 0.35));

  const engine = createEngine(container, { quality });
  await nextFrame();
  const world = buildWorld({ quality });
  engine.scene.add(world.group);
  onProgress(0.5);
  await nextFrame();

  const traffic = createTraffic({ count: q().npc, boats: q().boats });
  engine.scene.add(traffic.group);
  const safehouses = createSafehouses();
  safehouses.setQuality(quality);
  engine.scene.add(safehouses.group);
  const interior = createInterior(engine); // safehouse içi: ayrı sahne, aynı WebGL
  const markers = createMarkers({ glowTex: world.glowTex });
  engine.scene.add(markers.group);
  const billboards = createBillboards();
  engine.scene.add(billboards.group);
  onProgress(0.6);
  await nextFrame();

  // Çarpışma
  const rects = buildColliders(world.buildings);
  // billboardlar tek orta direkli
  for (const s of billboards.spots) rects.push({ x1: s.x - 0.8, x2: s.x + 0.8, z1: s.z - 0.8, z2: s.z + 0.8 });
  const grid = new ColliderGrid(rects);

  // Garaj tasarımı (kaydı yoksa profil rengi + varsayılan parçalar)
  const designFor = (id) => {
    const m = id === state.user.id ? state.profile : memberById(id);
    return normalizeDesign(designRow(id), { color: m?.color, name: m?.display_name });
  };

  // Oyuncunun arabası
  const me = state.profile;
  await dataPromise.catch(() => {}); // tasarım verisi gelsin (zaten paralel yükleniyor)
  const car = makeCar(designFor(state.user.id), { glowTex: world.glowTex });
  let previewing = false; // garaj açıkken kaydedilmemiş tasarım gösteriliyor
  engine.scene.add(car);
  const physics = new CarPhysics();
  function spawnAtHome() {
    const sh = safehouseOf(state.user.id);
    const plot = sh && PLOTS[sh.plot_index];
    if (plot) {
      physics.x = plot.front.x; physics.z = plot.front.z;
      physics.heading = plot.z < 80 ? 0 : Math.PI;
    } else {
      physics.x = PLACES.diner.x; physics.z = PLACES.diner.z; physics.heading = 0;
    }
    physics.vx = physics.vz = 0;
  }

  await dataPromise.catch((e) => { console.warn('veri', e); });
  onProgress(0.8);

  // Kayıtlı konumdan devam (geçerliyse)
  try {
    const saved = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
    const free = saved && isDrivable(saved.x, saved.z) && !grid.near(saved.x, saved.z).some((r) => saved.x > r.x1 - 2.5 && saved.x < r.x2 + 2.5 && saved.z > r.z1 - 2.5 && saved.z < r.z2 + 2.5);
    if (free) { physics.x = saved.x; physics.z = saved.z; physics.heading = saved.h || 0; } else spawnAtHome();
  } catch { spawnAtHome(); }

  // ---------- Veri → sahne ----------
  const events = new EventTarget();
  const emit = (type, detail) => events.dispatchEvent(new CustomEvent(type, { detail }));

  function syncMarkers() {
    markers.removeWhere(() => true);
    // pistlerin başlangıç kapıları
    for (const t of TRACKS) {
      const [x, z] = trackGates(t)[0];
      markers.add({ id: `pist:${t.id}`, x, z, emoji: '🏁', color: t.color, label: t.name, action: { type: 'races', track: t.id }, small: true });
    }
    for (const [key, a] of Object.entries(PLACE_ACTIONS)) {
      const p = PLACES[key];
      markers.add({ id: `place:${key}`, x: p.x, z: p.z, emoji: a.emoji, color: a.color, label: a.label, action: a.action ? { type: a.action } : null, small: !a.action });
    }
    for (const sh of city.safehouses) {
      if (sh.plot_index === null) continue;
      const m = state.members.find((x) => x.id === sh.member_id);
      const p = PLOTS[sh.plot_index].front;
      const mine = sh.member_id === state.user.id;
      markers.add({
        id: `safehouse:${sh.plot_index}`, x: p.x, z: p.z, emoji: mine ? '🏠' : '🏡', color: sh.sign_color,
        label: mine ? "Safehouse'un" : `${m?.display_name ?? 'Biri'} · safehouse`,
        action: { type: 'safehouse', memberId: sh.member_id }, small: true,
      });
    }
    // Görev noktaları (yaklaşan, yeri belli olanlar)
    const soon = city.missions.filter((m) => m.place_key && new Date(m.starts_at).getTime() > Date.now() - 3 * 3600e3);
    const byPlace = new Map();
    soon.forEach((m) => { if (!byPlace.has(m.place_key)) byPlace.set(m.place_key, m); });
    for (const [key, m] of byPlace) {
      const p = placePos(key);
      if (!p) continue;
      markers.add({ id: `mission:${m.id}`, x: p.x + 6, z: p.z - 6, emoji: '⭐', color: '#f9c80e', label: `Görev: ${m.title}`, action: { type: 'missions', missionId: m.id }, small: true });
    }
  }

  function syncAll() {
    safehouses.setCrown(crownedMember());
    safehouses.sync(city.safehouses, state.members, wantedStars);
    syncMarkers();
    billboards.setItems(city.billboards.map((b) => ({
      path: b.image_path, caption: b.caption, owner: state.members.find((m) => m.id === b.uploaded_by)?.display_name,
    })));
  }
  syncAll();
  // sarı billboard: son bahisli yarışın kazananı ve dileği
  async function syncRaceBoard() {
    try {
      const r = await latestFinishedRace();
      billboards.setRaceWinner(r && {
        name: state.members.find((m) => m.id === r.winner_id)?.display_name || '?',
        wish: r.winner_wish || '', ms: r.winner_ms,
        track: TRACKS.find((t) => t.id === r.track_id)?.name || '',
      });
    } catch { /* ağ yoksa eski kalır */ }
  }
  syncRaceBoard();
  const offData = onCityData((kind) => {
    if (kind === 'races') { syncRaceBoard(); emit('data', kind); return; }
    if (kind === 'designs' || kind === 'members' || kind === 'all') syncDesigns();
    if (kind === 'designs' || kind === 'horns') { emit('data', kind); return; }
    if (kind === 'race_entries') { emit('data', kind); return; }
    if (kind === 'aura') { syncLeader(); emit('data', kind); return; }
    if (kind === 'members' || kind === 'all') syncLeader();
    syncAll(); emit('data', kind);
  });
  subscribeCityData();
  onProgress(0.9);

  // ---------- Diğer oyuncular ----------
  const remoteCars = new Map(); // id → group
  // Haftanın aura birincisinin etiketinde taç
  let leaderId = auraLeader();
  const labelText = (id, name) => (id === leaderId ? `♛ ${name}` : name);
  function paintLabel(id) {
    const g = remoteCars.get(id);
    if (!g) return;
    const { label, info } = g.userData;
    label.material.map?.dispose();
    label.material.map = canvasTexture(labelCanvas(labelText(id, info.name || '?'), info.color));
    label.material.needsUpdate = true;
  }
  function syncLeader() {
    const next = auraLeader();
    if (next === leaderId) return;
    const prev = leaderId;
    leaderId = next;
    paintLabel(prev);
    paintLabel(next);
  }
  function dropRemote(id) {
    const g = remoteCars.get(id);
    if (!g) return;
    engine.scene.remove(g);
    disposeCar(g);
    remoteCars.delete(id);
  }
  /** Tasarımlar değişince arabaları yerinde güncelle (yeniden kurmadan) */
  function syncDesigns() {
    if (!previewing) {
      const mine = designFor(state.user.id);
      if (!sameLook(mine, car.userData.design)) applyDesign(car, mine);
    }
    for (const [id, g] of remoteCars) {
      const d = designFor(id);
      if (!sameLook(d, g.userData.design)) applyDesign(g, d);
    }
  }
  function remoteCar(id, info) {
    let g = remoteCars.get(id);
    if (!g) {
      g = makeCar(designFor(id), { glowTex: world.glowTex });
      const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTexture(labelCanvas(labelText(id, info.name || '?'), info.color)), depthWrite: false, fog: false }));
      g.userData.label = label;
      g.userData.info = { name: info.name, color: info.color };
      label.scale.set(10, 2.5, 1);
      label.position.y = 5.5;
      label.renderOrder = 6;
      g.add(label);
      g.visible = false;
      engine.scene.add(g);
      remoteCars.set(id, g);
    }
    return g;
  }
  let online = [];
  const mp = createMultiplayer({
    user: state.user, profile: me,
    onPresence: (list) => {
      online = list;
      const ids = new Set(list.map((p) => p.id));
      for (const id of [...remoteCars.keys()]) if (!ids.has(id)) dropRemote(id);
      emit('presence', list);
    },
    onStatus: (s) => emit('mpstatus', s),
    onHorn: (h) => hearHorn(h),
  });

  // ---------- Korna ----------
  const offHornBank = startHornBank();
  const heardAt = new Map(); // gönderen → son çalma zamanı (alıcı tarafta da spam sınırı)
  function hearHorn({ id, x, z }) {
    const now = performance.now();
    if (now - (heardAt.get(id) || 0) < HORN.receiveGapMs) return;
    const s = mp.sample(id);
    const hx = s ? s.x : x, hz = s ? s.z : z; // gördüğümüz konum daha güvenilir
    const d = Math.hypot(hx - physics.x, hz - physics.z);
    if (d > HORN.radius) return;
    heardAt.set(id, now);
    playHornOf(id, 0.35 + 0.65 * (1 - d / HORN.radius));
    const g = remoteCars.get(id);
    if (g) g.userData.honk = 0.7;
    emit('horn', { id, distance: d });
  }
  /** Kendi kornan: kendinde çalar + 40 m'deki arkadaşlara gider. false = çok sık */
  function honk() {
    if (!mp.sendHorn(physics)) return false;
    playHornOf(state.user.id, 1);
    car.userData.honk = 0.7;
    vibrate(15);
    return true;
  }

  // ---------- Kontroller ----------
  const controls = createControls();
  const offGestures = attachGestures(engine.renderer.domElement, engine.rig, () => (interior.active ? interior : null));
  let frozen = false; // fotoğraf modunda şehir durur (kamera serbest)

  // ---------- Yarış ve drift ----------
  const race = createRace({ scene: engine.scene, glowTex: world.glowTex, emit });
  const drift = createDrift({
    onBank: (score, ms) => {
      emit('drift', { type: 'bank', score });
      submitDrift(score, ms)
        .then((r) => emit('drift', { type: 'saved', score, record: r.haftalik_rekor, best: r.en_iyi }))
        .catch((e) => emit('drift', { type: 'error', error: e }));
    },
    onBreak: (lost) => emit('drift', { type: 'break', lost }),
  });

  // ---------- Sesler (dokunuşla açılır) ----------
  const sounds = createCitySounds();
  const NO_INPUT = { throttle: 0, brake: 0, steer: 0 };

  // ---------- Gün döngüsü ----------
  let env = environmentAt(istanbulHour());
  function applyEnv() {
    env = environmentAt(istanbulHour());
    engine.applyEnv(env);
    world.applyEnv(env);
  }
  applyEnv();
  let envTimer = 0;

  // CSS ağır efektleri (cam bulanıklığı) kademeye göre açar/kapatır
  const setGfxAttr = (v) => { document.documentElement.dataset.gfx = v; };
  setGfxAttr(quality);
  engine.onQuality((nq) => {
    quality = nq;
    setGfxAttr(nq);
    traffic.setCounts(q().npc, q().boats);
    world.setQuality(nq);
    safehouses.setQuality(nq);
    interior.setQuality(nq);
    world.applyEnv(env);
    emit('quality', nq);
  });

  // ---------- Kare döngüsü ----------
  let region = '';
  let nearMarker = null;
  let saveTimer = 0;
  let lastHit = 0;
  const up = new THREE.Vector3(0, 1, 0);
  // Boşta kare sınırı: araba durmuş, dokunuş yok, yarış/drift yok → 30 FPS (pil ve ısınma)
  let idleFor = 0, lastTouch = 0;
  const markTouch = () => { lastTouch = performance.now(); };
  window.addEventListener('pointerdown', markTouch, { passive: true });
  window.addEventListener('pointermove', markTouch, { passive: true });
  window.addEventListener('keydown', markTouch);
  window.addEventListener('wheel', markTouch, { passive: true });

  engine.onUpdate((dt, t) => {
    if (interior.active) { interior.update(dt, t); return; } // şehir çizilmiyor: hesaplamaya da gerek yok
    setFacing(engine.rig.facing());
    if (frozen) {
      idleFor = 0; engine.limitFps('bosta', null); // fotoğraf modunda kamera akıcı kalsın
      engine.updateCamera(dt, physics);
      world.update(dt, t, env);
      safehouses.update(dt, t, env); // editörde neon efekti görünsün
      sounds.update(dt, physics, NO_INPUT, { neon: env.neon, x: physics.x, z: physics.z });
      return;
    }
    const input = race.filterInput(controls.read());
    physics.step(dt, input, grid.near(physics.x, physics.z));
    race.update(dt, physics);
    if (race.session?.phase !== 'countdown') drift.update(dt, physics);
    const still = Math.abs(physics.speed) < 0.3 && !input.throttle && !input.brake && !input.steer
      && !race.active && !(drift.state?.score > 0) && !engine.rig.rotating && performance.now() - lastTouch > 1500;
    idleFor = still ? idleFor + dt : 0;
    engine.limitFps('bosta', idleFor > IDLE_AFTER ? IDLE_FPS : null);
    if (physics.hit > 7 && t - lastHit > 0.4) { vibrate(Math.min(60, physics.hit * 3)); lastHit = t; }
    sounds.update(dt, physics, input, { neon: env.neon, x: physics.x, z: physics.z });
    car.position.set(physics.x, 0, physics.z);
    car.quaternion.setFromAxisAngle(up, physics.heading);
    // drift'te hafif yatma
    car.userData.body.rotation.z = THREE.MathUtils.lerp(car.userData.body.rotation.z, physics.drifting ? -Math.sign(input.steer) * 0.06 : 0, dt * 6);
    if (car.userData.beam) car.userData.beam.material.opacity = env.lamps * 0.45;
    if (car.userData.honk > 0) car.userData.honk -= dt;
    if (car.userData.glow) car.userData.glow.material.opacity = 0.25 + env.neon * 0.4 + (car.userData.honk > 0 ? 0.35 : 0);
    engine.updateCamera(dt, physics);

    world.update(dt, t, env);
    traffic.update(dt, t);
    safehouses.update(dt, t, env);
    billboards.update(dt, t, env);
    const navDist = markers.update(dt, t, physics);
    emit('frame', { speed: physics.speed, navDist, drift: drift.state, race: race.hud() });

    // diğer oyuncular
    for (const p of online) {
      if (p.id === state.user.id) continue;
      const s = mp.sample(p.id);
      const g = remoteCar(p.id, p);
      if (!s) { g.visible = false; continue; }
      g.visible = true;
      g.position.set(s.x, 0, s.z);
      g.quaternion.setFromAxisAngle(up, s.h);
      if (g.userData.beam) g.userData.beam.material.opacity = env.lamps * 0.45;
      if (g.userData.glow) {
        if (g.userData.honk > 0) g.userData.honk -= dt;
        g.userData.glow.material.opacity = 0.25 + env.neon * 0.4 + (g.userData.honk > 0 ? 0.35 : 0);
      }
    }
    mp.send(t, physics);

    // bölge adı
    const r = regionAt(physics.x, physics.z);
    if (r !== region) { region = r; emit('region', r); }
    // işaret
    const nm = markers.nearest(physics.x, physics.z);
    if (nm !== nearMarker) { nearMarker = nm; emit('marker', nm); if (nm) vibrate(12); }
    // hedefe varış
    if (navDist !== null && navDist < 8) { markers.setNav(null); emit('nav', null); emit('arrived', null); vibrate([20, 40, 20]); }

    envTimer += dt;
    if (envTimer > 20) { envTimer = 0; applyEnv(); }
    saveTimer += dt;
    if (saveTimer > 4) {
      saveTimer = 0;
      localStorage.setItem(POS_KEY, JSON.stringify({ x: Math.round(physics.x), z: Math.round(physics.z), h: Math.round(physics.heading * 100) / 100 }));
    }
  });

  setFacing(engine.rig.facing());
  engine.updateCamera(0, { ...physics, vx: 0, vz: 0, heading: physics.heading, speed: 0, x: physics.x, z: physics.z }, true);
  car.position.set(physics.x, 0, physics.z);
  car.quaternion.setFromAxisAngle(up, physics.heading);
  await engine.compile(); // shader'lar açılış ekranı sırasında (mümkünse paralel) derlenir
  engine.renderOnce();
  onProgress(1);

  return {
    engine, controls, markers, events, sounds,
    get physics() { return physics; },
    get online() { return online; },
    get env() { return env; },
    get mpStatus() { return mp.status; },
    groundCanvas: world.groundCanvas,
    trafficPositions: () => traffic.positions(),
    remotePositions() {
      const out = [];
      for (const p of online) {
        if (p.id === state.user.id) continue;
        const s = mp.sample(p.id);
        if (s) out.push({ id: p.id, x: s.x, z: s.z, color: p.color, name: p.name });
      }
      return out;
    },
    navigateTo(target) {
      markers.setNav(target);
      emit('nav', target);
    },
    honk,
    /** Garaj: kaydetmeden önizle (null → kayıtlı tasarıma dön) */
    previewDesign(d) {
      previewing = !!d;
      applyDesign(car, d || designFor(state.user.id));
    },
    /** Safehouse editörü: kaydedilmemiş evi göster (null → kayıtlı hâl), evin konumu */
    houses: {
      preview: (memberId, pv) => safehouses.preview(memberId, pv),
      info: (memberId) => safehouses.info(memberId),
      setShowroom: (memberId) => safehouses.setShowroom(memberId),
    },
    /** Safehouse iç mekânı: show(design, {sign, trophies}), enter(), exit() */
    interior,
    get myCar() { return car; },
    get myDesign() { return designFor(state.user.id); },
    refreshPresence() { mp.retrack(state.profile); },
    respawnHome() { race.stop(); spawnAtHome(); engine.updateCamera(0, physics, true); },
    race: {
      get active() { return race.active; },
      hud: () => race.hud(),
      mapInfo: () => race.mapInfo(),
      async start(trackId, opts) {
        drift.reset();
        await race.start(trackId, physics, opts);
        engine.updateCamera(0, physics, true);
      },
      stop: () => race.stop(),
    },
    rig: engine.rig,
    /** Fotoğraf modu: şehir durur, sadece kamera hareket eder */
    setFrozen(v) { frozen = v; if (v) drift.reset(); },
    get frozen() { return frozen; },
    start() { engine.start(); },
    destroy() {
      window.removeEventListener('pointerdown', markTouch);
      window.removeEventListener('pointermove', markTouch);
      window.removeEventListener('keydown', markTouch);
      window.removeEventListener('wheel', markTouch);
      delete document.documentElement.dataset.gfx;
      offData();
      offGestures();
      unsubscribeCityData();
      mp.destroy();
      offHornBank();
      sounds.destroy();
      for (const id of [...remoteCars.keys()]) dropRemote(id);
      controls.destroy();
      engine.destroy();
    },
  };
}
