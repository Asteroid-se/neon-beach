// Kornalar: 5 hazır (sentez, bize ait) korna + üyelerin kaydettiği kornaları çalma.
import { AUDIO } from '../config/audio.js';
import { audioContext, masterNode, audioReady } from './core.js';

/** Bir notalık zarf: hızlı yüksel, tut, sön */
function env(g, t, { attack = 0.015, hold, release = 0.08, peak = 1 }) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.setValueAtTime(peak, t + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
  return attack + hold + release;
}

function voice(ctx, out, { type, freqs, t, hold, attack, release, peak = 0.3, glide, vibrato, cutoff = 2600 }) {
  const g = ctx.createGain();
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = cutoff;
  g.connect(f).connect(out);
  const dur = env(g, t, { attack, hold, release, peak });
  for (const hz of freqs) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(hz, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(hz * glide, t + dur);
    if (vibrato) {
      const l = ctx.createOscillator();
      const lg = ctx.createGain();
      l.frequency.value = vibrato;
      lg.gain.value = hz * 0.012;
      l.connect(lg).connect(o.frequency);
      l.start(t); l.stop(t + dur + 0.05);
    }
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  return dur;
}

/** Hazır kornalar: her biri (ctx, out, t) → süre (s) */
const PRESET_SYNTH = {
  // iki tonlu klasik araba kornası
  klasik: (ctx, out, t) => voice(ctx, out, { type: 'square', freqs: [392, 494], t, hold: 0.42, peak: 0.22 }),
  // kamyon: kalın üç ses, biraz titrek
  kamyon: (ctx, out, t) => voice(ctx, out, { type: 'sawtooth', freqs: [165, 208, 247], t, hold: 0.85, attack: 0.05, release: 0.25, peak: 0.2, vibrato: 5.5, cutoff: 1400 }),
  // kaz: "ha-honk" — iki kısa, aşağı kayan
  kaz: (ctx, out, t) => {
    const a = voice(ctx, out, { type: 'sawtooth', freqs: [560], t, hold: 0.09, peak: 0.3, glide: 0.72, cutoff: 1800 });
    return a + 0.06 + voice(ctx, out, { type: 'sawtooth', freqs: [520], t: t + a + 0.06, hold: 0.22, peak: 0.32, glide: 0.66, cutoff: 1800 });
  },
  // disko: hızlı yükselen arpej + yankı
  disko: (ctx, out, t) => {
    const notes = [523, 659, 784, 1047, 784, 1047];
    const delay = ctx.createDelay(0.5);
    const fb = ctx.createGain();
    delay.delayTime.value = 0.16;
    fb.gain.value = 0.32;
    delay.connect(fb).connect(delay);
    delay.connect(out);
    const bus = ctx.createGain();
    bus.connect(out);
    bus.connect(delay);
    notes.forEach((hz, i) => voice(ctx, bus, { type: 'square', freqs: [hz], t: t + i * 0.085, hold: 0.05, release: 0.04, peak: 0.16, cutoff: 3500 }));
    setTimeout(() => { try { fb.disconnect(); delay.disconnect(); } catch { /* */ } }, 2500);
    return notes.length * 0.085 + 0.6;
  },
  // gemi: alçak, uzun sis düdüğü
  gemi: (ctx, out, t) => voice(ctx, out, { type: 'sawtooth', freqs: [82, 123, 164.5], t, hold: 1.3, attack: 0.25, release: 0.4, peak: 0.28, cutoff: 520 }),
};

export const PRESET_HORNS = Object.keys(PRESET_SYNTH);

function outNode(ctx, gain) {
  const g = ctx.createGain();
  g.gain.value = AUDIO.layers.horn * gain;
  g.connect(masterNode());
  return g;
}

/** Hazır kornayı çal. gain: 0..1 (mesafeye göre) */
export function playPreset(name, gain = 1) {
  if (!audioReady()) return 0;
  const ctx = audioContext();
  const out = outNode(ctx, gain);
  const fn = PRESET_SYNTH[name] || PRESET_SYNTH.klasik;
  const dur = fn(ctx, out, ctx.currentTime + 0.01);
  setTimeout(() => out.disconnect(), (dur + 1.2) * 1000);
  return dur;
}

/** Kayıtlı (çözülmüş) kornayı çal */
export function playBuffer(buffer, gain = 1) {
  if (!audioReady() || !buffer) return 0;
  const ctx = audioContext();
  const out = outNode(ctx, gain * 1.6); // kayıtlar sentezden daha kısık gelir
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(out);
  src.onended = () => out.disconnect();
  src.start();
  return buffer.duration;
}
