// Billboardlar: üyelerin fotoğraf/memeleri şehirdeki dev panolarda döner.
import { el, mount, toast, withBusy, field } from '../../lib/dom.js';
import { errorText } from '../../lib/api.js';
import { state, isAdmin } from '../../lib/state.js';
import { resizeImage } from '../../lib/image.js';
import { upload, remove, signedUrls } from '../../lib/storage.js';
import { openSheet } from '../sheet.js';
import { confirmAction } from '../common.js';
import { city, onCityData, addBillboard, deleteBillboard, memberById } from '../../city/data.js';
import { EMPTY_STATES } from '../../content.js';

export function openBillboards() {
  const { body } = openSheet({ title: '🖼️ Billboardlar', onClose: () => off() });
  const off = onCityData((k) => { if (k === 'billboards' || k === 'all') render(); });
  let pending = null; // { blob, ext, url }

  const fileInput = el('input', { type: 'file', accept: 'image/*', hidden: true });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    try {
      const img = await resizeImage(file, { maxSize: 1280, quality: 0.8 });
      if (pending?.url) URL.revokeObjectURL(pending.url);
      pending = { ...img, url: URL.createObjectURL(img.blob) };
      render();
    } catch (e) { toast(errorText(e), 'error'); }
  });

  async function render() {
    const caption = el('input', { class: 'input', type: 'text', maxLength: 60, placeholder: 'Altyazı (isteğe bağlı)' });
    const save = el('button', { class: 'btn btn-block', type: 'button', text: 'Billboarda as' });
    save.addEventListener('click', () => withBusy(save, async () => {
      try {
        const path = `${state.user.id}/${crypto.randomUUID()}.${pending.ext}`;
        await upload('billboard', path, pending.blob);
        try { await addBillboard({ image_path: path, caption: caption.value.trim() || null }); }
        catch (e) { remove('billboard', [path]).catch(() => {}); throw e; }
        URL.revokeObjectURL(pending.url);
        pending = null;
        toast('Billboard yayında. Şehir seni izliyor.', 'ok');
        render();
      } catch (e) { toast(errorText(e), 'error'); }
    }));

    const grid = el('div', { class: 'splash-grid' });
    mount(body,
      el('p', { class: 'small muted', text: 'Yüklediğin görseller şehirdeki dev panolarda sırayla döner. Sarı çerçeveli pano son yarış kazananına ayrıldı.' }),
      pending
        ? el('div', { class: 'card-inset' },
          el('img', { class: 'bb-preview', src: pending.url, alt: '' }),
          field('Altyazı', caption), save,
          el('button', { class: 'btn btn-ghost btn-block', type: 'button', text: 'Vazgeç', style: { marginTop: '8px' }, onclick: () => { URL.revokeObjectURL(pending.url); pending = null; render(); } }))
        : el('button', { class: 'btn btn-block', type: 'button', text: '+ Görsel yükle', onclick: () => fileInput.click() }),
      fileInput,
      el('h3', { class: 'section-title', text: 'Panodakiler', style: { marginTop: '20px' } }),
      city.billboards.length ? grid : el('p', { class: 'empty', text: EMPTY_STATES.billboards }),
    );
    if (!city.billboards.length) return;
    const urls = await signedUrls('billboard', city.billboards.map((b) => b.image_path));
    mount(grid, city.billboards.map((b) => {
      const canDel = b.uploaded_by === state.user.id || isAdmin();
      return el('div', { class: 'splash-thumb' },
        urls[b.image_path] ? el('img', { src: urls[b.image_path], alt: '', loading: 'lazy' }) : null,
        el('span', { class: 'cap', text: [b.caption, memberById(b.uploaded_by)?.display_name].filter(Boolean).join(' · ') }),
        canDel ? el('button', {
          class: 'photo-x', type: 'button', text: '✕', attrs: { 'aria-label': 'Sil' },
          onclick: async () => {
            if (!confirmAction('Bu billboard kaldırılsın mı?')) return;
            try { await deleteBillboard(b.id); remove('billboard', [b.image_path]).catch(() => {}); }
            catch (e) { toast(errorText(e), 'error'); }
          },
        }) : null,
      );
    }));
  }
  render();
}
