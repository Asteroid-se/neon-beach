// Çağrı cihazı ekranı: mobilde tam ekran, masaüstünde sağda yan panel.
// Klavye açılınca (iOS dahil) ekran görünür alana sığdırılır, yazma kutusu kaybolmaz.
import { el, mount } from '../../lib/dom.js';
import { state } from '../../lib/state.js';
import { avatarEl } from '../common.js';
import { chat, onChat, dmKey, otherOf, typingNames, setActive } from '../../chat/data.js';
import { renderThread } from './thread.js';
import { PAGER } from '../../content.js';
import { shortClock, dayLabel } from './format.js';

const stateListeners = new Set();
export function onPagerState(fn) { stateListeners.add(fn); return () => stateListeners.delete(fn); }

let current = null; // { root, close, show(key) }
export function isPagerOpen() { return !!current; }
export function isPagerFullscreen() { return !!current && !matchMedia('(min-width: 900px)').matches; }
export function pagerThread() { return current?.key ?? null; }

export function openPager({ thread = null } = {}) {
  if (current) { if (thread) current.show(thread); return; }
  const titleEl = el('div', { class: 'pg-title' });
  const subEl = el('div', { class: 'pg-sub' });
  const back = el('button', { class: 'pg-btn', type: 'button', text: '◀', attrs: { 'aria-label': 'Geri' }, hidden: true });
  const closeBtn = el('button', { class: 'pg-btn', type: 'button', text: '✕', attrs: { 'aria-label': 'Kapat' } });
  const screen = el('div', { class: 'pg-screen' });
  const root = el('section', { class: 'pager', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-label': PAGER.title } },
    el('div', { class: 'pg-shell' },
      el('div', { class: 'pg-brand' }, el('span', { class: 'pg-led' }), el('span', { text: 'NEON-COM 86' })),
      el('header', { class: 'pg-head' }, back, el('div', { class: 'pg-titles' }, titleEl, subEl), closeBtn),
      screen,
    ),
  );
  document.body.appendChild(root);
  requestAnimationFrame(() => root.classList.add('open'));

  let view = null; // aktif görünümün temizleyicisi
  const api = { root, key: null, show, close };
  current = api;

  // ---- Klavye: görünür alana sığdır ----
  const vv = window.visualViewport;
  function fit() {
    if (!vv || matchMedia('(min-width: 900px)').matches) { root.style.height = ''; root.style.top = ''; return; }
    root.style.height = `${vv.height}px`;
    root.style.top = `${vv.offsetTop}px`;
    view?.onResize?.();
  }
  vv?.addEventListener('resize', fit);
  vv?.addEventListener('scroll', fit);
  fit();

  function onKey(e) { if (e.key === 'Escape') { if (api.key) showList(); else close(); } }
  window.addEventListener('keydown', onKey);
  back.addEventListener('click', () => showList());
  closeBtn.addEventListener('click', close);

  const off = onChat((type, detail) => {
    if (!api.key && ['unread', 'typing', 'message'].includes(type)) renderList();
    if (api.key && type === 'typing' && detail === api.key) view?.onTyping?.();
  });

  function setTitle(t, s) { titleEl.textContent = t; subEl.textContent = s || ''; }

  // ---- Sohbet listesi ----
  function showList() {
    view?.destroy?.();
    view = null;
    api.key = null;
    setActive(null);
    back.hidden = true;
    setTitle(PAGER.title, `${state.profile.display_name} · ${state.members.length} kişilik ağ`);
    renderList();
    stateListeners.forEach((f) => f('list'));
  }

  function row(key, { icon, name, sub, color }) {
    const unread = chat.unread.get(key) || 0;
    const typing = typingNames(key);
    const last = chat.lastAt.get(key);
    return el('button', { class: `pg-row${unread ? ' unread' : ''}`, type: 'button', onclick: () => show(key) },
      icon,
      el('span', { class: 'pg-row-main' },
        el('span', { class: 'pg-row-name', text: name, style: color ? { color } : undefined }),
        el('span', { class: `pg-row-sub${typing.length ? ' typing' : ''}`, text: typing.length ? `${typing.join(', ')} yazıyor…` : sub }),
      ),
      el('span', { class: 'pg-row-side' },
        last ? el('span', { class: 'pg-row-time', text: `${dayLabel(last, true)} ${shortClock(last)}`.trim() }) : null,
        unread ? el('span', { class: 'pg-badge', text: unread > 99 ? '99+' : String(unread) }) : null,
      ),
    );
  }

  function renderList() {
    if (api.key) return;
    const others = state.members.filter((m) => m.id !== state.user.id)
      .map((m) => ({ m, key: dmKey(m.id) }))
      .sort((a, b) => (chat.lastAt.get(b.key) || '').localeCompare(chat.lastAt.get(a.key) || '') || a.m.display_name.localeCompare(b.m.display_name, 'tr'));
    mount(screen,
      el('div', { class: 'pg-list-wrap' },
        row('grup', { icon: el('span', { class: 'pg-row-ico', text: '📡' }), name: PAGER.group, sub: PAGER.groupSub }),
        el('div', { class: 'pg-sep', text: '— BİREBİR KANALLAR —' }),
        others.length
          ? others.map(({ m, key }) => row(key, { icon: avatarEl(m), name: m.display_name, sub: PAGER.dmSub, color: m.color }))
          : el('p', { class: 'pg-empty', text: PAGER.noMembers }),
      ),
    );
  }

  // ---- Bir sohbet ----
  function show(key) {
    view?.destroy?.();
    api.key = key;
    back.hidden = false;
    const other = otherOf(key);
    const m = other && state.members.find((x) => x.id === other);
    if (key !== 'grup' && !m) { showList(); return; }
    setTitle(key === 'grup' ? `📡 ${PAGER.group}` : `📟 ${m.display_name}`, key === 'grup' ? `${state.members.length} kişi dinliyor` : PAGER.dmSub);
    setActive(key);
    view = renderThread(screen, key);
    stateListeners.forEach((f) => f('thread', key));
  }

  function close() {
    if (!current) return;
    view?.destroy?.();
    setActive(null);
    off();
    vv?.removeEventListener('resize', fit);
    vv?.removeEventListener('scroll', fit);
    window.removeEventListener('keydown', onKey);
    root.classList.remove('open');
    current = null;
    setTimeout(() => root.remove(), 250);
    stateListeners.forEach((f) => f('closed'));
  }

  stateListeners.forEach((f) => f('opened'));
  if (thread) show(thread); else showList();
}
