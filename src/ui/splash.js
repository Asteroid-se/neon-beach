// Açılış (yükleme) ekranı: arkadaş görseli + Ken Burns + ipucu + yükleme çubuğu.
// Görseller cihazda önbelleklenir → bir sonraki açılışta anında görünür.
import { el } from '../lib/dom.js';
import { supabase } from '../lib/supabase.js';
import { signedUrl } from '../lib/storage.js';
import { sunsetBackground } from './backdrop.js';
import { CITY_NAME, LOADING_TIPS, UI } from '../content.js';

const CACHE = 'ns-splash-v1';
const META = 'ns_splash_meta';
const LAST = 'ns_splash_last';
const MAX_CACHED = 8;
const hasCaches = typeof caches !== 'undefined';

const readMeta = () => { try { return JSON.parse(localStorage.getItem(META) || '[]'); } catch { return []; } };
const writeMeta = (m) => localStorage.setItem(META, JSON.stringify(m));
const keyOf = (id) => `/__splash/${id}`;

async function cachedBlob(id) {
  if (!hasCaches) return null;
  const c = await caches.open(CACHE);
  const r = await c.match(keyOf(id));
  return r ? r.blob() : null;
}

/** Önbellekten rastgele (bir öncekiyle aynı olmayan) görsel */
async function pickCached() {
  const meta = readMeta();
  if (!meta.length) return null;
  const last = localStorage.getItem(LAST);
  const pool = meta.length > 1 ? meta.filter((m) => m.id !== last) : meta;
  const order = [...pool].sort(() => Math.random() - 0.5);
  for (const m of order) {
    const blob = await cachedBlob(m.id).catch(() => null);
    if (blob) return { ...m, blob };
  }
  return null;
}

async function download(row) {
  const url = await signedUrl('splash', row.storage_path);
  if (!url) return null;
  const res = await fetch(url);
  if (!res.ok) return null;
  const blob = await res.blob();
  if (hasCaches) {
    const c = await caches.open(CACHE);
    await c.put(keyOf(row.id), new Response(blob, { headers: { 'Content-Type': blob.type } }));
  }
  return blob;
}

/** Sunucudaki listeyle önbelleği eşitle (arka planda) */
export async function refreshSplashCache({ wantOne = false } = {}) {
  const [{ data: rows, error }, { data: people }] = await Promise.all([
    supabase.from('splash_images').select('id, storage_path, member_id, caption, focus_x, focus_y'),
    supabase.from('profiles').select('id, display_name'),
  ]);
  if (error || !rows) return null;
  const nameOf = (id) => people?.find((p) => p.id === id)?.display_name || '';
  const ids = new Set(rows.map((r) => r.id));
  let meta = readMeta().filter((m) => ids.has(m.id));
  // silinenleri önbellekten at
  if (hasCaches) {
    const c = await caches.open(CACHE);
    for (const req of await c.keys()) {
      const id = new URL(req.url).pathname.split('/').pop();
      if (!ids.has(id) || !meta.find((m) => m.id === id)) await c.delete(req);
    }
  }
  // var olanların yazılarını güncelle
  meta = meta.map((m) => {
    const r = rows.find((x) => x.id === m.id);
    return { ...m, caption: r.caption || '', owner: nameOf(r.member_id), fx: r.focus_x, fy: r.focus_y };
  });
  // yenilerden birkaç tane indir (en fazla MAX_CACHED)
  const fresh = rows.filter((r) => !meta.find((m) => m.id === r.id)).sort(() => Math.random() - 0.5);
  const room = Math.max(0, MAX_CACHED - meta.length);
  let first = null;
  // yer yoksa en eskiyi çıkar ki zamanla tüm görseller dönsün
  if (!room && fresh.length && meta.length) {
    const old = meta.shift();
    if (hasCaches) (await caches.open(CACHE)).delete(keyOf(old.id));
  }
  for (const r of fresh.slice(0, Math.min(3, Math.max(1, room)))) {
    try {
      const blob = await download(r);
      if (!blob) continue;
      const m = { id: r.id, caption: r.caption || '', owner: nameOf(r.member_id), fx: r.focus_x, fy: r.focus_y };
      meta.push(m);
      writeMeta(meta);
      if (!first) first = { ...m, blob };
      if (wantOne) break;
    } catch { /* ağ hatası: sonra tekrar */ }
  }
  writeMeta(meta);
  return first;
}

