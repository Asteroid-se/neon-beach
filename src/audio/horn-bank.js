// Korna bankası: üyelerin kayıtlı kornalarını önceden indirir, cihazda saklar, çözer ve çalar.
// Kayıt çözülemezse (ör. iPhone webm açamaz) o kişinin kornası hazır kornaya düşer.
import { signedUrl } from '../lib/storage.js';
import { city, onCityData, hornOf, designRow } from '../city/data.js';
import { onAudioReady, audioContext } from './core.js';
import { playPreset, playBuffer } from './horns.js';

const CACHE = 'ns-horns-v1';
const hasCaches = typeof caches !== 'undefined';
const keyOf = (path) => `/__korna/${path}`;

const buffers = new Map(); // path → AudioBuffer | 'hata'
const loading = new Map(); // path → Promise

async function fetchBytes(path) {
  if (hasCaches) {
    const c = await caches.open(CACHE);
    const hit = await c.match(keyOf(path));
    if (hit) return hit.arrayBuffer();
  }
  const url = await signedUrl('kornalar', path);
  if (!url) throw new Error('ag');
  const res = await fetch(url);
  if (!res.ok) throw new Error('ag');
  const blob = await res.blob();
  if (hasCaches) {
    const c = await caches.open(CACHE);
    await c.put(keyOf(path), new Response(blob, { headers: { 'Content-Type': blob.type } })).catch(() => {});
  }
  return blob.arrayBuffer();
}

/** Bir kornayı indir + çöz (bir kez). Çözülemezse 'hata' olarak işaretlenir. */
export function loadHorn(path) {
  if (!path) return Promise.resolve(null);
  if (buffers.has(path)) return Promise.resolve(buffers.get(path));
  if (loading.has(path)) return loading.get(path);
  const p = (async () => {
    const ctx = audioContext();
    if (!ctx) return null; // ses henüz açılmadı; açılınca preloadAll tekrar dener
    const bytes = await fetchBytes(path);
    try {
      const buf = await new Promise((res, rej) => {
        // eski Safari geri çağırmalı sürümü ister
        const r = ctx.decodeAudioData(bytes, res, rej);
        if (r?.then) r.then(res, rej);
      });
      buffers.set(path, buf);
      return buf;
    } catch {
      buffers.set(path, 'hata'); // bu cihaz bu biçimi açamıyor
      return 'hata';
    }
  })().catch(() => null).finally(() => loading.delete(path)); // ağ hatası: sonra tekrar denenir
  loading.set(path, p);
  return p;
}

/** Çözülmüş bayt dizisini (kayıt önizlemesi için) */
export async function decodeBlob(blob) {
  const ctx = audioContext();
  if (!ctx) return null;
  const bytes = await blob.arrayBuffer();
  return new Promise((res) => {
    const r = ctx.decodeAudioData(bytes, res, () => res(null));
    if (r?.then) r.then(res, () => res(null));
  });
}

async function preloadAll() {
  const paths = new Set(city.horns.map((h) => h.path));
  // silinen/değişen kornaları bellekten ve önbellekten at
  for (const p of buffers.keys()) if (!paths.has(p)) buffers.delete(p);
  if (hasCaches) {
    const c = await caches.open(CACHE).catch(() => null);
    if (c) {
      for (const req of await c.keys()) {
        const path = decodeURIComponent(new URL(req.url).pathname.replace('/__korna/', ''));
        if (!paths.has(path)) c.delete(req);
      }
    }
  }
  for (const p of paths) loadHorn(p);
}

let started = false;
/** Şehir açılınca bir kez: ses açıldığında ve kornalar değiştikçe önceden yükle */
export function startHornBank() {
  if (started) return () => {};
  started = true;
  const offReady = onAudioReady(() => preloadAll().catch(() => {}));
  const offData = onCityData((k) => { if (k === 'horns' || k === 'all') preloadAll().catch(() => {}); });
  return () => { offReady(); offData(); started = false; };
}

/** Bir üyenin kornası hangi ses? → { kind: 'buffer', buffer } | { kind: 'preset', name } */
export function hornSoundOf(memberId) {
  const choice = designRow(memberId)?.horn || 'kendi';
  if (choice !== 'kendi') return { kind: 'preset', name: choice };
  const h = hornOf(memberId);
  const buf = h && buffers.get(h.path);
  if (buf && buf !== 'hata') return { kind: 'buffer', buffer: buf };
  if (h && !buffers.has(h.path)) loadHorn(h.path); // henüz yüklenmediyse sonraki sefere hazır olsun
  return { kind: 'preset', name: 'klasik' };
}

/** Üyenin kornasını çal (gain: 0..1, mesafeye göre) */
export function playHornOf(memberId, gain = 1) {
  const s = hornSoundOf(memberId);
  return s.kind === 'buffer' ? playBuffer(s.buffer, gain) : playPreset(s.name, gain);
}

/** Kaydın bu cihazda çalınıp çalınamadığı (garajda uyarı için) */
export const hornStatus = (path) => (buffers.get(path) === 'hata' ? 'cozulemedi' : buffers.has(path) ? 'hazir' : 'yukleniyor');
