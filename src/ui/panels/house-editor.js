// Safehouse tasarımcısı: Stil · Yapı · Renk & Neon · Bahçe. Şehir durur, kamera evin etrafında döner,
// her seçim evde anında görünür (ikinci 3D pencere yok). Geri al / ileri al, hazır paletler, rastgele, kaydet.
import { el, mount, toast, withBusy } from '../../lib/dom.js';
import { errorText } from '../../lib/api.js';
import { state } from '../../lib/state.js';
import { vibrate } from '../../lib/device.js';
import { HOUSE, HOUSE_STYLES, HOUSE_ROOFS, HOUSE_WINDOWS, HOUSE_EXTRAS, NEON_PLACES, NEON_EFFECTS, HOUSE_PALETTES, HOUSE_COLORS, GARDEN, GARDEN_ITEMS } from '../../config/safehouse.js';
import { houseOf, applyStyle, applyPalette, randomHouse, cloneHouse, cleanGarden, fits, findSpot, footprint, houseBlock } from '../../safehouse/design.js';
import { signedUrls } from '../../lib/storage.js';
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
  const photos = row.photo_paths || [];
  const savedDesign = houseOf(row);
  savedDesign.bahce = cleanGarden(savedDesign, photos); // silinmiş fotoğraflı poster vb. kaydı bozmasın
  let saved = { design: savedDesign, signText: row.sign_text || '', signColor: row.sign_color };
  let draft = { design: cloneHouse(saved.design), signText: saved.signText, signColor: saved.signColor };
  const past = [];
  const future = [];
  let tab = 'stil';
  let target = 'ana';
  let lastTouch = 0;
  let sel = -1;            // bahçede seçili obje
  let posterPick = false;  // poster eklerken fotoğraf seçiliyor
  const emptyLine = pick(T.garden.emptyLines);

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
    if (tab !== 'bahce' && performance.now() - lastTouch > 3000) rig.orbitBy(dt * SPIN, 0);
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
      if (now && tab !== 'bahce' && Math.abs(now.height - fitHeight) > 0.5) { fitHeight = now.height; rig.houseView({ ...now, keepAngle: true }); }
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
    onclick: () => {
      if (tab === key) return;
      const wasGarden = tab === 'bahce';
      tab = key; paintTabs(); render();
      const now = cityApi.houses.info(me);
      if (now && (key === 'bahce' || wasGarden)) { fitHeight = now.height; rig.houseView({ ...now, garden: key === 'bahce' }); }
    },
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

  // ---------- Bahçe ----------
  const G = T.garden;
  let lastWarn = { text: '', at: 0 };
  const warn = (text) => { // aynı uyarı art arda yığılmasın
    const now = performance.now();
    if (text === lastWarn.text && now - lastWarn.at < 2500) return;
    lastWarn = { text, at: now };
    toast(text);
  };
  function addItem(t, foto) {
    const d = draft.design;
    for (const r of [0, 1]) {
      const spot = findSpot(d, t, r);
      if (!spot) continue;
      const o = t === 'poster' ? { t, x: spot.x, z: spot.z, r, foto } : { t, x: spot.x, z: spot.z, r };
      posterPick = false;
      change((x) => { x.design.bahce.push(o); });
      sel = draft.design.bahce.length - 1;
      vibrate(10);
      render();
      return;
    }
    warn(G.noSpot);
  }
  function tryAdd(it) {
    const list = draft.design.bahce;
    if (list.length >= GARDEN.max) { warn(G.full); return; }
    if (it.max && list.filter((o) => o.t === it.id).length >= it.max) { warn(G.posterOne); return; }
    if (it.id === 'poster') {
      if (!photos.length) { warn(G.posterNeedsPhoto); return; }
      if (photos.length === 1) { addItem('poster', photos[0]); return; }
      posterPick = true; sel = -1; render();
      return;
    }
    addItem(it.id);
  }
  function tryMove(patch) {
    const o = draft.design.bahce[sel];
    if (!o) return;
    const n = { ...o, ...patch };
    if (!fits(draft.design, n, sel)) { warn(G.blocked); return; }
    vibrate(6);
    change((x) => { Object.assign(x.design.bahce[sel], patch); });
  }

  function photoPicker(onPick, current) {
    const wrap = el('div', { class: 'hs-photos', attrs: { role: 'listbox', 'aria-label': G.pickPhoto } });
    const btns = photos.map((p) => el('button', {
      class: 'hs-photo', type: 'button', attrs: { 'aria-pressed': String(p === current), 'aria-label': G.pickPhoto },
      onclick: () => onPick(p),
    }));
    mount(wrap, btns);
    signedUrls('safehouse', photos).then((urls) => {
      photos.forEach((p, i) => { if (urls[p]) btns[i].appendChild(el('img', { src: urls[p], alt: '', loading: 'lazy' })); });
    }).catch(() => {});
    return wrap;
  }

  function renderGarden() {
    const d = draft.design;
    if (sel >= d.bahce.length) sel = -1;
    const cols = GARDEN.x2 - GARDEN.x1, rows = GARDEN.z2 - GARDEN.z1;
    // hem genişliğe hem panelin görünür yüksekliğine sığsın (yatay ekranda panel alçak)
    const fitW = Math.floor((body.clientWidth - 4) / cols), fitH = Math.floor((body.clientHeight - 30) / rows);
    const cell = Math.max(10, Math.min(GARDEN.cell, fitW, fitH));
    const px = (v) => `${v * cell}px`;
    const map = el('div', { class: 'hs-map', style: { width: px(cols), height: px(rows), backgroundSize: `${cell}px ${cell}px` }, attrs: { role: 'application', 'aria-label': G.mapHint } });
    const hb = houseBlock(d.stil);
    const hx1 = Math.max(hb.x1, GARDEN.x1), hx2 = Math.min(hb.x2, GARDEN.x2);
    map.appendChild(el('div', { class: 'hs-house', text: G.house,
      style: { left: px(hx1 - GARDEN.x1), top: px(hb.z1 - GARDEN.z1), width: px(hx2 - hx1), height: px(hb.z2 - hb.z1) } }));
    const items = d.bahce.map((o, i) => {
      const f = footprint(o);
      const name = G.names[o.t];
      const n = el('div', { class: `hs-item${i === sel ? ' on' : ''}`, dataset: { t: o.t },
        text: f.w >= 2 || f.d >= 2 ? name.slice(0, f.w >= 3 ? 8 : 2) : '',
        style: { left: px(o.x - GARDEN.x1), top: px(o.z - GARDEN.z1), width: px(f.w), height: px(f.d) } });
      map.appendChild(n);
      return n;
    });

    // dokun → seç, sürükle → taşı (hücreye oturur, sığmayan yere gitmez)
    let drag = null;
    const cellAt = (e) => {
      const r = map.getBoundingClientRect();
      return { x: (e.clientX - r.left) / cell + GARDEN.x1, z: (e.clientY - r.top) / cell + GARDEN.z1 };
    };
    map.addEventListener('pointerdown', (e) => {
      const c = cellAt(e);
      let hit = -1, best = 1.6; // parmak objeyi biraz ıskalasa da yakalasın (1,6 hücre)
      d.bahce.forEach((o, i) => {
        const f = footprint(o);
        const dx = Math.max(o.x - c.x, 0, c.x - (o.x + f.w)), dz = Math.max(o.z - c.z, 0, c.z - (o.z + f.d));
        const dist = Math.hypot(dx, dz);
        if (dist < best) { best = dist; hit = i; }
      });
      const prev = sel;
      sel = hit;
      items.forEach((n, i) => n.classList.toggle('on', i === sel));
      if (hit < 0) { if (prev !== -1) render(); return; }
      e.preventDefault();
      map.setPointerCapture(e.pointerId);
      const o = d.bahce[hit];
      drag = { i: hit, c, ox: o.x, oz: o.z, moved: false };
    });
    map.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const c = cellAt(e);
      const o = draft.design.bahce[drag.i];
      const nx = drag.ox + Math.round(c.x - drag.c.x), nz = drag.oz + Math.round(c.z - drag.c.z);
      if (nx === o.x && nz === o.z) return;
      if (!fits(draft.design, { ...o, x: nx, z: nz }, drag.i)) return;
      if (!drag.moved) {
        drag.moved = true;
        past.push(snapshot(draft));
        if (past.length > HOUSE.historyMax) past.shift();
        future.length = 0;
      }
      o.x = nx; o.z = nz;
      items[drag.i].style.left = px(nx - GARDEN.x1);
      items[drag.i].style.top = px(nz - GARDEN.z1);
      vibrate(4);
      preview(); paintFoot();
    });
    const end = () => { if (!drag) return; drag = null; render(); };
    map.addEventListener('pointerup', end);
    map.addEventListener('pointercancel', end);

    const selected = d.bahce[sel];
    const ctl = (text, label, fn) => el('button', { class: 'icon-btn', type: 'button', text, attrs: { 'aria-label': label }, onclick: fn });
    const controls = selected ? el('div', { class: 'hs-ctl' },
      el('span', { class: 'hs-ctl-name', text: G.names[selected.t] }),
      ctl('←', G.left, () => tryMove({ x: selected.x - 1 })),
      ctl('↑', G.up, () => tryMove({ z: selected.z - 1 })),
      ctl('↓', G.down, () => tryMove({ z: selected.z + 1 })),
      ctl('→', G.right, () => tryMove({ x: selected.x + 1 })),
      el('button', { class: 'btn btn-cyan btn-sm', type: 'button', text: G.rotate, onclick: () => tryMove({ r: (selected.r + 1) % 4 }) }),
      el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: G.remove,
        onclick: () => { vibrate(10); const i = sel; sel = -1; change((x) => { x.design.bahce.splice(i, 1); }); } }),
    ) : null;

    const posterPhotos = selected?.t === 'poster' && photos.length > 1
      ? [el('h3', { class: 'gr-sub', text: G.pickPhoto }), photoPicker((p) => { if (p !== selected.foto) change((x) => { x.design.bahce[sel].foto = p; }); }, selected.foto)]
      : posterPick ? [el('h3', { class: 'gr-sub', text: G.pickPhoto }), photoPicker((p) => addItem('poster', p), null)] : [];

    const add = el('div', { class: 'rc-chips' }, GARDEN_ITEMS.map((it) => el('button', {
      class: 'rc-chip', type: 'button', disabled: !!it.unlock, text: `+ ${G.names[it.id]}`,
      onclick: () => tryAdd(it),
    })));

    const low = document.documentElement.dataset.gfx === 'low';
    return [
      el('p', { class: 'small muted hs-count', text: `${G.count(d.bahce.length, GARDEN.max)} · ${d.bahce.length ? G.mapHint : emptyLine}` }),
      el('div', { class: 'hs-map-wrap' }, map, el('div', { class: 'hs-road', text: G.road, style: { width: px(cols) } })),
      controls,
      ...posterPhotos,
      el('h3', { class: 'gr-sub', text: G.add }),
      add,
      low ? el('p', { class: 'small muted', text: G.lowNote }) : null,
    ];
  }

  function paintFoot() {
    saveBtn.disabled = !dirty();
    undoBtn.disabled = !past.length;
    redoBtn.disabled = !future.length;
  }

  function render() {
    const scroll = body.scrollTop;
    const views = { stil: renderStyle, yapi: renderBuild, renk: renderColor, bahce: renderGarden };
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
