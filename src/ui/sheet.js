// Alttan açılan panel (masaüstünde ve yatayda sağdan açılır).
import { el } from '../lib/dom.js';

let openCount = 0;

// Nova Edge: başlıklarda emoji yok. Eski çağrılar emojiyle gelirse baştaki emoji atılır.
const LEAD_EMOJI = /^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u;
const cleanTitle = (t) => String(t || '').replace(LEAD_EMOJI, '');

export function openSheet({ title, full = false, onClose } = {}) {
  title = cleanTitle(title);
  const body = el('div', { class: 'sheet-body' });
  const titleEl = el('h2', { text: title || '' });
  const closeBtn = el('button', { class: 'icon-btn', attrs: { type: 'button', 'aria-label': 'Kapat' }, text: '✕' });
  const sheet = el('section', { class: `sheet${full ? ' full' : ''}`, attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-label': title || '' } },
    el('div', { class: 'sheet-grip' }),
    el('header', { class: 'sheet-head' }, titleEl, closeBtn),
    body,
  );
  const backdrop = el('div', { class: 'sheet-backdrop' });

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    openCount--;
    sheet.classList.remove('open');
    backdrop.classList.remove('open');
    window.removeEventListener('keydown', onKey);
    setTimeout(() => { sheet.remove(); backdrop.remove(); }, 300);
    onClose?.();
  }
  function onKey(e) { if (e.key === 'Escape') close(); }

  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', close);
  window.addEventListener('keydown', onKey);

  document.body.append(backdrop, sheet);
  openCount++;
  requestAnimationFrame(() => { sheet.classList.add('open'); backdrop.classList.add('open'); });

  return { sheet, body, close, setTitle: (t) => { titleEl.textContent = cleanTitle(t); } };
}

export function anySheetOpen() {
  return openCount > 0;
}
