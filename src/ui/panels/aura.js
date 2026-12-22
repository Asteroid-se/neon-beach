// Aura sayfası: bakiyen, bu haftanın sıralaması, son hareketlerin, nasıl kazanılır.
// Bakiye ve sıralama city.aura'dan (canlı); geçmiş açılınca çekilir.
import { el, mount } from '../../lib/dom.js';
import { supabase } from '../../lib/supabase.js';
import { state } from '../../lib/state.js';
import { openSheet } from '../sheet.js';
import { AURA_UI } from '../../content.js';
import { AURA_RATES, AURA_SHOWN, AURA } from '../../config/economy.js';
import { auraOf, auraBoard, auraLeader, memberById, onCityData } from '../../city/data.js';

const fmt = (n) => Number(n).toLocaleString('tr-TR');
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const dateFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', timeZone: 'Europe/Istanbul' });

export function reasonText(reason) {
  return AURA_UI.reasons[reason] || reason;
}

export function openAura() {
  const { body, close } = openSheet({ title: AURA_UI.title, onClose: () => off() });
  const balanceEl = el('div', { class: 'au-balance' });
  const boardEl = el('div', {});
  const historyEl = el('div', {}, el('p', { class: 'small muted', text: '…' }));
  const emptyWeek = pick(AURA_UI.emptyWeek);

  function paintTop() {
    const me = auraOf(state.user.id);
    mount(balanceEl,
      el('span', { class: 'etiket', text: AURA_UI.balance }),
      el('b', { class: 'au-num', text: fmt(me.balance) }),
      el('span', { class: 'au-unit', text: AURA_UI.unit }),
    );
    const leader = auraLeader();
    const rows = auraBoard().filter((r) => r.week_earned > 0).slice(0, AURA.boardLimit);
    mount(boardEl,
      rows.length
        ? el('ol', { class: 'au-board' }, rows.map((r, i) => {
          const m = memberById(r.member_id);
          return el('li', { class: r.member_id === state.user.id ? 'me' : '' },
            el('span', { class: 'au-rank', text: r.member_id === leader ? '♛' : String(i + 1) }),
            el('span', { class: 'au-name', text: m?.display_name || '?', style: { color: m?.color } }),
            el('b', { text: fmt(r.week_earned) }),
          );
        }))
        : el('p', { class: 'empty', text: emptyWeek }),
    );
  }

  async function loadHistory() {
    const { data, error } = await supabase.from('aura_events')
      .select('id, amount, reason, created_at')
      .eq('member_id', state.user.id)
      .order('created_at', { ascending: false })
      .limit(AURA.historyLimit);
    if (error) { mount(historyEl, el('p', { class: 'small muted', text: error.message })); return; }
    mount(historyEl,
      data.length
        ? el('ul', { class: 'au-history' }, data.map((e) => el('li', {},
          el('span', { class: 'au-why', text: reasonText(e.reason) }),
          el('span', { class: 'au-date', text: dateFmt.format(new Date(e.created_at)) }),
          el('b', { class: e.amount > 0 ? 'plus' : 'minus', text: AURA_UI.amount(e.amount) }),
        )))
        : el('p', { class: 'empty', text: pick(AURA_UI.emptyHistory) }),
    );
  }

  const how = el('ul', { class: 'au-how' }, AURA_SHOWN.map((k) => el('li', {},
    el('span', { text: reasonText(k) }),
    el('b', { text: `+${fmt(AURA_RATES[k])}` }),
  )));

  mount(body,
    balanceEl,
    el('h3', { class: 'section-title', text: AURA_UI.week }),
    el('p', { class: 'small muted', text: AURA_UI.weekNote }),
    boardEl,
    el('h3', { class: 'section-title', text: AURA_UI.history }),
    historyEl,
    el('h3', { class: 'section-title', text: AURA_UI.how }),
    how,
  );
  paintTop();
  loadHistory();
  const off = onCityData((kind) => {
    if (kind === 'aura' || kind === 'all' || kind === 'members') { paintTop(); if (kind === 'aura') loadHistory(); }
  });
  return { close };
}
