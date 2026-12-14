// Ana ekran (Aşama 1): gün batımı + üst bar + menü. 3D şehir Aşama 2'de buraya gelir.
import { el, mount } from '../lib/dom.js';
import { supabase } from '../lib/supabase.js';
import { state, isAdmin, subscribe } from '../lib/state.js';
import { canOfferInstall, renderInstall } from './install.js';
import { sunsetBackground } from './backdrop.js';
import { openSheet } from './sheet.js';
import { openProfile } from './profile.js';
import { openAdmin } from './admin.js';
import { avatarEl } from './common.js';
import { CITY_NAME, UI } from '../content.js';

export function renderHome(root) {
  const menuBtn = el('button', { class: 'icon-btn', type: 'button', attrs: { 'aria-label': 'Menü' }, text: '☰', onclick: openMenu });
  const greet = el('div', { class: 'neon-sub' });
  const updateGreet = () => { greet.textContent = `Hoş geldin, ${state.profile?.display_name ?? ''}`; };
  updateGreet();
  subscribe(updateGreet);

  mount(root,
    sunsetBackground(),
    el('div', { class: 'hud-top' },
      el('div', {}, el('h1', { class: 'neon-title hud-title', text: CITY_NAME }), greet),
      menuBtn,
    ),
    el('div', { class: 'hud-center' },
      el('div', { class: 'card' },
        el('h2', { text: '🏗️ Yakında' }),
        el('p', { text: UI.cityUnderConstruction }),
        el('button', { class: 'btn', type: 'button', text: 'Menüyü aç', onclick: openMenu }),
      ),
    ),
  );
}

function openMenu() {
  const { body, close } = openSheet({ title: 'Menü' });
  const item = (ico, text, fn) => el('button', {
    class: 'menu-item', type: 'button', onclick: () => { close(); setTimeout(fn, 120); },
  }, el('span', { class: 'ico', text: ico }), el('span', { text }));

  mount(body,
    el('div', { class: 'me-card' },
      avatarEl(state.profile),
      el('div', {},
        el('div', { class: 'name', text: state.profile.display_name }),
        el('div', { class: 'small muted', text: isAdmin() ? 'Yönetici' : 'Üye' }),
      ),
    ),
    el('div', { class: 'menu-list' },
      item('👤', 'Profilim', openProfile),
      isAdmin() ? item('🛠️', 'Yönetim', openAdmin) : null,
      canOfferInstall() ? item('📲', 'Uygulamayı kur', () => {
        const root = document.getElementById('app');
        renderInstall(root, { onDone: () => renderHome(root) });
      }) : null,
      item('🚪', 'Çıkış yap', async () => { await supabase.auth.signOut(); location.reload(); }),
    ),
  );
}
