// Safehouse: herkes bakabilir; sahibi tasarımcıyı açar ve fotoğrafları düzenler.
import { el, mount, toast, withBusy } from '../../lib/dom.js';
import { errorText } from '../../lib/api.js';
import { state } from '../../lib/state.js';
import { resizeImage } from '../../lib/image.js';
import { upload, remove, signedUrls } from '../../lib/storage.js';
import { openSheet } from '../sheet.js';
import { avatarEl, confirmAction } from '../common.js';
import { onCityData, safehouseOf, updateSafehouse, memberById, wantedStars, crownedMember } from '../../city/data.js';
import { houseOf } from '../../safehouse/design.js';
import { openHouseEditor } from './house-editor.js';
import { openInterior } from './interior-view.js';
import { SAFEHOUSE_UI, INTERIOR_UI } from '../../content.js';
import { PLOTS } from '../../city/map.js';

export function openSafehouse(memberId, cityApi) {
  const member = memberById(memberId);
  const mine = memberId === state.user.id;
  const { body, close } = openSheet({ title: mine ? "Safehouse'un" : `${member?.display_name ?? ''} safehouse'u`, onClose: () => off() });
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
      crownedMember() === memberId ? el('div', { class: 'small', style: { color: '#f9c80e' }, text: INTERIOR_UI.crown }) : null,
    ),
  );
  const design = () => { close(); openHouseEditor(cityApi); };
  // içeri gir: herkes bakar; sahibi değilse ana (pembe) buton bu
  const enterBtn = cityApi ? el('button', {
    class: mine ? 'btn btn-ghost btn-block' : 'btn btn-block', type: 'button', text: INTERIOR_UI.enter,
    style: { marginTop: '10px' },
    onclick: () => { close(); openInterior(cityApi, memberId, { onDesign: design }); },
  }) : null;

  const goBtn = !mine && cityApi ? el('button', {
    class: 'btn btn-ghost btn-block', type: 'button', text: 'oraya git →',
    onclick: () => { const p = PLOTS[sh.plot_index].front; cityApi.navigateTo({ x: p.x, z: p.z, label: `${member?.display_name} safehouse'u` }); close(); },
  }) : null;

  if (!mine) {
    mount(body, header, enterBtn, goBtn, el('h3', { class: 'section-title', text: 'Fotoğraflar' }), photos);
    renderPhotos();
    return;
  }

  // ---- Sahibi: tasarım özeti + tasarımcı ----
  const look = houseOf(sh);
  const preview = el('div', { class: 'sign-preview' });
  preview.textContent = (sh.sign_text || '').toUpperCase() || ' ';
  preview.style.color = sh.sign_color;
  preview.style.textShadow = `0 0 8px ${sh.sign_color}, 0 0 18px ${sh.sign_color}`;
  preview.style.background = `linear-gradient(180deg, ${look.renk.ana}33, transparent)`;
  const summary = el('p', { class: 'small muted', text: `${SAFEHOUSE_UI.styles[look.stil].name} · ${look.kat} ${SAFEHOUSE_UI.floorsShort}` });
  const designBtn = cityApi ? el('button', {
    class: 'btn btn-block', type: 'button', text: SAFEHOUSE_UI.open,
    onclick: design,
  }) : null;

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
    summary,
    designBtn,
    enterBtn,
    el('div', { class: 'section', style: { marginTop: '22px' } },
      el('div', { class: 'row', style: { justifyContent: 'space-between' } },
        el('h3', { class: 'section-title', text: 'Fotoğraflar (en fazla 6)' }), addPhoto, fileInput),
      photos,
    ),
  );
  renderPhotos();
}
