// Safehouse: herkes bakabilir; sahibi renk, tabela ve fotoğrafları düzenler.
import { el, mount, toast, withBusy, field } from '../../lib/dom.js';
import { errorText } from '../../lib/api.js';
import { state } from '../../lib/state.js';
import { resizeImage } from '../../lib/image.js';
import { upload, remove, signedUrls } from '../../lib/storage.js';
import { openSheet } from '../sheet.js';
import { avatarEl, confirmAction } from '../common.js';
import { city, onCityData, safehouseOf, updateSafehouse, memberById, wantedStars } from '../../city/data.js';
import { PLOTS } from '../../city/map.js';
import { vibrate } from '../../lib/device.js';

const COLORS = ['#ff3cac', '#2de2e6', '#f9c80e', '#7b2ff7', '#ff6c11', '#3df58b', '#ffd1e8', '#b8f2e6', '#ffffff'];

function colorPicker(initial, onChange) {
  let color = initial;
  const wrap = el('div', { class: 'swatches' });
  const custom = el('input', { type: 'color', value: color, class: 'swatch', attrs: { 'aria-label': 'Özel renk' }, style: { padding: 0, background: 'none' } });
  const paint = () => wrap.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === color)));
  for (const c of COLORS) {
    wrap.appendChild(el('button', {
      class: 'swatch', type: 'button', dataset: { c }, style: { background: c, color: c }, attrs: { 'aria-label': c },
      onclick: () => { color = c; custom.value = c; vibrate(6); paint(); onChange(c); },
    }));
  }
  custom.addEventListener('input', () => { color = custom.value; paint(); onChange(color); });
  wrap.appendChild(custom);
  paint();
  return wrap;
}

export function openSafehouse(memberId, cityApi) {
  const member = memberById(memberId);
  const mine = memberId === state.user.id;
  const { body, close } = openSheet({ title: mine ? "🏠 Safehouse'un" : `🏡 ${member?.display_name ?? ''} safehouse'u`, onClose: () => off() });
  const off = onCityData((k) => { if (k === 'safehouses' || k === 'all') renderPhotos(); });
  const sh = safehouseOf(memberId);
  if (!sh) {
    mount(body, el('p', { class: 'empty', text: 'Bu üyenin henüz safehouse\'u yok (12 parsel dolu olabilir).' }));
    return;
  }
  const stars = wantedStars(memberId);
  const photos = el('div', { class: 'photo-grid' });

  async function renderPhotos() {
    const cur = safehouseOf(memberId);
    const paths = cur?.photo_paths || [];
    if (!paths.length) {
      mount(photos, el('p', { class: 'empty', text: mine ? 'Henüz fotoğraf yok. Evini göster!' : 'Henüz fotoğraf yok.' }));
      return;
    }
    const urls = await signedUrls('safehouse', paths);
    mount(photos, paths.map((p) => el('div', { class: 'photo' },
      urls[p] ? el('img', { src: urls[p], alt: '', loading: 'lazy' }) : el('span', { text: '…' }),
      mine ? el('button', {
        class: 'photo-x', type: 'button', text: '✕', attrs: { 'aria-label': 'Fotoğrafı sil' },
        onclick: async () => {
          if (!confirmAction('Fotoğraf silinsin mi?')) return;
          try {
            await updateSafehouse({ photo_paths: (safehouseOf(memberId).photo_paths || []).filter((x) => x !== p) });
            remove('safehouse', [p]).catch(() => {});
          } catch (e) { toast(errorText(e), 'error'); }
        },
      }) : null,
    )));
  }

  const header = el('div', { class: 'me-card' },
    avatarEl(member),
    el('div', {},
      el('div', { class: 'name', text: member?.display_name ?? '' }),
      el('div', { class: 'small muted', text: `Parsel #${sh.plot_index + 1}` }),
      stars ? el('div', { class: 'stars on', text: '★'.repeat(stars) }) : null,
    ),
  );

  const goBtn = !mine && cityApi ? el('button', {
    class: 'btn btn-ghost btn-block', type: 'button', text: '➜ Oraya git',
    onclick: () => { const p = PLOTS[sh.plot_index].front; cityApi.navigateTo({ x: p.x, z: p.z, label: `${member?.display_name} safehouse'u` }); close(); },
  }) : null;

  if (!mine) {
    mount(body, header, goBtn, el('h3', { class: 'section-title', text: 'Fotoğraflar' }), photos);
    renderPhotos();
    return;
  }

  // ---- Sahibi: düzenleme ----
  let buildingColor = sh.building_color;
  let signColor = sh.sign_color;
  const signText = el('input', { class: 'input', type: 'text', maxLength: 16, value: sh.sign_text, placeholder: 'Neon tabela yazısı' });
  const preview = el('div', { class: 'sign-preview' });
  const paintPreview = () => {
    preview.textContent = signText.value.toUpperCase() || ' ';
    preview.style.color = signColor;
    preview.style.textShadow = `0 0 8px ${signColor}, 0 0 18px ${signColor}`;
    preview.style.background = `linear-gradient(180deg, ${buildingColor}33, transparent)`;
  };
  signText.addEventListener('input', paintPreview);
  paintPreview();

  const save = el('button', {
    class: 'btn btn-block', type: 'button', text: 'Kaydet',
    onclick: () => withBusy(save, async () => {
      try {
        await updateSafehouse({ building_color: buildingColor, sign_text: signText.value.trim().slice(0, 16), sign_color: signColor });
        toast('Safehouse güncellendi', 'ok');
        vibrate(15);
      } catch (e) { toast(errorText(e), 'error'); }
    }),
  });

  const fileInput = el('input', { type: 'file', accept: 'image/*', hidden: true });
  const addPhoto = el('button', { class: 'btn btn-cyan btn-sm', type: 'button', text: '+ Fotoğraf ekle', onclick: () => fileInput.click() });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    const cur = safehouseOf(memberId).photo_paths || [];
    if (cur.length >= 6) { toast('En fazla 6 fotoğraf.', 'error'); return; }
    await withBusy(addPhoto, async () => {
      try {
        const img = await resizeImage(file, { maxSize: 1280, quality: 0.8 });
        const path = `${state.user.id}/${crypto.randomUUID()}.${img.ext}`;
        await upload('safehouse', path, img.blob);
        try {
          await updateSafehouse({ photo_paths: [...cur, path] });
        } catch (e) { remove('safehouse', [path]).catch(() => {}); throw e; }
        toast('Fotoğraf eklendi', 'ok');
      } catch (e) { toast(errorText(e), 'error'); }
    });
  });

  mount(body,
    header,
    preview,
    field('Tabela yazısı (en fazla 16)', signText),
    field('Tabela rengi', colorPicker(signColor, (c) => { signColor = c; paintPreview(); })),
    field('Bina rengi', colorPicker(buildingColor, (c) => { buildingColor = c; paintPreview(); })),
    save,
    el('div', { class: 'section', style: { marginTop: '22px' } },
      el('div', { class: 'row', style: { justifyContent: 'space-between' } },
        el('h3', { class: 'section-title', text: 'Fotoğraflar (en fazla 6)' }), addPhoto, fileInput),
      photos,
    ),
  );
  renderPhotos();
  void city;
}