export async function clearSplashCache() {
  localStorage.removeItem(META);
  localStorage.removeItem(LAST);
  if (hasCaches) await caches.delete(CACHE).catch(() => {});
}

/**
 * Açılış ekranını göster. Dönen nesne: setProgress(0..1), finish() → dokunulunca çözülür.
 */
export function showSplash(root) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const photo = el('div', { class: 'splash-photo' });
  const bar = el('div', { class: 'splash-bar-fill' });
  const label = el('div', { class: 'splash-label' });
  const tip = LOADING_TIPS[Math.floor(Math.random() * LOADING_TIPS.length)];
  const cta = el('div', { class: 'splash-cta', text: UI.continueTap, hidden: true });
  const status = el('div', { class: 'splash-status', text: `${UI.loading}…` });
  const screen = el('div', { class: `splash${reduce ? ' reduce' : ''}`, attrs: { role: 'img', 'aria-label': `${CITY_NAME} yükleniyor` } },
    el('div', { class: 'splash-fallback' }, sunsetBackground()),
    photo,
    el('div', { class: 'splash-shade' }),
    el('div', { class: 'splash-city neon-title', text: CITY_NAME }),
    el('div', { class: 'splash-bottom' },
      label,
      el('p', { class: 'splash-tip' }, el('b', { text: `${UI.tipPrefix} ` }), tip),
      el('div', { class: 'splash-bar' }, bar),
      status,
      cta,
    ),
  );
  root.appendChild(screen);

  let objectUrl = null;
  function showImage(m) {
    if (!m?.blob) return;
    objectUrl = URL.createObjectURL(m.blob);
    const fx = Math.round((m.fx ?? 0.5) * 100), fy = Math.round((m.fy ?? 0.5) * 100);
    const img = el('img', { src: objectUrl, alt: '', draggable: false });
    img.style.objectPosition = `${fx}% ${fy}%`;
    img.style.transformOrigin = `${fx}% ${fy}%`;
    // her açılışta Ken Burns yönü farklı
    img.style.setProperty('--kb-x', `${(Math.random() * 6 - 3).toFixed(1)}%`);
    img.style.setProperty('--kb-y', `${(Math.random() * 4 - 2).toFixed(1)}%`);
    img.onload = () => { photo.classList.add('show'); };
    photo.appendChild(img);
    label.textContent = [m.owner, m.caption].filter(Boolean).join(' — ');
    localStorage.setItem(LAST, m.id);
  }

  // 1) önbellekten anında, 2) yoksa indirmeyi dene, 3) arka planda önbelleği tazele
  (async () => {
    const cached = await pickCached().catch(() => null);
    if (cached) {
      showImage(cached);
      refreshSplashCache().catch(() => {});
    } else {
      const fresh = await refreshSplashCache({ wantOne: true }).catch(() => null);
      if (fresh && !done) showImage(fresh);
    }
  })();

  let done = false;
  let resolveTap;
  const tapped = new Promise((r) => { resolveTap = r; });

  return {
    setProgress(p) {
      bar.style.width = `${Math.round(Math.min(1, Math.max(0, p)) * 100)}%`;
    },
    setStatus(t) { status.textContent = t; },
    /** Yükleme bitti: "dokun" yazısı çıkar, dokununca kapanır */
    async finish() {
      done = true;
      bar.style.width = '100%';
      status.hidden = true;
      cta.hidden = false;
      const go = () => {
        screen.removeEventListener('pointerup', go);
        window.removeEventListener('keydown', key);
        screen.classList.add('leaving');
        setTimeout(() => {
          screen.remove();
          if (objectUrl) URL.revokeObjectURL(objectUrl);
        }, 650);
        resolveTap();
      };
      const key = (e) => { if (e.key === 'Enter' || e.key === ' ') go(); };
      screen.addEventListener('pointerup', go);
      window.addEventListener('keydown', key);
      return tapped;
    },
    remove() { screen.remove(); if (objectUrl) URL.revokeObjectURL(objectUrl); },
  };
}
