// CSS ile çizilen neon gün batımı arka planı (3D şehir yokken ve giriş ekranlarında)
import { el } from '../lib/dom.js';
import palmUrl from '../assets/palm.svg';

export function sunsetBackground() {
  return el('div', { class: 'sunset-bg', attrs: { 'aria-hidden': 'true' } },
    el('div', { class: 'sun' }),
    el('img', { class: 'palm left', src: palmUrl, alt: '' }),
    el('img', { class: 'palm right', src: palmUrl, alt: '' }),
    el('div', { class: 'grid' }),
  );
}

import { CITY_NAME, CITY_TAGLINE } from '../content.js';

/** Şehir adı neon logosu */
export function brand(sub = CITY_TAGLINE) {
  return el('div', { class: 'brand' },
    el('h1', { class: 'neon-title', text: CITY_NAME }),
    sub ? el('div', { class: 'neon-sub', text: sub }) : null,
  );
}
