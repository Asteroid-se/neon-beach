// Yarış göstergesi (süre, kapı, ceza, geri sayım, Bitir) ve drift sayacı.
import { el, mount, toast } from '../lib/dom.js';
import { errorText } from '../lib/api.js';
import { vibrate } from '../lib/device.js';
import { state } from '../lib/state.js';
import { openSheet } from './sheet.js';
import { RACE_UI, DRIFT_UI } from '../content.js';
import { fmtTime } from '../race/geometry.js';
import { freeBoards } from '../race/data.js';

const fmtAura = (n) => Number(n).toLocaleString('tr-TR');
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function createRaceHud(cityApi, { onAgain } = {}) {
  // ---- yarış ----
  const timeEl = el('div', { class: 'rh-time', text: '0.00' });
  const infoEl = el('div', { class: 'rh-info' });
  const warnEl = el('div', { class: 'rh-warn', hidden: true });
  const finishBtn = el('button', { class: 'btn rh-finish', type: 'button', text: RACE_UI.finish, onclick: finish });
  const panel = el('div', { class: 'race-hud', hidden: true }, el('div', { class: 'rh-top' }, timeEl, finishBtn), infoEl, warnEl);
  const countEl = el('div', { class: 'rh-count', hidden: true });
  const flashEl = el('div', { class: 'rh-flash', hidden: true });
  // ---- drift ----
  const driftScore = el('b', { text: '0' });
  const driftMult = el('span', { class: 'dr-mult' });
  const driftEl = el('div', { class: 'drift-hud', hidden: true },
    el('span', { class: 'dr-label', text: DRIFT_UI.label }), driftScore, el('span', { class: 'dr-unit', text: DRIFT_UI.unit }), driftMult);
  const driftFlash = el('div', { class: 'drift-flash', hidden: true });
  const root = el('div', { class: 'race-layer' }, panel, countEl, flashEl, driftEl, driftFlash);

  let flashTimer, dFlashTimer;
  function flash(text, kind = '') {
    flashEl.textContent = text; flashEl.className = `rh-flash ${kind}`; flashEl.hidden = false;
    clearTimeout(flashTimer); flashTimer = setTimeout(() => { flashEl.hidden = true; }, 2200);
  }
  function dflash(text, kind = '') {
    driftFlash.textContent = text; driftFlash.className = `drift-flash ${kind}`; driftFlash.hidden = false;
    clearTimeout(dFlashTimer); dFlashTimer = setTimeout(() => { driftFlash.hidden = true; }, 1600);
  }

  const on = (type, fn) => cityApi.events.addEventListener(type, (e) => fn(e.detail));
  on('race', (e) => {
    if (e.type === 'start') { panel.hidden = false; toast(RACE_UI.teleported); }
    else if (e.type === 'countdown') {
      countEl.hidden = false;
      countEl.textContent = e.n > 0 ? String(e.n) : RACE_UI.countdownGo;
      countEl.classList.remove('pop'); void countEl.offsetWidth; countEl.classList.add('pop');
      vibrate(e.n > 0 ? 25 : [40, 30, 80]);
      if (e.n <= 0) setTimeout(() => { countEl.hidden = true; }, 700);
    } else if (e.type === 'gate') vibrate(12);
    else if (e.type === 'invalid') { vibrate([30, 30, 30]); }
    else if (e.type === 'lap') {
      const l = e.lap;
      flash(l.valid ? `${RACE_UI.lap(l.n)} · ${fmtTime(l.total)}` : RACE_UI.lapInvalid, l.valid ? '' : 'bad');
    } else if (e.type === 'lap-saved') {
      const l = e.lap;
      if (l.status === 'hata') toast(`${RACE_UI.lapError}: ${errorText(l.error)}`, 'error', 4500);
      else if (l.rekor) { flash(`${RACE_UI.lapRecord} ${fmtTime(l.total)}`, 'gold'); vibrate([50, 40, 120]); }
      else if (l.pb) flash(`${RACE_UI.lapPb} ${fmtTime(l.total)}`, 'gold');
    } else if (e.type === 'stop') {
      panel.hidden = true; countEl.hidden = true;
      showResults(e.summary);
    }
  });
  on('drift', (e) => {
    if (e.type === 'bank') dflash(DRIFT_UI.bank(fmtAura(e.score)), 'ok');
    else if (e.type === 'saved' && e.record) { dflash(DRIFT_UI.record, 'gold'); vibrate([40, 30, 90]); }
    else if (e.type === 'break') { dflash(pick(DRIFT_UI.broke), 'bad'); }
  });

  // Sadece değişince yaz: her karede DOM'a dokunmak yerleşimi (layout) tetikler
  const setText = (node, v) => { if (node.textContent !== v) node.textContent = v; };
  const setHidden = (node, v) => { if (node.hidden !== v) node.hidden = v; };
  const lapEl = el('span'), gateEl = el('span'), bestEl = el('span'), ghostEl = el('span', { class: 'rh-ghost' });
  const trackEl = el('span');
  mount(infoEl, trackEl, lapEl, gateEl, bestEl, ghostEl);

  let tick = 0;
  let lastScore = -1, lastMult = -1, lastLive = null;
  on('frame', ({ drift, race }) => {
    // drift sayacı: değer değiştikçe
    if (drift && drift.score > 0) {
      setHidden(driftEl, false);
      if (drift.score !== lastScore) { lastScore = drift.score; driftScore.textContent = fmtAura(drift.score); }
      if (drift.mult !== lastMult) { lastMult = drift.mult; driftMult.textContent = drift.mult > 1 ? `×${drift.mult}` : ''; }
      if (drift.drifting !== lastLive) { lastLive = drift.drifting; driftEl.classList.toggle('live', drift.drifting); }
    } else if (!driftEl.hidden) { driftEl.hidden = true; lastScore = -1; }
    if (!race || (tick++ % 3)) return;
    const counting = race.phase === 'countdown';
    setHidden(trackEl, !counting);
    setHidden(lapEl, counting); setHidden(gateEl, counting);
    if (counting) {
      setText(timeEl, '0.00');
      setText(trackEl, `${race.track.emoji} ${race.track.name}`);
      setHidden(bestEl, true); setHidden(ghostEl, true);
      return;
    }
    setText(timeEl, fmtTime(race.time));
    timeEl.classList.toggle('pen', race.penalty > 0);
    setText(lapEl, RACE_UI.lap(race.lapNo));
    setText(gateEl, RACE_UI.gate(Math.max(0, race.gate), race.gates));
    const hasBest = race.best !== null;
    setHidden(bestEl, !hasBest);
    if (hasBest) setText(bestEl, `${RACE_UI.best} ${fmtTime(race.best)}`);
    const hasGhost = race.ghostMs !== null && race.ghostMs !== undefined;
    setHidden(ghostEl, !hasGhost);
    if (hasGhost) setText(ghostEl, `hayalet ${fmtTime(race.ghostMs)}`);
    setHidden(warnEl, !(race.off || race.invalid));
    setText(warnEl, race.invalid ? RACE_UI.invalid : RACE_UI.offTrack);
    warnEl.classList.toggle('bad', !!race.invalid);
  });

  function finish() { cityApi.race.stop(); }

  async function showResults(sum) {
    if (!sum) return;
    const { body, close } = openSheet({ title: RACE_UI.resultsTitle(sum.track.name) });
    const valid = sum.laps.filter((l) => l.valid && l.status !== 'hata');
    const best = valid.reduce((m, l) => Math.min(m, l.total), Infinity);
    const lapRows = sum.laps.length
      ? el('ol', { class: 'rr-laps' }, sum.laps.map((l) => el('li', { class: `rr-lap${l.total === best && l.valid ? ' best' : ''}${l.valid ? '' : ' bad'}` },
        el('span', { class: 'rr-n', text: RACE_UI.lap(l.n) }),
        el('b', { text: l.valid ? fmtTime(l.total) : RACE_UI.lapInvalid }),
        l.valid && l.penalty ? el('span', { class: 'rr-pen', text: RACE_UI.penalty((l.penalty / 1000).toFixed(1)) }) : null,
        l.rekor ? el('span', { class: 'rr-tag', text: '👑' }) : l.pb ? el('span', { class: 'rr-tag', text: '🔥' }) : null,
        l.status === 'hata' ? el('span', { class: 'rr-pen', text: errorText(l.error) }) : null,
      )))
      : el('p', { class: 'muted', text: RACE_UI.resultsEmpty });
    const boardBox = el('div', { class: 'rr-board' });
    mount(body,
      lapRows,
      el('h3', { class: 'rr-h', text: RACE_UI.groupTop }),
      boardBox,
      el('div', { class: 'row rr-actions' },
        el('button', { class: 'btn', type: 'button', text: RACE_UI.again, onclick: () => { close(); onAgain?.(sum); } }),
        el('button', { class: 'btn btn-ghost', type: 'button', text: RACE_UI.close, onclick: close }),
      ),
    );
    try {
      const boards = await freeBoards();
      mount(boardBox, boardList(boards[sum.track.id] || []));
    } catch { mount(boardBox, el('p', { class: 'muted', text: RACE_UI.noLaps })); }
  }

  return { root, destroy() { root.remove(); } };
}

/** Grubun en iyi 5 turu */
export function boardList(rows) {
  if (!rows.length) return el('p', { class: 'muted', text: RACE_UI.noLaps });
  return el('ol', { class: 'rr-top' }, rows.slice(0, 5).map((r, i) => {
    const m = state.members.find((x) => x.id === r.member_id);
    return el('li', { class: r.member_id === state.user.id ? 'me' : '' },
      el('span', { class: 'rr-rank', text: ['🥇', '🥈', '🥉', '4', '5'][i] }),
      el('span', { class: 'rr-name', text: m?.display_name || '?', style: { color: m?.color } }),
      el('b', { text: fmtTime(r.total_ms) }),
    );
  }));
}
