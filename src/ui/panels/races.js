// Yarışlar paneli: pistler (serbest mod + rekorlar), bahisli yarışlar, haftalık drift tablosu.
import { el, mount, toast, withBusy, field } from '../../lib/dom.js';
import { errorText } from '../../lib/api.js';
import { state } from '../../lib/state.js';
import { openSheet } from '../sheet.js';
import { onCityData } from '../../city/data.js';
import { RACE_UI } from '../../content.js';
import { TRACKS, RACE, trackById, trackLength } from '../../config/race.js';
import { fmtTime } from '../../race/geometry.js';
import { freeBoards, racesOverview, createRace, joinRace, driftBoard } from '../../race/data.js';
import { boardList } from '../race-hud.js';
import { shortDate, relative, istanbulLocalToIso, isoToIstanbulLocal } from '../../lib/time.js';
import { vibrate } from '../../lib/device.js';

const GHOST_KEY = 'ns_ghost_mode';
const ghostMode = () => (['kendi', 'grup', 'yok'].includes(localStorage.getItem(GHOST_KEY)) ? localStorage.getItem(GHOST_KEY) : 'kendi');
const member = (id) => state.members.find((m) => m.id === id);
const nameOf = (id) => member(id)?.display_name || '?';

/** Yarışı başlat (panel kapanınca) */
export async function driveTrack(cityApi, trackId, raceId = null) {
  try {
    await cityApi.race.start(trackId, { raceId, ghostMode: ghostMode() });
  } catch (e) { toast(errorText(e), 'error', 4500); }
}

