// Safehouse tasarımcısı: Stil · Yapı · Renk & Neon. Şehir durur, kamera evin etrafında döner,
// her seçim evde anında görünür (ikinci 3D pencere yok). Geri al / ileri al, hazır paletler, rastgele, kaydet.
import { el, mount, toast, withBusy } from '../../lib/dom.js';
import { errorText } from '../../lib/api.js';
import { state } from '../../lib/state.js';
import { vibrate } from '../../lib/device.js';
import { HOUSE, HOUSE_STYLES, HOUSE_ROOFS, HOUSE_WINDOWS, HOUSE_EXTRAS, NEON_PLACES, NEON_EFFECTS, HOUSE_PALETTES, HOUSE_COLORS } from '../../config/safehouse.js';
import { houseOf, applyStyle, applyPalette, randomHouse, cloneHouse } from '../../safehouse/design.js';
import { saveHouse } from '../../safehouse/data.js';
import { safehouseOf } from '../../city/data.js';
import { SAFEHOUSE_UI as T } from '../../content.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const SPIN = 0.18; // rad/sn: dokunulmazken ev yavaşça döner

let open = false;
export const isHouseEditorOpen = () => open;

export function openHouseEditor(cityApi, { onClose } = {}) {
  if (open) return;
  if (cityApi.race.active) { toast(T.raceBusy); return; }
  const me = state.user.id;
  const row = safehouseOf(me);
  const where = row && cityApi.houses.info(me);
  if (!row || !where) { toast(errorText(new Error('safehouse_yok')), 'error'); return; }
  open = true;

  const { engine, rig } = cityApi;
  const snapshot = (x) => JSON.stringify(x);
  let saved = { design: houseOf(row), signText: row.sign_text || '', signColor: row.sign_color };
  let draft = { design: cloneHouse(saved.design), signText: saved.signText, signColor: saved.signColor };
  const past = [];
  const future = [];
  let tab = 'stil';
  let target = 'ana';
  let lastTouch = 0;

  // ---- şehir: dur, kamera eve ----
  cityApi.setFrozen(true);
  cityApi.controls.setEnabled(false);
  rig.houseView(where);
  cityApi.houses.setShowroom(me);
  engine.limitFps('ev', HOUSE.editorFps);
  document.body.classList.add('garage-on');

  const landscape = matchMedia('(orientation: landscape)');
  function frame() {
    const cv = engine.renderer.domElement;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    if (landscape.matches) engine.camera.setViewOffset(w, h, w * 0.2, 0, w, h);
    else engine.camera.setViewOffset(w, h, 0, h * 0.22, w, h);
  }
  frame();
  const ro = new ResizeObserver(() => requestAnimationFrame(frame));
  ro.observe(engine.renderer.domElement);
  const markTouch = () => { lastTouch = performance.now(); };
  engine.renderer.domElement.addEventListener('pointerdown', markTouch);
  const offSpin = engine.onUpdate((dt) => {
    if (performance.now() - lastTouch > 3000) rig.orbitBy(dt * SPIN, 0);
  });

  // ---- önizleme (karede en fazla bir kez) ----
  let pending = false;
  let fitHeight = where.height;
  function preview() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      if (!open) return;
      cityApi.houses.preview(me, { design: draft.design, signText: draft.signText, signColor: draft.signColor });
      const now = cityApi.houses.info(me);
      if (now && Math.abs(now.height - fitHeight) > 0.5) { fitHeight = now.height; rig.houseView({ ...now, keepAngle: true }); }
    });
  }
  const dirty = () => snapshot(draft) !== snapshot(saved);

  /** Bir değişiklik: önce geçmişe yaz, sonra uygula */
  function change(fn, { history = true } = {}) {
    if (history) {
      past.push(snapshot(draft));
      if (past.length > HOUSE.historyMax) past.shift();
      future.length = 0;
    }
    fn(draft);
    preview();
    render();
  }
  function undo() {
    if (!past.length) return;
    future.push(snapshot(draft));
    draft = JSON.parse(past.pop());
    vibrate(6); preview(); render();
  }
  function redo() {
    if (!future.length) return;
    past.push(snapshot(draft));
    draft = JSON.parse(future.pop());
    vibrate(6); preview(); render();
  }

  // ---- iskelet ----
  const tabKeys = Object.keys(T.tabs);
  const tabs = tabKeys.map((key) => el('button', {
    class: 'gr-tab', type: 'button', text: T.tabs[key], attrs: { role: 'tab', 'aria-selected': String(key === tab) },
    onclick: () => { tab = key; paintTabs(); render(); },
  }));
  function paintTabs() { tabs.forEach((t, i) => t.setAttribute('aria-selected', String(tabKeys[i] === tab))); }
  const undoBtn = el('button', { class: 'icon-btn', type: 'button', text: '↶', attrs: { 'aria-label': T.undo }, onclick: undo });
  const redoBtn = el('button', { class: 'icon-btn', type: 'button', text: '↷', attrs: { 'aria-label': T.redo }, onclick: redo });
  const body = el('div', { class: 'gr-body', attrs: { role: 'tabpanel' } });
  const saveBtn = el('button', { class: 'btn', type: 'button', text: T.save });
  const randomBtn = el('button', {
    class: 'btn btn-cyan', type: 'button', text: T.random,
    onclick: () => { change((d) => { d.design = randomHouse(d.design); }); toast(pick(T.randomLines)); vibrate(10); },
  });
  const root = el('section', { class: 'garage house-ed', attrs: { role: 'dialog', 'aria-label': T.title } },
    el('header', { class: 'gr-head' },
      el('h2', { text: T.title }),
      undoBtn, redoBtn,
      el('button', { class: 'icon-btn', type: 'button', text: '✕', attrs: { 'aria-label': T.cancel }, onclick: () => close() }),
    ),
    el('div', { class: 'gr-tabs', attrs: { role: 'tablist' } }, tabs),
    body,
    el('footer', { class: 'gr-foot' },
      el('button', { class: 'btn btn-ghost', type: 'button', text: T.cancel, onclick: () => close() }),
      randomBtn,
      saveBtn,
    ),
  );
  document.body.appendChild(root);
  requestAnimationFrame(() => root.classList.add('open'));

  saveBtn.addEventListener('click', () => withBusy(saveBtn, async () => {
    try {
      const res = await saveHouse(draft.design, draft.signText.trim(), draft.signColor);
      saved = { design: houseOf({ design: res.design }), signText: res.sign_text, signColor: res.sign_color };
      draft = JSON.parse(snapshot(saved));
      toast(pick(T.saved), 'ok');
      vibrate([15, 30, 15]);
      close();
    } catch (e) {
      toast(errorText(e), 'error');
    }
  }));

  function onKey(e) {
    if (e.key === 'Escape') close();
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
  }
  window.addEventListener('keydown', onKey);

  // ---- parçalar ----
  const option = (label, selected, unlock, onPick, sub) => el('button', {
    class: 'menu-item gr-opt', type: 'button', disabled: !!unlock, attrs: { 'aria-pressed': String(selected) },
    onclick: () => { if (!selected) { vibrate(6); onPick(); } },
  }, el('span', { class: 'ico', text: selected ? '◉' : '○' }),
  el('span', { class: 'grow' }, el('span', { text: label }), sub ? el('span', { class: 'small muted hs-sub', text: sub }) : null),
  unlock ? el('span', { class: 'small muted', text: T.locked }) : null);

  const toggle = (label, on, unlock, onFlip) => el('button', {
    class: 'menu-item gr-opt', type: 'button', disabled: !!unlock, attrs: { 'aria-pressed': String(on) },
    onclick: () => { vibrate(6); onFlip(); },
  }, el('span', { class: 'ico', text: on ? '■' : '□' }), el('span', { class: 'grow', text: label }),
  unlock ? el('span', { class: 'small muted', text: T.locked }) : null);

  const seg = (labels, value, onPick, aria) => el('div', { class: 'hs-seg', attrs: { role: 'radiogroup', 'aria-label': aria } },
    labels.map(([v, label]) => el('button', {
      type: 'button', text: label, attrs: { role: 'radio', 'aria-checked': String(v === value) },
      onclick: () => { if (v !== value) { vibrate(6); onPick(v); } },
    })));

  const sub = (text) => el('h3', { class: 'gr-sub', text });

  function renderStyle() {
    return el('div', { class: 'menu-list' }, HOUSE_STYLES.map((s) => option(T.styles[s.id].name, draft.design.stil === s.id, s.unlock,
      () => change((d) => { d.design = applyStyle(d.design, s.id); }), T.styles[s.id].sub)));
  }

  function renderBuild() {
    const d = draft.design;
    const flip = (id) => change((x) => {
      const e = x.design.ekler;
      x.design.ekler = e.includes(id) ? e.filter((y) => y !== id) : [...e, id];
    });
    return [
      sub(T.floors),
      seg([1, 2, 3, 4].map((n) => [n, String(n)]), d.kat, (v) => change((x) => { x.design.kat = v; }), T.floors),
      sub(T.shift),
      seg(T.shifts.map((l, i) => [i, l]), d.kaydir, (v) => change((x) => { x.design.kaydir = v; }), T.shift),
      sub(T.roof),
      el('div', { class: 'menu-list' }, HOUSE_ROOFS.map((r) => option(T.roofs[r.id], d.cati === r.id, r.unlock, () => change((x) => { x.design.cati = r.id; })))),
      sub(T.window),
      el('div', { class: 'menu-list' }, HOUSE_WINDOWS.map((w) => option(T.windows[w.id], d.pencere === w.id, w.unlock, () => change((x) => { x.design.pencere = w.id; })))),
      sub(T.extras),
      el('div', { class: 'menu-list' }, HOUSE_EXTRAS.map((e) => toggle(T.extrasList[e.id], d.ekler.includes(e.id), e.unlock, () => flip(e.id)))),
    ];
  }

  function colorOf(t) {
    const d = draft.design;
    if (t === 'neon') return d.neon.renk;
    if (t === 'tabela') return draft.signColor;
    return d.renk[t];
  }
  function setColor(x, t, c) {
    if (t === 'neon') x.design.neon.renk = c;
    else if (t === 'tabela') x.signColor = c;
    else x.design.renk[t] = c;
  }

  function renderColor() {
    const d = draft.design;
    const palettes = el('div', { class: 'hs-pals' }, HOUSE_PALETTES.map((p) => {
      const on = d.renk.ana === p.ana && d.renk.ikinci === p.ikinci && d.renk.vurgu === p.vurgu && d.neon.renk === p.neon;
      return el('button', {
        class: 'hs-pal', type: 'button', attrs: { 'aria-pressed': String(on), 'aria-label': T.paletteNames[p.id] },
        onclick: () => { vibrate(6); change((x) => { x.design = applyPalette(x.design, p); }); },
      }, el('span', { class: 'hs-chips' }, [p.ana, p.ikinci, p.vurgu, p.neon].map((c) => el('i', { style: { background: c } }))),
      el('span', { class: 'hs-pal-name', text: T.paletteNames[p.id] }));
    }));

    const targets = el('div', { class: 'rc-chips' }, Object.entries(T.targets).map(([k, label]) => el('button', {
      class: `rc-chip${k === target ? ' on' : ''}`, type: 'button',
      attrs: { 'aria-pressed': String(k === target) },
      onclick: () => { target = k; render(); },
    }, el('i', { class: 'hs-dot', style: { background: colorOf(k) } }), label)));

    const cur = colorOf(target);
    const swatches = el('div', { class: 'gr-swatches' }, HOUSE_COLORS.map((c) => el('button', {
      class: 'gr-swatch', type: 'button', attrs: { 'aria-pressed': String(cur === c), 'aria-label': c }, style: { background: c },
      onclick: () => { if (cur !== c) { vibrate(6); change((x) => setColor(x, target, c)); } },
    })));
    const custom = el('input', { type: 'color', class: 'gr-color', value: cur, attrs: { 'aria-label': T.customColor } });
    let dragging = false;
    custom.addEventListener('input', () => {
      if (!dragging) { dragging = true; past.push(snapshot(draft)); future.length = 0; }
      setColor(draft, target, custom.value.toLowerCase());
      preview();
    });
    custom.addEventListener('change', () => { dragging = false; render(); });

    const signInput = el('input', {
      class: 'input gr-plate', type: 'text', value: draft.signText, maxLength: HOUSE.signMax, placeholder: T.signPh,
      attrs: { autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' },
    });
    let typing = false;
    signInput.addEventListener('input', () => {
      if (!typing) { typing = true; past.push(snapshot(draft)); future.length = 0; }
      draft.signText = signInput.value.slice(0, HOUSE.signMax);
      preview(); paintFoot();
    });
    signInput.addEventListener('change', () => { typing = false; });

    const low = document.documentElement.dataset.gfx === 'low';
    return [
      sub(T.palettes), palettes,
      targets, swatches,
      el('label', { class: 'gr-custom' }, custom, el('span', { text: T.customColor })),
      sub(T.neonPlaces),
      el('div', { class: 'menu-list' }, NEON_PLACES.map((p) => toggle(T.neonPlaceNames[p], d.neon.yer.includes(p), null, () => change((x) => {
        const y = x.design.neon.yer;
        x.design.neon.yer = y.includes(p) ? y.filter((z) => z !== p) : [...y, p];
      })))),
      sub(T.neonEffect),
      seg(NEON_EFFECTS.map((e) => [e, T.neonEffects[e]]), d.neon.efekt, (v) => change((x) => { x.design.neon.efekt = v; }), T.neonEffect),
      low ? el('p', { class: 'small muted', text: T.lowGfxNote }) : null,
      sub(T.sign), signInput,
    ];
  }

  function paintFoot() {
    saveBtn.disabled = !dirty();
    undoBtn.disabled = !past.length;
    redoBtn.disabled = !future.length;
  }

  function render() {
    const scroll = body.scrollTop;
    const views = { stil: renderStyle, yapi: renderBuild, renk: renderColor };
    mount(body, views[tab]());
    body.scrollTop = scroll;
    paintFoot();
  }
  render();
  preview();

  function close() {
    if (!open) return;
    open = false;
    window.removeEventListener('keydown', onKey);
    offSpin();
    ro.disconnect();
    engine.renderer.domElement.removeEventListener('pointerdown', markTouch);
    engine.camera.clearViewOffset();
    engine.limitFps('ev', null);
    cityApi.houses.preview(me, null); // kaydedilmediyse eski hâline döner
    cityApi.houses.setShowroom(null);
    rig.exitPhoto();
    cityApi.setFrozen(false);
    cityApi.controls.setEnabled(true);
    document.body.classList.remove('garage-on');
    root.classList.remove('open');
    setTimeout(() => root.remove(), 280);
    onClose?.();
  }
}
