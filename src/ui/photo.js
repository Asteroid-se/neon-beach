// Fotoğraf modu: şehir durur, arayüz gizlenir, serbest kamera + filtreler.
// Çekilen kare kaydedilir, paylaşılır ya da tek dokunuşla billboarda asılır.
import { el, mount, toast, withBusy } from '../lib/dom.js';
import { errorText } from '../lib/api.js';
import { state } from '../lib/state.js';
import { isIOS, vibrate } from '../lib/device.js';
import { resizeImage } from '../lib/image.js';
import { upload, remove } from '../lib/storage.js';
import { addBillboard } from '../city/data.js';
import { FILTERS } from '../game/postfx.js';
import { PHOTO } from '../config/car.js';
import { PHOTO_UI, CITY_NAME } from '../content.js';

let active = null;
export const isPhotoMode = () => !!active;

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const toBlob = (cv, type, q) => new Promise((r) => cv.toBlob(r, type, q));

/** Çerçeve: neon kenar + şehir adı + tarih (hem önizleme hem kayıt aynı çizer) */
function drawFrame(cv) {
  const g = cv.getContext('2d');
  const W = cv.width, H = cv.height, u = Math.min(W, H) / 100;
  const b = 2.2 * u;
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#ff3cac'); grad.addColorStop(0.5, '#7b2ff7'); grad.addColorStop(1, '#2de2e6');
  g.save();
  g.lineWidth = b; g.strokeStyle = grad; g.shadowColor = '#ff3cac'; g.shadowBlur = 2 * u;
  g.strokeRect(b * 1.2, b * 1.2, W - b * 2.4, H - b * 2.4);
  g.shadowBlur = 0;
  const barH = 9 * u;
  const bg = g.createLinearGradient(0, H - barH * 1.8, 0, H);
  bg.addColorStop(0, 'rgba(15,5,30,0)'); bg.addColorStop(1, 'rgba(15,5,30,.78)');
  g.fillStyle = bg; g.fillRect(0, H - barH * 1.8, W, barH * 1.8);
  g.textBaseline = 'alphabetic';
  g.font = `${5.4 * u}px "Monoton", "Righteous", sans-serif`;
  g.fillStyle = '#fff'; g.shadowColor = '#ff3cac'; g.shadowBlur = 1.6 * u;
  g.textAlign = 'left';
  g.fillText(CITY_NAME.toUpperCase(), b * 2.6, H - b * 2.6);
  g.shadowBlur = 0;
  g.font = `${4.2 * u}px "VT323", monospace`;
  g.fillStyle = '#f9c80e'; g.textAlign = 'right';
  g.fillText(PHOTO_UI.frameDate(new Date()), W - b * 2.6, H - b * 2.6);
  g.restore();
}

