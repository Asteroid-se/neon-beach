// Şehir sesleri (hepsi sentez): motor, drift lastiği, çarpma, neon vızıltısı, dalgalar, yağmur.
// update() her karede çağrılır; şehir duraklarsa (panel/sohbet tam ekran) sesler kendiliğinden kısılır.
import { AUDIO } from '../config/audio.js';
import { CAR } from '../config/car.js';
import { SHORE_X, CANAL } from '../city/map.js';
import { onAudioReady, audioSettings, onAudioSettings, masterNode, noiseBuffer } from './core.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const TC = 0.06; // yumuşatma zaman sabiti (s)

export function createCitySounds() {
  let g = null;         // ses grafiği (bağlam açılınca kurulur)
  let lastUpdate = 0;
  let lastCrash = 0;
  let lastParams = 0;
  let rain = 0;
  let ambientOn = audioSettings().ambient;
  const offSettings = onAudioSettings((s) => { ambientOn = s.ambient; });

  function noiseLoop(ctx) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuffer();
    s.loop = true;
    // her katman gürültünün farklı yerinden başlasın (aynı doku tekrar etmesin)
    s.start(0, Math.random() * 1.9);
    return s;
  }

  function build(ctx) {
    const L = AUDIO.layers;
    const bus = ctx.createGain(); // şehir durunca bunu kısarız
    bus.gain.value = 1;
    bus.connect(masterNode());

    // ---- motor: iki testere + alt oktav kare, alçak geçiren filtre, devire bağlı titreşim ----
    const engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.Q.value = 3.5;
    engFilter.frequency.value = AUDIO.engine.filterIdle;
    const engGain = ctx.createGain();
    engGain.gain.value = 0;
    const chug = ctx.createGain(); // rölanti "pırpır"ı için genlik modülasyonu
    chug.gain.value = 0.75;
    engFilter.connect(chug).connect(engGain).connect(bus);
    const o1 = ctx.createOscillator(); o1.type = 'sawtooth';
    const o2 = ctx.createOscillator(); o2.type = 'sawtooth'; o2.detune.value = 11;
    const o3 = ctx.createOscillator(); o3.type = 'square';
    const o3g = ctx.createGain(); o3g.gain.value = 0.5;
    o1.connect(engFilter); o2.connect(engFilter); o3.connect(o3g).connect(engFilter);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 9;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.25;
    lfo.connect(lfoGain).connect(chug.gain);
    [o1, o2, o3, lfo].forEach((o) => o.start());

    // ---- lastik: bant geçiren gürültü ----
    const tire = noiseLoop(ctx);
    const tireF = ctx.createBiquadFilter();
    tireF.type = 'bandpass'; tireF.frequency.value = 1100; tireF.Q.value = 1.4;
    const tireG = ctx.createGain(); tireG.gain.value = 0;
    tire.connect(tireF).connect(tireG).connect(bus);

    // ---- neon vızıltısı: 120 Hz + harmonik, hafif titrek ----
    const hum = ctx.createOscillator(); hum.frequency.value = 120;
    const hum2 = ctx.createOscillator(); hum2.type = 'square'; hum2.frequency.value = 240;
    const hum2g = ctx.createGain(); hum2g.gain.value = 0.12;
    const humF = ctx.createBiquadFilter(); humF.type = 'lowpass'; humF.frequency.value = 900;
    const humG = ctx.createGain(); humG.gain.value = 0;
    hum.connect(humF); hum2.connect(hum2g).connect(humF);
    humF.connect(humG).connect(bus);
    hum.start(); hum2.start();

    // ---- dalgalar: alçak geçiren gürültü, yavaş kabarıp çekilen ----
    const wave = noiseLoop(ctx);
    const waveF = ctx.createBiquadFilter(); waveF.type = 'lowpass'; waveF.frequency.value = 620;
    const swell = ctx.createGain(); swell.gain.value = 0.55;
    const swellLfo = ctx.createOscillator(); swellLfo.frequency.value = 0.11;
    const swellDepth = ctx.createGain(); swellDepth.gain.value = 0.45;
    swellLfo.connect(swellDepth).connect(swell.gain);
    swellLfo.start();
    const waveG = ctx.createGain(); waveG.gain.value = 0;
    wave.connect(waveF).connect(swell).connect(waveG).connect(bus);

    // ---- yağmur: yüksek geçiren gürültü (Aşama 10 hava durumu açacak) ----
    const rainSrc = noiseLoop(ctx);
    const rainF = ctx.createBiquadFilter(); rainF.type = 'highpass'; rainF.frequency.value = 2200;
    const rainG = ctx.createGain(); rainG.gain.value = 0;
    rainSrc.connect(rainF).connect(rainG).connect(bus);

    g = { ctx, L, bus, engFilter, engGain, o1, o2, o3, lfo, tireF, tireG, humG, waveG, rainG,
      nodes: [o1, o2, o3, lfo, tire, hum, hum2, wave, swellLfo, rainSrc] };

    // şehir donarsa (panel tam ekran, sekme arka planda değil ama çizim durdu) sesleri kıs
    g.watch = setInterval(() => {
      if (performance.now() - lastUpdate > 400) bus.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    }, 250);
  }

  const offReady = onAudioReady(build);

  /** Motor sesi frekansı: vites kutusu taklidi (hızlandıkça devir yükselir, vites atınca düşer) */
  function engineHz(s) {
    const E = AUDIO.engine;
    const gears = E.gears;
    const x = s * gears;
    const gear = Math.min(gears - 1, Math.floor(x));
    const inGear = x - gear; // vitesin içinde 0..1
    const rpm = gear === 0 ? inGear : 0.3 + 0.7 * inGear;
    return E.idleHz + (E.topHz - E.idleHz) * (0.6 * rpm + 0.4 * s);
  }

  return {
    /**
     * Her kare: car = { speed, vx, vz, heading, drifting, hit }, input = { throttle, brake }
     * world = { neon 0..1, x, z }
     */
    update(dt, car, input, world) {
      const now = performance.now();
      lastUpdate = now;
      if (!g) return;
      // çarpma her karede yakalanır; diğer ayarlar ~20/sn yeter (ses düğümlerine boşuna iş yüklemeyelim)
      if (car.hit > AUDIO.crashMin && now - lastCrash > 250) {
        lastCrash = now;
        this.crash(clamp01(car.hit / 26));
      }
      if (now - lastParams < 45) return;
      lastParams = now;
      const { ctx, L } = g;
      const t = ctx.currentTime;
      g.bus.gain.setTargetAtTime(1, t, 0.1);

      // motor
      const s = clamp01(Math.abs(car.speed) / CAR.maxSpeed);
      const hz = engineHz(s);
      g.o1.frequency.setTargetAtTime(hz, t, TC);
      g.o2.frequency.setTargetAtTime(hz, t, TC);
      g.o3.frequency.setTargetAtTime(hz / 2, t, TC);
      g.lfo.frequency.setTargetAtTime(6 + hz / 9, t, TC);
      const load = input.throttle ? 1 : input.brake ? 0.55 : 0.4;
      const E = AUDIO.engine;
      g.engFilter.frequency.setTargetAtTime(E.filterIdle + (E.filterTop - E.filterIdle) * (0.35 * s + 0.65 * s * load), t, TC);
      g.engGain.gain.setTargetAtTime(L.engine * (0.45 + 0.35 * load + 0.2 * s), t, TC);

      // lastik: yanal kayma ya da sert fren
      const lat = Math.abs(car.vx * Math.cos(car.heading) - car.vz * Math.sin(car.heading));
      let skid = clamp01((lat - 2.5) / 9);
      if (input.brake && car.speed > 8) skid = Math.max(skid, clamp01((car.speed - 8) / 25) * 0.6);
      if (car.drifting) skid = Math.max(skid, 0.55);
      g.tireG.gain.setTargetAtTime(L.tires * skid, t, skid > 0 ? 0.04 : 0.12);
      g.tireF.frequency.setTargetAtTime(900 + lat * 45, t, 0.1);

      // ortam
      const amb = ambientOn ? 1 : 0;
      g.humG.gain.setTargetAtTime(L.neon * amb * (world.neon || 0) * (1 - 0.6 * s), t, 0.4);
      const seaDist = Math.max(0, SHORE_X - world.x);
      const canalDist = world.z < CANAL.z1 ? CANAL.z1 - world.z : world.z > CANAL.z2 ? world.z - CANAL.z2 : 0;
      const near = Math.max(clamp01(1 - seaDist / AUDIO.waveRange), 0.45 * clamp01(1 - canalDist / 40));
      g.waveG.gain.setTargetAtTime(L.waves * amb * near * near, t, 0.5);
      g.rainG.gain.setTargetAtTime(L.rain * amb * rain, t, 0.8);
    },

    /** Çarpma sesi: kısa gürültü patlaması + alçak tok vuruş. power 0..1 */
    crash(power = 1) {
      if (!g) return;
      const { ctx, L } = g;
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer();
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500 + 1500 * power;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(L.crash * (0.3 + 0.7 * power), t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.18 + 0.2 * power);
      src.connect(f).connect(ng).connect(g.bus);
      src.start(t, Math.random()); src.stop(t + 0.5);
      const thump = ctx.createOscillator();
      thump.frequency.setValueAtTime(95, t);
      thump.frequency.exponentialRampToValueAtTime(38, t + 0.22);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(L.crash * power, t);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      thump.connect(tg).connect(g.bus);
      thump.start(t); thump.stop(t + 0.3);
      setTimeout(() => { ng.disconnect(); tg.disconnect(); }, 700);
    },

    /** Yağmur şiddeti 0..1 (Aşama 10) */
    setRain(v) { rain = clamp01(v); },

    destroy() {
      offReady();
      offSettings();
      if (!g) return;
      clearInterval(g.watch);
      g.nodes.forEach((n) => { try { n.stop(); } catch { /* zaten durmuş */ } });
      g.bus.disconnect();
      g = null;
    },
  };
}
