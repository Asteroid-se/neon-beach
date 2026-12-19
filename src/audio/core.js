// Ses çekirdeği: tek AudioContext, ana ses seviyesi, sessiz modu ve kilit açma.
// iOS kuralı: ses ancak bir dokunuşun içinde başlatılabilir → unlockAudio() dokunma olayında çağrılır.
import { AUDIO } from '../config/audio.js';

const KEY = 'ns_audio';
const clamp01 = (v) => Math.min(1, Math.max(0, Number(v) || 0));

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null') || {};
    return { volume: clamp01(s.volume ?? AUDIO.defaultVolume), muted: !!s.muted, ambient: s.ambient !== false };
  } catch {
    return { volume: AUDIO.defaultVolume, muted: false, ambient: true };
  }
}

const settings = load();
const settingListeners = new Set();
const readyListeners = new Set();
let ctx = null;
let master = null;
let noise = null;

/** Ayarlar: { volume 0..1, muted, ambient } */
export const audioSettings = () => ({ ...settings });

export function setAudioSettings(patch) {
  Object.assign(settings, patch);
  settings.volume = clamp01(settings.volume);
  localStorage.setItem(KEY, JSON.stringify(settings));
  applyMaster();
  settingListeners.forEach((fn) => fn({ ...settings }));
}

export function onAudioSettings(fn) {
  settingListeners.add(fn);
  return () => settingListeners.delete(fn);
}

function applyMaster() {
  if (!master) return;
  // kulak logaritmik duyar: kare almak kaydırıcıyı daha doğal yapar
  const v = settings.muted ? 0 : settings.volume * settings.volume;
  master.gain.setTargetAtTime(v, ctx.currentTime, 0.04);
}

/** Ses hazır mı (dokunuşla açıldı ve çalışıyor)? */
export const audioReady = () => !!ctx && ctx.state === 'running';
export const audioContext = () => ctx;
export const masterNode = () => master;

/** Bağlam ilk kurulduğunda (bir kez) çağrılır; kuruluysa hemen çağrılır */
export function onAudioReady(fn) {
  if (ctx) { fn(ctx); return () => {}; }
  readyListeners.add(fn);
  return () => readyListeners.delete(fn);
}

/** Dokunma/tuş olayının İÇİNDE çağır (iOS) */
export function unlockAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    // iOS 16.4+: diğer uygulamaların müziğiyle (Spotify) karışsın, sessiz anahtarına uysun
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
  } catch { /* desteklenmiyor */ }
  let fresh = false;
  if (!ctx) {
    try {
      ctx = new AC({ latencyHint: 'interactive' });
    } catch {
      return;
    }
    master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); // ani patlamalar (çarpma + korna) kulak tırmalamasın
    comp.threshold.value = -14;
    comp.ratio.value = 6;
    master.connect(comp).connect(ctx.destination);
    applyMaster();
    fresh = true;
  }
  if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
  // iOS'un eski sürümleri için: dokunuş içinde 1 örneklik sessiz ses
  try {
    const src = ctx.createBufferSource();
    src.buffer = ctx.createBuffer(1, 1, 22050);
    src.connect(ctx.destination);
    src.start(0);
  } catch { /* önemsiz */ }
  if (fresh) {
    readyListeners.forEach((fn) => { try { fn(ctx); } catch (e) { console.warn('ses', e); } });
    readyListeners.clear();
  }
}

/** 2 saniyelik beyaz gürültü (lastik, dalga, yağmur, çarpma için ortak) */
export function noiseBuffer() {
  if (noise || !ctx) return noise;
  const len = ctx.sampleRate * 2;
  noise = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}

// Arka plana alınınca ses durur (pil), dönünce devam eder
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend().catch(() => {});
  else ctx.resume().catch(() => {});
});

// Açılış ekranındaki "dokun" sesi açar; iOS sesi keserse (arama, Siri) bir sonraki dokunuş yeniden açar.
// iOS yalnızca dokunuşun BİTİŞİNİ (touchend/click) kullanıcı izni sayar; pointerdown yetmez.
const kick = () => { if (!ctx || ctx.state !== 'running') unlockAudio(); };
for (const type of ['pointerup', 'touchend', 'click', 'keydown']) {
  window.addEventListener(type, kick, { capture: true, passive: true });
}