export function openPhotoMode(cityApi, { onExit } = {}) {
  if (active) return;
  const { engine, rig } = cityApi;
  let filter = 'yok';
  let framed = false;

  cityApi.setFrozen(true);
  cityApi.controls.setEnabled(false);
  rig.setMode('foto');
  engine.setPhotoResolution(true);
  document.body.classList.add('photo-on');

  const frameOverlay = el('div', { class: 'ph-frame', hidden: true },
    el('span', { class: 'ph-frame-name', text: CITY_NAME.toUpperCase() }),
    el('span', { class: 'ph-frame-date', text: PHOTO_UI.frameDate(new Date()) }),
  );
  const desktop = matchMedia('(pointer: fine)').matches;
  const hint = el('div', { class: 'ph-hint', text: desktop ? PHOTO_UI.hintDesktop : PHOTO_UI.hint });
  setTimeout(() => hint.classList.add('fade'), 3500);

  const frameBtn = el('button', {
    class: 'ph-chip', type: 'button', attrs: { 'aria-pressed': 'false' }, text: `🖼️ ${PHOTO_UI.frame}`,
    onclick: () => {
      framed = !framed;
      frameBtn.setAttribute('aria-pressed', String(framed));
      frameOverlay.hidden = !framed;
    },
  });
  const chips = FILTERS.map((f) => el('button', {
    class: 'ph-chip', type: 'button', text: PHOTO_UI.filters[f], attrs: { 'aria-pressed': String(f === filter) },
    onclick: (e) => {
      filter = f;
      engine.setFilter(f === 'yok' ? null : f);
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === e.currentTarget)));
    },
  }));
  const shoot = el('button', { class: 'ph-shoot', type: 'button', attrs: { 'aria-label': PHOTO_UI.shoot }, onclick: capture });
  const root = el('div', { class: 'photo-ui' },
    frameOverlay,
    el('div', { class: 'ph-top' },
      el('button', { class: 'ph-chip ph-exit', type: 'button', text: `✕ ${PHOTO_UI.exit}`, onclick: close }),
      frameBtn,
    ),
    hint,
    el('div', { class: 'ph-bottom' },
      el('div', { class: 'ph-filters' }, chips),
      shoot,
    ),
  );
  document.body.appendChild(root);

  function onKey(e) { if (e.key === 'Escape') { if (result) closeResult(); else close(); } }
  window.addEventListener('keydown', onKey);

  let result = null;
  async function capture() {
    vibrate(20);
    root.classList.add('flash');
    setTimeout(() => root.classList.remove('flash'), 250);
    const cv = engine.capture(PHOTO.exportMax);
    if (framed) drawFrame(cv);
    const blob = await toBlob(cv, 'image/jpeg', 0.9);
    if (!blob) { toast(errorText(null), 'error'); return; }
    showResult(blob);
  }

  function showResult(blob) {
    const url = URL.createObjectURL(blob);
    const name = `neon-sahil-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.jpg`;
    const file = new File([blob], name, { type: 'image/jpeg' });
    const canShare = !!navigator.canShare?.({ files: [file] });
    const caption = el('input', { class: 'input', type: 'text', maxLength: 60, placeholder: PHOTO_UI.captionPh });

    async function save() {
      if (isIOS && canShare) {
        // iPhone: paylaşım menüsünden "Görüntüyü Kaydet"
        try { await navigator.share({ files: [file] }); } catch { /* vazgeçti */ }
        return;
      }
      const a = el('a', { href: url, download: name });
      document.body.appendChild(a); a.click(); a.remove();
      toast(pick(PHOTO_UI.saved), 'ok');
    }
    async function share() {
      if (!canShare) { toast(PHOTO_UI.shareFail, 'error'); return; }
      try { await navigator.share({ files: [file], title: PHOTO_UI.shareTitle }); } catch { /* vazgeçti */ }
    }
    async function toBillboard() {
      const img = await resizeImage(file, { maxSize: 1280, quality: 0.82 });
      const path = `${state.user.id}/${crypto.randomUUID()}.${img.ext}`;
      await upload('billboard', path, img.blob);
      try { await addBillboard({ image_path: path, caption: caption.value.trim() || null }); }
      catch (e) { remove('billboard', [path]).catch(() => {}); throw e; }
      toast(PHOTO_UI.billboardDone, 'ok');
      vibrate([20, 40, 20]);
    }

    result = el('div', { class: 'ph-result', role: 'dialog', 'aria-modal': 'true' },
      el('div', { class: 'ph-result-card' },
        el('img', { class: 'ph-result-img', src: url, alt: '' }),
        el('div', { class: 'ph-result-actions' },
          el('button', { class: 'btn btn-cyan', type: 'button', text: PHOTO_UI.save, onclick: save }),
          canShare ? el('button', { class: 'btn btn-ghost', type: 'button', text: PHOTO_UI.share, onclick: share }) : null,
        ),
        caption,
        el('button', {
          class: 'btn btn-block', type: 'button', text: PHOTO_UI.billboard,
          onclick: (e) => withBusy(e.currentTarget, async () => {
            try { await toBillboard(); closeResult(); } catch (err) { toast(errorText(err), 'error'); }
          }),
        }),
        el('button', { class: 'btn btn-ghost btn-block', type: 'button', text: PHOTO_UI.again, onclick: closeResult }),
      ),
    );
    result.dataset.url = url;
    document.body.appendChild(result);
  }

  function closeResult() {
    if (!result) return;
    URL.revokeObjectURL(result.dataset.url);
    result.remove();
    result = null;
  }

  function close() {
    closeResult();
    window.removeEventListener('keydown', onKey);
    engine.setFilter(null);
    engine.setPhotoResolution(false);
    rig.exitPhoto();
    cityApi.setFrozen(false);
    cityApi.controls.setEnabled(true);
    document.body.classList.remove('photo-on');
    root.remove();
    active = null;
    onExit?.();
  }

  active = { close };
  return active;
}

export function closePhotoMode() { active?.close(); }
