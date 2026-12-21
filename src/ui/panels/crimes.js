// Aranıyor listesi: suç öner, oy ver, çoğunluk onaylarsa yıldızlar binanın üstünde yanar.
import { el, mount, toast, withBusy, field } from '../../lib/dom.js';
import { errorText } from '../../lib/api.js';
import { state, isAdmin } from '../../lib/state.js';
import { openSheet } from '../sheet.js';
import { avatarEl, confirmAction } from '../common.js';
import { city, onCityData, proposeCrime, voteCrime, withdrawCrime, wantedStars, votesFor, memberById } from '../../city/data.js';
import { EMPTY_STATES, CRIME_EXAMPLES } from '../../content.js';
import { relative } from '../../lib/time.js';
import { vibrate } from '../../lib/device.js';

const starStr = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

export function openCrimes() {
  const { body } = openSheet({ title: 'Aranıyor', onClose: () => off() });
  const off = onCityData((k) => { if (['crimes', 'all', 'members'].includes(k)) render(); });
  let showForm = false;

  function render() {
    const others = state.members.filter((m) => m.id !== state.user.id);
    const ranking = state.members.map((m) => ({ m, s: wantedStars(m.id) })).sort((a, b) => b.s - a.s);
    const pending = city.crimes.filter((c) => c.status === 'pending');
    const decided = city.crimes.filter((c) => c.status !== 'pending');
    mount(body,
      el('p', { class: 'small muted', text: 'Bir arkadaşının "suçunu" öner, diğerleri oylasın. Çoğunluk onaylarsa yıldızları binasının üstünde yanar. Her pazartesi sıfırlanır.' }),
      el('div', { class: 'wanted-board' }, ranking.map(({ m, s }) => el('div', { class: 'wanted-row' },
        avatarEl(m),
        el('span', { class: 'grow', text: m.display_name }),
        el('span', { class: `stars${s ? ' on' : ''}`, text: starStr(s), attrs: { 'aria-label': `${s} yıldız` } }),
      ))),
      others.length
        ? el('button', { class: 'btn btn-cyan btn-block', type: 'button', text: showForm ? 'Vazgeç' : '+ Suç öner', onclick: () => { showForm = !showForm; render(); } })
        : el('p', { class: 'empty', text: 'Suçlayacak kimse yok. Önce arkadaş davet et.' }),
      showForm ? form(others) : null,
      el('div', { class: 'section' },
        el('h3', { class: 'section-title', text: 'Oylamada' }),
        pending.length ? el('div', { class: 'list' }, pending.map(crimeCard)) : el('p', { class: 'empty', text: EMPTY_STATES.crimes }),
      ),
      decided.length ? el('div', { class: 'section' },
        el('h3', { class: 'section-title', text: 'Bu haftanın kararları' }),
        el('div', { class: 'list' }, decided.map(crimeCard)),
      ) : null,
    );
  }

  function crimeCard(c) {
    const accused = memberById(c.accused);
    const by = memberById(c.proposed_by);
    const v = votesFor(c.id);
    const eligible = Math.max(1, state.members.length - 1);
    const needed = Math.floor(eligible / 2) + 1;
    const isAccused = c.accused === state.user.id;
    const canVote = c.status === 'pending' && !isAccused && !v.mine;
    const actions = [];
    if (canVote) {
      const yes = el('button', { class: 'btn btn-sm btn-cyan', type: 'button', text: 'suçlu' });
      const no = el('button', { class: 'btn btn-sm btn-ghost', type: 'button', text: 'masum' });
      const vote = (approve, btn) => withBusy(btn, async () => {
        try { await voteCrime(c.id, approve); vibrate(15); } catch (e) { toast(errorText(e), 'error'); }
      });
      yes.addEventListener('click', () => vote(true, yes));
      no.addEventListener('click', () => vote(false, no));
      actions.push(yes, no);
    }
    if (c.status === 'pending' && (c.proposed_by === state.user.id || isAdmin())) {
      actions.push(el('button', {
        class: 'btn btn-sm btn-danger', type: 'button', text: 'Geri çek',
        onclick: async () => {
          if (!confirmAction('Bu suç önerisi geri çekilsin mi?')) return;
          try { await withdrawCrime(c.id); } catch (e) { toast(errorText(e), 'error'); }
        },
      }));
    }
    const statusText = c.status === 'approved' ? 'ONAYLANDI' : c.status === 'rejected' ? 'REDDEDİLDİ' : `${v.yes}/${needed} evet · ${v.no} hayır`;
    return el('div', { class: `crime-card ${c.status}` },
      el('div', { class: 'crime-head' },
        avatarEl(accused),
        el('div', { class: 'grow' },
          el('div', { class: 'title', text: accused?.display_name ?? '?' }),
          el('div', { class: 'stars on', text: starStr(c.stars) }),
        ),
        el('span', { class: 'badge', text: statusText }),
      ),
      el('p', { class: 'crime-desc', text: `"${c.description}"` }),
      el('div', { class: 'small muted', text: `Öneren: ${by?.display_name ?? '?'} · ${relative(c.created_at)}${isAccused && c.status === 'pending' ? ' · Sanık sensin, oy veremezsin' : ''}${v.mine ? ` · Oyun: ${v.mine.approve ? 'suçlu' : 'masum'}` : ''}` }),
      actions.length ? el('div', { class: 'row', style: { marginTop: '8px' } }, actions) : null,
    );
  }

  function form(others) {
    let stars = 1;
    const who = el('select', { class: 'input' }, others.map((m) => el('option', { value: m.id, text: m.display_name })));
    const ex = CRIME_EXAMPLES[Math.floor(Math.random() * CRIME_EXAMPLES.length)];
    const desc = el('textarea', { class: 'input', maxLength: 140, rows: 3, placeholder: `Örn: ${ex}` });
    const picker = el('div', { class: 'star-picker', attrs: { role: 'radiogroup', 'aria-label': 'Yıldız' } });
    const paint = () => picker.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-checked', String(i < stars)));
    for (let i = 1; i <= 5; i++) {
      picker.appendChild(el('button', { type: 'button', text: '★', attrs: { role: 'radio', 'aria-label': `${i} yıldız` }, onclick: () => { stars = i; vibrate(6); paint(); } }));
    }
    paint();
    const err = el('div', { class: 'form-error' });
    const save = el('button', { class: 'btn btn-block', type: 'submit', text: 'Suçu öner' });
    return el('form', {
      class: 'card-inset',
      onsubmit: (e) => {
        e.preventDefault();
        const d = desc.value.trim();
        if (d.length < 3) { err.textContent = 'Biraz daha anlat (en az 3 harf).'; return; }
        withBusy(save, async () => {
          try {
            await proposeCrime({ accused: who.value, description: d, stars });
            showForm = false;
            toast('Suç kayda geçti. Oylama başladı.', 'ok');
            render();
          } catch (e2) { err.textContent = errorText(e2); }
        });
      },
    },
    field('Kim?', who),
    field('Suçu ne?', desc),
    field('Kaç yıldız?', picker),
    err, save);
  }

  render();
}
