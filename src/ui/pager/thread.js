// Tek bir sohbetin ekranı: mesaj akışı, tepkiler, yanıt, silme, foto, yazma kutusu.
import { el, mount, toast } from '../../lib/dom.js';
import { state } from '../../lib/state.js';
import { errorText } from '../../lib/api.js';
import { signedUrl } from '../../lib/storage.js';
import { vibrate, isMobile } from '../../lib/device.js';
import { confirmAction } from '../common.js';
import {
  chat, onChat, loadThread, findMessage, sendMessage, deleteMessage, toggleReaction,
  sendTyping, typingNames,
} from '../../chat/data.js';
import { CHAT } from '../../config/chat.js';
import { PAGER, PAGER_PLACEHOLDERS, TYPING_LINES, EMPTY_STATES } from '../../content.js';
import { shortClock, dayKey, dayLabel, systemText } from './format.js';

const member = (id) => state.members.find((m) => m.id === id);
const nameOf = (id) => (id === state.user.id ? PAGER.you : member(id)?.display_name ?? '?');
const snippet = (m) => (m.deleted_at ? PAGER.deleted : m.body ? m.body.slice(0, 80) : PAGER.photo);

export function renderThread(screen, key) {
  const isGroup = key === 'grup';
  const list = el('div', { class: 'pg-msgs', attrs: { role: 'log', 'aria-live': 'polite' } });
  const typingEl = el('div', { class: 'pg-typing' });
  const replyBar = el('div', { class: 'pg-replybar', hidden: true });
  const fileInput = el('input', { type: 'file', accept: 'image/*', hidden: true });
  const photoBtn = el('button', { class: 'pg-btn pg-photo', type: 'button', text: '📷', attrs: { 'aria-label': 'Fotoğraf gönder' } });
  const input = el('textarea', {
    class: 'pg-input', rows: 1, maxLength: CHAT.maxLength,
    placeholder: PAGER_PLACEHOLDERS[Math.floor(Math.random() * PAGER_PLACEHOLDERS.length)],
    attrs: { enterkeyhint: 'send', 'aria-label': 'Mesaj' },
  });
  const sendBtn = el('button', { class: 'pg-btn pg-send', type: 'button', text: '➤', attrs: { 'aria-label': 'Gönder' } });
  const preview = el('div', { class: 'pg-preview', hidden: true });
  const composer = el('div', { class: 'pg-composer' }, photoBtn, fileInput, input, sendBtn);
  mount(screen, el('div', { class: 'pg-thread' }, list, typingEl, replyBar, preview, composer));

  let replyTo = null;
  let pendingFile = null;
  let openActions = null; // id
  const nodes = new Map(); // id → { node, sig }
  let destroyed = false;

  // ---------- Kaydırma ----------
  const nearBottom = () => list.scrollHeight - list.scrollTop - list.clientHeight < 120;
  const toBottom = () => { list.scrollTop = list.scrollHeight; };

  // ---------- Mesaj düğümü ----------
  function receiptFor(m) {
    if (m.sender !== state.user.id || m.deleted_at) return '';
    const t = chat.threads.get(key);
    const lastMine = [...(t?.messages || [])].reverse().find((x) => x.sender === state.user.id && !x.deleted_at);
    if (lastMine?.id !== m.id) return '';
    const reads = chat.reads.get(key);
    if (!reads) return PAGER.sent;
    let n = 0;
    for (const [id, at] of reads) if (id !== state.user.id && at >= m.created_at) n++;
    if (!n) return PAGER.sent;
    return isGroup ? PAGER.seenBy(n) : PAGER.seen;
  }

  function signature(m) {
    const r = (chat.reactions.get(m.id) || []).map((x) => x.member_id + x.emoji).sort().join(',');
    return [m.deleted_at, m.body, r, receiptFor(m), openActions === m.id, m.reply_to && findMessage(m.reply_to)?.deleted_at].join('|');
  }

  function reactionChips(m) {
    const list2 = chat.reactions.get(m.id) || [];
    if (!list2.length) return null;
    const by = new Map();
    for (const r of list2) {
      if (!by.has(r.emoji)) by.set(r.emoji, []);
      by.get(r.emoji).push(r.member_id);
    }
    return el('div', { class: 'pg-reacts' }, [...by].map(([emoji, ids]) => el('button', {
      class: `pg-react${ids.includes(state.user.id) ? ' mine' : ''}`, type: 'button',
      attrs: { 'aria-label': `${emoji} ${ids.map(nameOf).join(', ')}`, title: ids.map(nameOf).join(', ') },
      onclick: (e) => { e.stopPropagation(); react(m, emoji); },
    }, emoji, el('span', { text: String(ids.length) }))));
  }

  function actionsFor(m) {
    if (openActions !== m.id || m.deleted_at) return null;
    return el('div', { class: 'pg-actions', onclick: (e) => e.stopPropagation() },
      el('div', { class: 'pg-emoji-row' }, CHAT.reactions.map((emoji) => el('button', {
        class: 'pg-emoji', type: 'button', text: emoji, attrs: { 'aria-label': `${emoji} tepkisi` },
        onclick: () => { react(m, emoji); openActions = null; render(); },
      }))),
      el('div', { class: 'pg-action-row' },
        el('button', { class: 'pg-act', type: 'button', text: `↩ ${PAGER.reply}`, onclick: () => { setReply(m); openActions = null; render(); input.focus(); } }),
        m.sender === state.user.id ? el('button', {
          class: 'pg-act danger', type: 'button', text: `💥 ${PAGER.delete}`,
          onclick: async () => {
            if (!confirmAction(PAGER.deleteConfirm)) return;
            openActions = null;
            try { await deleteMessage(m.id); vibrate(20); } catch (e) { toast(errorText(e), 'error'); }
            render();
          },
        }) : null,
      ),
    );
  }

  function buildNode(m, prev) {
    if (m.kind === 'system') {
      const sys = systemText(m);
      return el('div', { class: 'pg-msg system', dataset: { id: m.id } },
        el('div', { class: 'pg-system' }, el('span', { class: 'pg-system-ico', text: sys.ico }),
          el('span', {}, el('span', { text: sys.text }), sys.sub ? el('span', { class: 'pg-system-sub', text: sys.sub }) : null)),
        el('div', { class: 'pg-meta', text: shortClock(m.created_at) }),
      );
    }
    const mine = m.sender === state.user.id;
    const showName = isGroup && !mine && (!prev || prev.sender !== m.sender || prev.kind === 'system' || dayKey(prev.created_at) !== dayKey(m.created_at));
    const who = member(m.sender);
    const bubble = el('div', { class: 'pg-bubble', attrs: { role: 'button', tabindex: '0', 'aria-label': 'Mesaj seçenekleri' } });
    if (m.deleted_at) {
      bubble.classList.add('deleted');
      bubble.appendChild(el('span', { text: PAGER.deleted }));
    } else {
      if (m.reply_to) {
        const q = findMessage(m.reply_to);
        bubble.appendChild(el('button', {
          class: 'pg-quote', type: 'button',
          onclick: (e) => { e.stopPropagation(); jumpTo(m.reply_to); },
        }, el('b', { text: q ? nameOf(q.sender || '') : '…' }), el('span', { text: q ? snippet(q) : '—' })));
      }
      if (m.image_path) {
        const img = el('img', { class: 'pg-img', alt: 'Fotoğraf', loading: 'lazy' });
        img.addEventListener('click', (e) => { e.stopPropagation(); lightbox(img.src); });
        img.addEventListener('load', () => { if (stickBottom) toBottom(); });
        signedUrl('chat', m.image_path).then((u) => { if (u) img.src = u; });
        bubble.appendChild(img);
      }
      if (m.body) bubble.appendChild(el('div', { class: 'pg-text', text: m.body }));
    }
    const toggle = () => { if (m.deleted_at) return; openActions = openActions === m.id ? null : m.id; vibrate(8); render(); };
    bubble.addEventListener('click', toggle);
    bubble.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    bubble.addEventListener('contextmenu', (e) => { e.preventDefault(); toggle(); });
    const receipt = receiptFor(m);
    return el('div', { class: `pg-msg ${mine ? 'mine' : 'theirs'}`, dataset: { id: m.id } },
      showName ? el('div', { class: 'pg-from', text: who?.display_name ?? '?', style: { color: who?.color || '#7dffa0' } }) : null,
      bubble,
      reactionChips(m),
      el('div', { class: 'pg-meta' }, shortClock(m.created_at), receipt ? el('span', { class: 'pg-receipt', text: ` · ${receipt}` }) : null),
      actionsFor(m),
    );
  }

  // ---------- Çizim (anahtarlı: değişmeyen mesajlar yeniden çizilmez) ----------
  let stickBottom = true;
  let olderBtn = null;
  function render({ keepOffset = false } = {}) {
    if (destroyed) return;
    const t = chat.threads.get(key);
    if (!t) return;
    stickBottom = nearBottom();
    const fromBottom = list.scrollHeight - list.scrollTop;
    const children = [];
    if (t.hasMore && t.messages.length) {
      olderBtn = olderBtn || el('button', { class: 'pg-older', type: 'button', text: `▲ ${PAGER.older}`, onclick: loadOlder });
      children.push(olderBtn);
    }
    if (!t.messages.length) children.push(el('p', { class: 'pg-empty', text: isGroup ? EMPTY_STATES.pager : PAGER.dmEmpty }));
    let prev = null;
    const seen = new Set();
    for (const m of t.messages) {
      if (!prev || dayKey(prev.created_at) !== dayKey(m.created_at)) {
        children.push(el('div', { class: 'pg-day', text: `— ${dayLabel(m.created_at)} —` }));
      }
      const sig = signature(m) + '|' + (prev ? prev.sender + prev.kind + dayKey(prev.created_at) : '');
      let entry = nodes.get(m.id);
      if (!entry || entry.sig !== sig) {
        entry = { node: buildNode(m, prev), sig };
        nodes.set(m.id, entry);
      }
      children.push(entry.node);
      seen.add(m.id);
      prev = m;
    }
    for (const id of nodes.keys()) if (!seen.has(id)) nodes.delete(id);
    mount(list, children);
    if (keepOffset) list.scrollTop = list.scrollHeight - fromBottom;
    else if (stickBottom) toBottom();
    else list.scrollTop = list.scrollHeight - fromBottom;
  }

  function renderTyping() {
    const names = typingNames(key);
    if (!names.length) { typingEl.textContent = ''; typingEl.classList.remove('on'); return; }
    const line = TYPING_LINES[Math.floor((Date.now() / 6000) % TYPING_LINES.length)];
    typingEl.textContent = line.replace('{isim}', names.join(', '));
    typingEl.classList.add('on');
  }

  async function loadOlder() {
    olderBtn.disabled = true;
    try { await loadThread(key, { older: true }); } catch (e) { toast(errorText(e), 'error'); }
    olderBtn.disabled = false;
    render({ keepOffset: true });
  }

  function jumpTo(id) {
    const n = list.querySelector(`[data-id="${CSS.escape(id)}"]`);
    if (!n) return;
    n.scrollIntoView({ block: 'center', behavior: 'smooth' });
    n.classList.add('flash');
    setTimeout(() => n.classList.remove('flash'), 1200);
  }

  async function react(m, emoji) {
    try { await toggleReaction(m.id, emoji); vibrate(8); } catch (e) { toast(errorText(e), 'error'); }
  }

  function setReply(m) {
    replyTo = m;
    if (!m) { replyBar.hidden = true; return; }
    mount(replyBar,
      el('div', { class: 'pg-replybar-text' }, el('b', { text: `↩ ${nameOf(m.sender)}` }), el('span', { text: snippet(m) })),
      el('button', { class: 'pg-btn', type: 'button', text: '✕', attrs: { 'aria-label': 'Yanıtı iptal et' }, onclick: () => setReply(null) }),
    );
    replyBar.hidden = false;
  }

  function lightbox(src) {
    if (!src) return;
    const box = el('div', { class: 'pg-lightbox', onclick: () => box.remove() },
      el('img', { src, alt: 'Fotoğraf' }),
      el('button', { class: 'pg-btn pg-lightbox-x', type: 'button', text: '✕', attrs: { 'aria-label': 'Kapat' } }),
    );
    document.body.appendChild(box);
  }

  // ---------- Yazma ----------
  function autosize() {
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
  }
  input.addEventListener('input', () => { autosize(); if (input.value.trim()) sendTyping(key); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !isMobile) { e.preventDefault(); send(); }
  });
  input.addEventListener('focus', () => setTimeout(toBottom, 300));

  photoBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const f = fileInput.files?.[0];
    fileInput.value = '';
    if (!f) return;
    if (pendingFile?.url) URL.revokeObjectURL(pendingFile.url);
    pendingFile = { file: f, url: URL.createObjectURL(f) };
    mount(preview,
      el('img', { src: pendingFile.url, alt: '' }),
      el('span', { class: 'pg-preview-text', text: 'Fotoğraf hazır. İstersen bir şey yaz, sonra ➤' }),
      el('button', { class: 'pg-btn', type: 'button', text: '✕', attrs: { 'aria-label': 'Fotoğrafı kaldır' }, onclick: clearFile }),
    );
    preview.hidden = false;
  });
  function clearFile() {
    if (pendingFile?.url) URL.revokeObjectURL(pendingFile.url);
    pendingFile = null;
    preview.hidden = true;
  }

  let sending = false;
  async function send() {
    if (sending) return;
    const body = input.value;
    if (!body.trim() && !pendingFile) return;
    sending = true;
    sendBtn.disabled = true;
    sendBtn.classList.add('busy');
    try {
      await sendMessage(key, { body, file: pendingFile?.file, replyTo: replyTo?.id });
      input.value = '';
      autosize();
      setReply(null);
      clearFile();
      vibrate(10);
      stickBottom = true;
      render();
      toBottom();
    } catch (e) {
      toast(errorText(e), 'error');
    } finally {
      sending = false;
      sendBtn.disabled = false;
      sendBtn.classList.remove('busy');
    }
  }
  sendBtn.addEventListener('click', send);
  // dışarı dokununca eylem menüsünü kapat
  list.addEventListener('click', (e) => { if (openActions && !e.target.closest('.pg-bubble, .pg-actions')) { openActions = null; render(); } });

  // ---------- Canlı ----------
  const off = onChat((type, detail) => {
    if (type === 'message' && detail.thread_key === key) render();
    else if (type === 'message' && findMessage(detail.id)) render();
    else if (type === 'reactions' || type === 'reads') render();
    else if (type === 'thread' && detail === key) { nodes.clear(); render(); }
    else if (type === 'typing' && detail === key) renderTyping();
  });
  const typingTimer = setInterval(renderTyping, 1000);

  list.appendChild(el('p', { class: 'pg-empty', text: '··· frekans aranıyor ···' }));
  loadThread(key).then(() => { render(); toBottom(); }).catch((e) => {
    mount(list, el('p', { class: 'pg-empty', text: errorText(e) }));
  });
  if (!isMobile) setTimeout(() => input.focus(), 50);

  return {
    onTyping: renderTyping,
    onResize: () => { if (stickBottom) toBottom(); },
    destroy() {
      destroyed = true;
      off();
      clearInterval(typingTimer);
      clearFile();
    },
  };
}
