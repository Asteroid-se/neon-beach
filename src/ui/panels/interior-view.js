// Safehouse içi (ziyaret): şehir durur, motor odayı çizer. Altta (yatayda sağda) ince panel:
// beğen / geri al, bu haftaki beğeni sayısı, kupa rafı, Haftanın Evi etiketi.
import { el, mount, toast, withBusy } from '../../lib/dom.js';
import { errorText } from '../../lib/api.js';
import { state } from '../../lib/state.js';
import { vibrate } from '../../lib/device.js';
import { safehouseOf, memberById, crownedMember, city } from '../../city/data.js';
import { houseOf, cleanRoom } from '../../safehouse/design.js';
import { likeStatus, setLike, trophiesOf } from '../../safehouse/data.js';
import { INTERIOR_UI as T, SAFEHOUSE_UI } from '../../content.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];
let open = false;
export const isInteriorOpen = () => open;

export function openInterior(cityApi, memberId, { onDesign } = {}) {
  if (open) return;
  if (cityApi.race.active) { toast(SAFEHOUSE_UI.raceBusy); return; }
  const row = safehouseOf(memberId);
  if (!row) { toast(errorText(new Error('safehouse_yok')), 'error'); return; }
  open = true;
  const mine = memberId === state.user.id;
  const member = memberById(memberId);
  const { engine, interior } = cityApi;
  const photos = row.photo_paths || [];
  const design = houseOf(row);
  design.ic = cleanRoom(design, photos);
  const sign = row.sign_text || member?.display_name || '';
  let trophies = null;
  let status = null;

  cityApi.setFrozen(true);
  cityApi.controls.setEnabled(false);
  document.body.classList.add('interior-on');
  interior.show(design, { sign });
  interior.enter();

  const landscape = matchMedia('(orientation: landscape)');
  function frame() {
    const cv = engine.renderer.domElement;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    if (landscape.matches) interior.camera.setViewOffset(w, h, w * 0.18, 0, w, h);
    else interior.camera.setViewOffset(w, h, 0, h * 0.18, w, h);
  }
  frame();
  const ro = new ResizeObserver(() => requestAnimationFrame(frame));
  ro.observe(engine.renderer.domElement);

  // ---- panel ----
  const likeBox = el('div', { class: 'iu-like' });
  const trophyBox = el('div');
  const crown = crownedMember() === memberId && city.houseOfWeek
    ? el('div', { class: 'iu-crown' }, el('b', { text: T.crown }), el('span', { text: T.crownSub(city.houseOfWeek.likes) }))
    : null;
  const root = el('section', { class: 'garage interior-ui', attrs: { role: 'dialog', 'aria-label': T.title(member?.display_name ?? '') } },
    el('header', { class: 'gr-head' },
      el('h2', { text: mine ? T.mine : T.title(member?.display_name ?? '') }),
      el('button', { class: 'icon-btn', type: 'button', text: '✕', attrs: { 'aria-label': T.leave }, onclick: () => close() }),
    ),
    el('div', { class: 'gr-body' },
      crown,
      design.ic.length ? null : el('p', { class: 'small muted', text: pick(T.emptyRoom) }),
      likeBox,
      el('p', { class: 'small muted', text: T.weekRule }),
      el('h3', { class: 'gr-sub', text: T.trophies }),
      trophyBox,
      el('p', { class: 'small muted', text: T.drag }),
    ),
    el('footer', { class: 'gr-foot' },
      el('button', { class: 'btn btn-ghost', type: 'button', text: T.leave, onclick: () => close() }),
      mine && onDesign ? el('button', { class: 'btn btn-cyan', type: 'button', text: SAFEHOUSE_UI.open, onclick: () => { close(); onDesign(); } }) : null,
    ),
  );
  document.body.appendChild(root);
  requestAnimationFrame(() => root.classList.add('open'));

  function paintLike() {
    const count = el('span', { class: 'iu-count', text: status ? T.likes(status.sayi) : '…' });
    if (mine) { mount(likeBox, count, el('span', { class: 'small muted', text: T.ownNote })); return; }
    const on = !!status?.begendim;
    const btn = el('button', { class: on ? 'btn btn-ghost' : 'btn', type: 'button', text: on ? T.unlike : T.like, disabled: !status });
    btn.addEventListener('click', () => withBusy(btn, async () => {
      try {
        status = await setLike(memberId, !on);
        if (status.begendim) { toast(pick(T.liked), 'ok'); vibrate([12, 30, 12]); } else vibrate(8);
      } catch (e) { toast(errorText(e), 'error'); }
      paintLike();
    }));
    mount(likeBox, btn, count);
  }

  function paintTrophies() {
    if (!trophies) { mount(trophyBox, el('p', { class: 'small muted', text: '…' })); return; }
    const total = trophies.yaris + trophies.drift + trophies.ev;
    mount(trophyBox,
      el('div', { class: 'iu-trophies' }, ['yaris', 'drift', 'ev'].map((k) => el('div', { class: 'iu-trophy', dataset: { k } },
        el('b', { text: String(trophies[k]) }), el('span', { text: T.trophyNames[k] })))),
      total ? null : el('p', { class: 'small muted', text: pick(T.noTrophies) }),
    );
  }
  paintLike();
  paintTrophies();

  likeStatus(memberId).then((s) => { status = s; if (open) paintLike(); }).catch(() => {});
  trophiesOf(memberId).then((t) => {
    trophies = t;
    if (!open) return;
    paintTrophies();
    interior.show(design, { sign, trophies }); // kupalar rafa
  }).catch(() => { trophies = { yaris: 0, drift: 0, ev: 0 }; if (open) paintTrophies(); });

  function onKey(e) { if (e.key === 'Escape') close(); }
  window.addEventListener('keydown', onKey);

  function close() {
    if (!open) return;
    open = false;
    window.removeEventListener('keydown', onKey);
    ro.disconnect();
    interior.exit();
    cityApi.setFrozen(false);
    cityApi.controls.setEnabled(true);
    document.body.classList.remove('interior-on');
    root.classList.remove('open');
    setTimeout(() => root.remove(), 280);
  }
}
