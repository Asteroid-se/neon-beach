import { el } from '../lib/dom.js';
import { signedUrl } from '../lib/storage.js';

/** Üye avatarı: önce baş harf + renk, fotoğraf varsa imzalı adresle yüklenir */
export function avatarEl(profile, size = '') {
  const initial = (profile?.display_name || '?').trim().charAt(0).toLocaleUpperCase('tr-TR');
  const node = el('span', { class: `avatar ${size}`, style: { background: profile?.color || 'var(--pink)' }, text: initial, attrs: { 'aria-hidden': 'true' } });
  if (profile?.avatar_path) {
    signedUrl('avatars', profile.avatar_path).then((url) => {
      if (!url) return;
      const img = el('img', { src: url, alt: '' });
      img.onload = () => { node.textContent = ''; node.appendChild(img); };
    });
  }
  return node;
}

export function confirmAction(message) {
  return window.confirm(message);
}
