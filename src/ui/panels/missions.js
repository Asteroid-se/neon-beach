// Görev panosu: buluşma planları. "Görevi kabul et" ile katıl.
import { el, mount, toast, withBusy, field } from '../../lib/dom.js';
import { errorText } from '../../lib/api.js';
import { state, isAdmin } from '../../lib/state.js';
import { openSheet } from '../sheet.js';
import { avatarEl, confirmAction } from '../common.js';
import { city, onCityData, createMission, deleteMission, joinMission, leaveMission, missionParticipants, memberById } from '../../city/data.js';
import { PLACES, placePos } from '../../city/map.js';
import { PLACE_NAMES, EMPTY_STATES } from '../../content.js';
import { shortDate, relative, istanbulLocalToIso, isoToIstanbulLocal } from '../../lib/time.js';
import { vibrate } from '../../lib/device.js';

export function placeOptions() {
  const opts = [['', 'Haritada yer seçme (isteğe bağlı)']];
  for (const key of Object.keys(PLACES)) opts.push([key, PLACE_NAMES[key] || key]);
  for (const sh of city.safehouses) {
    if (sh.plot_index === null) continue;
    const m = memberById(sh.member_id);
    opts.push([`safehouse:${sh.plot_index}`, `${m?.display_name ?? 'Biri'} safehouse'u`]);
  }
  return opts;
}

export function placeLabel(key) {
  if (!key) return '';
  if (key.startsWith('safehouse:')) {
    const idx = Number(key.split(':')[1]);
    const sh = city.safehouses.find((s) => s.plot_index === idx);
    const m = sh && memberById(sh.member_id);
    return m ? `${m.display_name} safehouse'u` : 'Safehouse';
  }
  return PLACE_NAMES[key] || key;
}

export function openMissions(cityApi, { focus } = {}) {
  const { body, close } = openSheet({ title: 'Görev panosu', onClose: () => off() });
  const off = onCityData((k) => { if (k === 'missions' || k === 'all' || k === 'members') render(); });
  let showForm = false;

  function render() {
    const now = Date.now();
    const upcoming = city.missions.filter((m) => new Date(m.starts_at).getTime() > now - 3 * 3600e3);
    const addBtn = el('button', { class: 'btn btn-cyan btn-block', type: 'button', text: showForm ? 'Vazgeç' : '+ Yeni görev', onclick: () => { showForm = !showForm; render(); } });
    mount(body,
      addBtn,
      showForm ? form() : null,
      el('div', { class: 'section' },
        el('h3', { class: 'section-title', text: 'Yaklaşan görevler' }),
        upcoming.length ? el('div', { class: 'list' }, upcoming.map(card)) : el('p', { class: 'empty', text: EMPTY_STATES.missions }),
      ),
    );
    if (focus) {
      const n = body.querySelector(`[data-id="${CSS.escape(focus)}"]`);
      n?.scrollIntoView({ block: 'center' });
      n?.classList.add('focus');
      focus = null;
    }
  }

  function card(m) {
    const ids = missionParticipants(m.id);
    const joined = ids.includes(state.user.id);
    const canDelete = m.created_by === state.user.id || isAdmin();
    const started = new Date(m.starts_at).getTime() < Date.now();
    const pos = placePos(m.place_key);
    const joinBtn = el('button', {
      class: `btn btn-sm ${joined ? 'btn-ghost' : 'btn-cyan'}`, type: 'button',
      text: joined ? 'Görevden çekil' : 'Görevi kabul et',
      onclick: () => withBusy(joinBtn, async () => {
        try {
          if (joined) await leaveMission(m.id); else { await joinMission(m.id); vibrate([15, 30, 15]); toast('Görev kabul edildi. Geri dönüş yok.', 'ok'); }
        } catch (e) { toast(errorText(e), 'error'); }
      }),
    });
    return el('div', { class: 'mission-card', dataset: { id: m.id } },
      el('div', { class: 'mission-head' },
        el('div', { class: 'mission-title', text: m.title }),
        el('div', { class: 'mission-when', text: `${shortDate(m.starts_at)} · ${relative(m.starts_at)}` }),
      ),
      m.location || m.place_key ? el('div', { class: 'small muted', text: `📍 ${[m.location, placeLabel(m.place_key)].filter(Boolean).join(' — ')}` }) : null,
      el('div', { class: 'avatars-row' },
        ids.map((id) => avatarEl(memberById(id))),
        el('span', { class: 'small muted', text: `${ids.length} kişi` }),
      ),
      el('div', { class: 'row' },
        started ? el('span', { class: 'badge', text: 'Başladı' }) : joinBtn,
        pos && cityApi ? el('button', {
          class: 'btn btn-sm btn-ghost', type: 'button', text: 'oraya git →',
          onclick: () => { cityApi.navigateTo({ x: pos.x, z: pos.z, label: m.title }); close(); },
        }) : null,
        canDelete ? el('button', {
          class: 'btn btn-sm btn-danger', type: 'button', text: 'Sil',
          onclick: async () => {
            if (!confirmAction('Bu görev silinsin mi?')) return;
            try { await deleteMission(m.id); } catch (e) { toast(errorText(e), 'error'); }
          },
        }) : null,
      ),
    );
  }

  function form() {
    const title = el('input', { class: 'input', type: 'text', maxLength: 80, placeholder: 'Örn: Cuma gecesi Kasetçi Diner baskını', required: true });
    const def = new Date(Date.now() + 24 * 3600e3);
    def.setUTCMinutes(0, 0, 0);
    const when = el('input', { class: 'input', type: 'datetime-local', value: isoToIstanbulLocal(def.toISOString()) });
    const loc = el('input', { class: 'input', type: 'text', maxLength: 80, placeholder: 'Gerçek adres / mekan (isteğe bağlı)' });
    const place = el('select', { class: 'input' }, placeOptions().map(([v, t]) => el('option', { value: v, text: t })));
    const err = el('div', { class: 'form-error' });
    const save = el('button', { class: 'btn btn-block', type: 'submit', text: 'Görevi yayınla' });
    const f = el('form', {
      class: 'card-inset',
      onsubmit: (e) => {
        e.preventDefault();
        err.textContent = '';
        const t = title.value.trim();
        if (!t) { err.textContent = 'Başlık yaz.'; return; }
        const iso = istanbulLocalToIso(when.value);
        if (!iso) { err.textContent = 'Tarih ve saat seç.'; return; }
        withBusy(save, async () => {
          try {
            await createMission({ title: t, starts_at: iso, location: loc.value.trim() || null, place_key: place.value || null });
            showForm = false;
            toast('Görev panoya asıldı', 'ok');
            render();
          } catch (e2) { err.textContent = errorText(e2); }
        });
      },
    },
    field('Görev', title),
    field('Ne zaman? (Türkiye saati)', when),
    field('Nerede?', loc),
    field('Şehirdeki işaret', place, 'Seçersen haritada sarı yıldız çıkar.'),
    err, save);
    return f;
  }

  render();
}