export function openRaces(cityApi, { tab = 'pistler', track = null } = {}) {
  const { body, close } = openSheet({ title: RACE_UI.title, onClose: () => off() });
  const off = onCityData((k) => { if ((k === 'races' || k === 'race_entries') && tab === 'bahisli') load(); });
  const tabsEl = el('div', { class: 'rc-tabs', attrs: { role: 'tablist' } });
  const content = el('div', { class: 'rc-content' });
  mount(body, tabsEl, content);
  let showNew = false;

  function paintTabs() {
    mount(tabsEl, Object.entries(RACE_UI.tabs).map(([k, label]) => el('button', {
      class: `rc-tab${k === tab ? ' on' : ''}`, type: 'button', text: label, attrs: { role: 'tab', 'aria-selected': String(k === tab) },
      onclick: () => { tab = k; paintTabs(); load(); },
    })));
  }

  const drive = (trackId, raceId = null) => { close(); setTimeout(() => driveTrack(cityApi, trackId, raceId), 200); };

  async function load() {
    mount(content, el('p', { class: 'muted', text: '…' }));
    try {
      if (tab === 'pistler') renderTracks(await freeBoards());
      else if (tab === 'bahisli') renderBets(await racesOverview());
      else renderDrift(await driftBoard());
    } catch (e) { mount(content, el('p', { class: 'empty', text: errorText(e) })); }
  }

  // ---------- Pistler ----------
  function renderTracks(boards) {
    const ghostRow = el('div', { class: 'rc-chips' },
      el('span', { class: 'small muted', text: `${RACE_UI.ghost}:` }),
      Object.entries(RACE_UI.ghostModes).map(([k, label]) => el('button', {
        class: `rc-chip${ghostMode() === k ? ' on' : ''}`, type: 'button', text: label, attrs: { 'aria-pressed': String(ghostMode() === k) },
        onclick: () => { localStorage.setItem(GHOST_KEY, k); renderTracks(boards); },
      })));
    mount(content, ghostRow, TRACKS.map((t) => {
      const rows = boards[t.id] || [];
      const mine = rows.find((r) => r.member_id === state.user.id);
      return el('div', { class: `rc-track${track === t.id ? ' focus' : ''}`, dataset: { id: t.id }, style: { '--tc': t.color } },
        el('div', { class: 'rc-track-head' },
          el('span', { class: 'rc-emoji', text: t.emoji }),
          el('div', { class: 'grow' },
            el('div', { class: 'rc-name', text: t.name }),
            el('div', { class: 'small muted', text: `${RACE_UI.length(trackLength(t))} · ${t.desc}` }),
          ),
          el('button', { class: 'btn btn-cyan rc-drive', type: 'button', text: `${RACE_UI.drive} ▶`, onclick: () => drive(t.id) }),
        ),
        el('div', { class: 'small rc-pb', text: `${RACE_UI.myBest}: ${mine ? fmtTime(mine.total_ms) : '–'}` }),
        boardList(rows),
      );
    }));
    if (track) {
      content.querySelector(`[data-id="${CSS.escape(track)}"]`)?.scrollIntoView({ block: 'center' });
      track = null;
    }
  }

  // ---------- Bahisli ----------
  function renderBets(ov) {
    const addBtn = el('button', { class: 'btn btn-cyan btn-block', type: 'button', text: showNew ? 'Vazgeç' : `+ ${RACE_UI.newRace}`, onclick: () => { showNew = !showNew; renderBets(ov); } });
    mount(content,
      addBtn,
      showNew ? newRaceForm() : null,
      el('h3', { class: 'section-title', text: RACE_UI.openRaces }),
      ov.open.length ? ov.open.map((r) => raceCard(r, ov)) : el('p', { class: 'empty', text: RACE_UI.noOpen }),
      ov.done.length ? el('h3', { class: 'section-title', text: RACE_UI.finished }) : null,
      ov.done.map((r) => {
        const t = trackById(r.track_id);
        return el('div', { class: 'list-item rc-done' },
          el('span', { class: 'rc-emoji', text: t?.emoji || '🏁' }),
          el('div', { class: 'grow' },
            el('div', { class: 'title', text: `${t?.name || r.track_id} · ${r.winner_id ? RACE_UI.winner(nameOf(r.winner_id)) : RACE_UI.noWinner}` }),
            el('div', { class: 'sub', text: r.winner_id ? `“${r.winner_wish || ''}” · ${fmtTime(r.winner_ms)}` : shortDate(r.ends_at) }),
          ),
        );
      }),
    );
  }

  function raceCard(r, ov) {
    const t = trackById(r.track_id);
    const entries = ov.entries.filter((e) => e.race_id === r.id);
    const laps = ov.laps.filter((l) => l.race_id === r.id);
    const mine = entries.find((e) => e.member_id === state.user.id);
    const input = el('input', { type: 'text', maxLength: RACE.wishMax, placeholder: RACE_UI.wishPh, value: mine?.wish || '', attrs: { 'aria-label': RACE_UI.wishLabel } });
    const joinBtn = el('button', {
      class: `btn ${mine ? 'btn-ghost' : 'btn-cyan'}`, type: 'button', text: mine ? RACE_UI.saveWish : RACE_UI.join,
      onclick: () => withBusy(joinBtn, async () => {
        try {
          await joinRace(r.id, input.value);
          vibrate([15, 30, 15]); toast(RACE_UI.joined, 'ok');
          load();
        } catch (e) { toast(errorText(e), 'error'); }
      }),
    });
    const best = (id) => laps.find((l) => l.member_id === id);
    const sorted = [...entries].sort((a, b) => (best(a.member_id)?.total_ms ?? 1e12) - (best(b.member_id)?.total_ms ?? 1e12));
    return el('div', { class: 'rc-race', style: { '--tc': t?.color } },
      el('div', { class: 'rc-track-head' },
        el('span', { class: 'rc-emoji', text: t?.emoji || '🏁' }),
        el('div', { class: 'grow' },
          el('div', { class: 'rc-name', text: t?.name || r.track_id }),
          el('div', { class: 'small muted', text: `${RACE_UI.endsIn(relative(r.ends_at))} · ${shortDate(r.ends_at)} · ${RACE_UI.by(nameOf(r.created_by))}` }),
        ),
        mine ? el('button', { class: 'btn btn-cyan rc-drive', type: 'button', text: `${RACE_UI.driveRace} ▶`, onclick: () => drive(r.track_id, r.id) }) : null,
      ),
      el('div', { class: 'small muted', text: RACE_UI.entrants }),
      entries.length
        ? el('ol', { class: 'rc-entries' }, sorted.map((e, i) => {
          const lap = best(e.member_id);
          return el('li', { class: e.member_id === state.user.id ? 'me' : '' },
            el('span', { class: 'rr-rank', text: lap && i === 0 ? '👑' : String(i + 1) }),
            el('div', { class: 'grow' },
              el('div', { class: 'rr-name', text: nameOf(e.member_id), style: { color: member(e.member_id)?.color } }),
              el('div', { class: 'rc-wish', text: `“${e.wish}”` }),
            ),
            el('b', { text: lap ? fmtTime(lap.total_ms) : '–' }),
          );
        }))
        : el('p', { class: 'empty', text: RACE_UI.noEntrants }),
      field(RACE_UI.wishLabel, input),
      joinBtn,
    );
  }

  function newRaceForm() {
    let pick = TRACKS[0].id;
    let minutes = RACE_UI.presets[0][1];
    const when = el('input', { type: 'datetime-local', value: isoToIstanbulLocal(new Date(Date.now() + 3 * 3600e3).toISOString()) });
    const trackRow = el('div', { class: 'rc-chips' });
    const timeRow = el('div', { class: 'rc-chips' });
    const custom = field(RACE_UI.custom, when);
    custom.hidden = true;
    const paint = () => {
      mount(trackRow, TRACKS.map((t) => el('button', { class: `rc-chip${pick === t.id ? ' on' : ''}`, type: 'button', text: `${t.emoji} ${t.name}`, onclick: () => { pick = t.id; paint(); } })));
      mount(timeRow,
        RACE_UI.presets.map(([label, m]) => el('button', { class: `rc-chip${minutes === m ? ' on' : ''}`, type: 'button', text: label, onclick: () => { minutes = m; paint(); } })),
        el('button', { class: `rc-chip${minutes === null ? ' on' : ''}`, type: 'button', text: RACE_UI.custom, onclick: () => { minutes = null; paint(); } }),
      );
      custom.hidden = minutes !== null;
    };
    paint();
    const btn = el('button', {
      class: 'btn btn-block', type: 'button', text: RACE_UI.create,
      onclick: () => withBusy(btn, async () => {
        const ends = minutes === null ? istanbulLocalToIso(when.value) : new Date(Date.now() + minutes * 60e3).toISOString();
        try {
          await createRace(pick, ends);
          vibrate([20, 40, 20]); toast(RACE_UI.created, 'ok');
          showNew = false; load();
        } catch (e) { toast(errorText(e), 'error'); }
      }),
    });
    return el('div', { class: 'card-inset' },
      el('div', { class: 'field-label', text: RACE_UI.pickTrack }), trackRow,
      el('div', { class: 'field-label', text: RACE_UI.endsAt }), timeRow,
      custom, btn,
    );
  }

  // ---------- Drift ----------
  function renderDrift(rows) {
    const mine = rows.find((r) => r.member_id === state.user.id);
    mount(content,
      el('p', { class: 'small muted', text: RACE_UI.driftHow }),
      el('div', { class: 'small rc-pb', text: `${RACE_UI.driftMine}: ${mine ? `${mine.best.toLocaleString('tr-TR')} aura` : '–'}` }),
      el('h3', { class: 'section-title', text: RACE_UI.driftTitle }),
      rows.length
        ? el('ol', { class: 'rr-top' }, rows.slice(0, 5).map((r, i) => el('li', { class: r.member_id === state.user.id ? 'me' : '' },
          el('span', { class: 'rr-rank', text: ['🥇', '🥈', '🥉', '4', '5'][i] }),
          el('span', { class: 'rr-name', text: nameOf(r.member_id), style: { color: member(r.member_id)?.color } }),
          el('b', { text: `${r.best.toLocaleString('tr-TR')} aura` }),
        )))
        : el('p', { class: 'empty', text: RACE_UI.driftEmpty }),
    );
  }

  paintTabs();
  load();
  return { close };
}
