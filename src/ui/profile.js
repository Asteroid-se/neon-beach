// Profil: görünen ad, renk, avatar
import { el, mount, toast, withBusy, field } from '../lib/dom.js';
import { updateMyProfile, errorText } from '../lib/api.js';
import { resizeImage } from '../lib/image.js';
import { upload, remove } from '../lib/storage.js';
import { state, setState } from '../lib/state.js';
import { openSheet } from './sheet.js';
import { avatarEl } from './common.js';
import { vibrate } from '../lib/device.js';

const COLORS = ['#ff3cac', '#2de2e6', '#f9c80e', '#7b2ff7', '#ff6c11', '#3df58b', '#ff4365', '#00b3ff'];

export function openProfile() {
  const { body } = openSheet({ title: 'Profilim' });
  render(body);
}

function render(body) {
  const p = state.profile;
  let color = p.color;

  const avatarBox = el('div', {}, avatarEl(p, 'lg'));
  const fileInput = el('input', { type: 'file', accept: 'image/*', hidden: true });
  const avatarBtn = el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Fotoğraf değiştir', onclick: () => fileInput.click() });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    await withBusy(avatarBtn, async () => {
      try {
        const img = await resizeImage(file, { maxSize: 320, quality: 0.85, square: true });
        const path = `${p.id}/avatar-${Date.now()}.${img.ext}`;
        await upload('avatars', path, img.blob);
        const old = p.avatar_path;
        const updated = await updateMyProfile(p.id, { avatar_path: path });
        setState({ profile: updated });
        if (old) remove('avatars', [old]).catch(() => {});
        toast('Fotoğraf güncellendi', 'ok');
        render(body);
      } catch (e) {
        toast(errorText(e), 'error');
      }
    });
  });

  const name = el('input', { class: 'input', type: 'text', maxLength: 32, value: p.display_name, attrs: { autocomplete: 'nickname' } });

  const swatches = el('div', { class: 'swatches', attrs: { role: 'group', 'aria-label': 'Renk' } });
  const custom = el('input', { type: 'color', value: color, class: 'swatch', attrs: { 'aria-label': 'Özel renk' }, style: { padding: 0, background: 'none' } });
  function paint() {
    for (const b of swatches.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.c === color));
  }
  for (const c of COLORS) {
    swatches.appendChild(el('button', {
      class: 'swatch', type: 'button', dataset: { c }, style: { background: c, color: c },
      attrs: { 'aria-label': c },
      onclick: () => { color = c; custom.value = c; vibrate(8); paint(); },
    }));
  }
  custom.addEventListener('input', () => { color = custom.value; paint(); });
  swatches.appendChild(custom);
  paint();

  const save = el('button', {
    class: 'btn btn-block', type: 'button', text: 'Kaydet',
    onclick: () => withBusy(save, async () => {
      const n = name.value.trim();
      if (!n) { toast('İsim boş olamaz', 'error'); return; }
      try {
        const updated = await updateMyProfile(p.id, { display_name: n, color });
        setState({ profile: updated });
        toast('Kaydedildi', 'ok');
      } catch (e) {
        toast(errorText(e), 'error');
      }
    }),
  });

  mount(body,
    el('div', { class: 'me-card' }, avatarBox, el('div', { class: 'stack' }, avatarBtn, fileInput)),
    field('Görünen ad', name),
    el('div', { class: 'field' }, el('span', { class: 'field-label', text: 'Neon rengin' }), swatches),
    save,
  );
}
