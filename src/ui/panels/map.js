// Tam harita + hedef listesi ("Oraya git").
import { el, mount } from '../../lib/dom.js';
import { state } from '../../lib/state.js';
import { openSheet } from '../sheet.js';
import { renderFullMap } from '../minimap.js';
import { city, memberById } from '../../city/data.js';
import { PLACES, PLOTS, placePos } from '../../city/map.js';
import { PLACE_NAMES } from '../../content.js';
import { PLACE_ACTIONS } from '../../city/index.js';
import { shortDate } from '../../lib/time.js';

function destinations() {
  const out = [];
  for (const sh of city.safehouses) {
    if (sh.plot_index === null) continue;
    const m = memberById(sh.member_id);
    const p = PLOTS[sh.plot_index].front;
    out.push({ x: p.x, z: p.z, emoji: sh.member_id === state.user.id ? '🏠' : '🏡', label: sh.member_id === state.user.id ? "Safehouse'un" : `${m?.display_name ?? '?'} safehouse'u`, group: 'Safehouse' });
  }
  for (const m of city.missions) {
    const p = placePos(m.place_key);
    if (!p || new Date(m.starts_at).getTime() < Date.now() - 3 * 3600e3) continue;
    out.push({ x: p.x + 6, z: p.z - 6, emoji: '⭐', label: m.title, sub: shortDate(m.starts_at), group: 'Görev' });
  }
  for (const [key, p] of Object.entries(PLACES)) {
    out.push({ x: p.x, z: p.z, emoji: PLACE_ACTIONS[key]?.emoji || '📍', label: PLACE_NAMES[key] || key, sub: PLACE_ACTIONS[key]?.action ? PLACE_ACTIONS[key].label : '', group: 'Yer' });
  }
  return out;
}

export function openMap(cityApi) {
  const { body, close } = openSheet({ title: '🗺️ Harita', full: true, onClose: () => fm?.destroy() });
  const mapBox = el('div', { class: 'fullmap' });
  const list = el('div', { class: 'list' });
  const go = (d) => { cityApi.navigateTo({ x: d.x, z: d.z, label: d.label }); close(); };
  const dests = destinations();
  mount(body,
    mapBox,
    el('p', { class: 'small muted', text: 'Haritada bir yere dokun ya da listeden seç. Sarı ok seni oraya götürür.' }),
    list,
  );
  mount(list, dests.map((d) => el('div', { class: 'list-item' },
    el('span', { class: 'dest-ico', text: d.emoji }),
    el('div', { class: 'grow' }, el('div', { class: 'title', text: d.label }), d.sub ? el('div', { class: 'sub', text: d.sub }) : el('div', { class: 'sub', text: d.group })),
    el('button', { class: 'btn btn-sm btn-cyan', type: 'button', text: 'Oraya git', onclick: () => go(d) }),
  )));
  let fm = null;
  requestAnimationFrame(() => {
    fm = renderFullMap(mapBox, cityApi, {
      onPick: (x, z) => {
        let best = null, bd = 40;
        for (const d of dests) { const dd = Math.hypot(d.x - x, d.z - z); if (dd < bd) { bd = dd; best = d; } }
        if (best) go(best);
      },
    });
  });
}
