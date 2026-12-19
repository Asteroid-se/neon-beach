// Garaj: renk, alt neon, jant, spoiler, plaka, korna. Şehir durur, kamera arabanın etrafında döner,
// her seçim arabada anında görünür (ikinci bir 3D pencere açılmaz → telefon ısınmaz).
import { el, mount, toast, withBusy } from '../../lib/dom.js';
import { errorText } from '../../lib/api.js';
import { state } from '../../lib/state.js';
import { vibrate } from '../../lib/device.js';
import { GARAGE } from '../../config/garage.js';
import { HORN } from '../../config/audio.js';
import { cleanPlate } from '../../garage/design.js';
import { setShowroom } from '../../city/car-model.js';
import { saveDesign, saveHorn, deleteHorn } from '../../garage/data.js';
import { hornOf, onCityData } from '../../city/data.js';
import { playPreset, playBuffer, PRESET_HORNS } from '../../audio/horns.js';
import { unlockAudio } from '../../audio/core.js';
import { decodeBlob, hornSoundOf, loadHorn, hornStatus } from '../../audio/horn-bank.js';
import { startRecording, recorderSupported } from '../../audio/recorder.js';
import { GARAGE_UI, HORN_UI } from '../../content.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const GARAGE_FPS = 30;
const SPIN = 0.3; // rad/sn: dokunulmazken araba yavaşça döner

let open = false;
export const isGarageOpen = () => open;

export function openGarage(cityApi) {
  if (open) return;
  if (cityApi.race.active) { toast(GARAGE_UI.raceBusy); return; }
  open = true;
  const { engine, rig } = cityApi;
  const saved = cityApi.myDesign;
  const draft = { ...saved };
  let tab = 'renk';
  let lastTouch = 0;

  // ---- şehir: dur, kamera garaja ----
  cityApi.setFrozen(true);
  cityApi.controls.setEnabled(false);
  const p = cityApi.physics;
  rig.showroom({ x: p.x, z: p.z, heading: p.heading });
  setShowroom(cityApi.myCar, true); // gece de renkler doğru görünsün
  engine.limitFps('garaj', GARAGE_FPS);
  document.body.classList.add('garage-on');

  // panel ekranın bir kısmını kaplıyor: görüntüyü kaydır, araba boş kalan yerde dursun
  const landscape = matchMedia('(orientation: landscape)');
  function frameCar() {
    const cv = engine.renderer.domElement;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    if (landscape.matches) engine.camera.setViewOffset(w, h, w * 0.2, 0, w, h);
    else engine.camera.setViewOffset(w, h, 0, h * 0.2, w, h);
  }
  frameCar();
  const ro = new ResizeObserver(() => requestAnimationFrame(frameCar));
  ro.observe(engine.renderer.domElement);
  const markTouch = () => { lastTouch = performance.now(); };
  engine.renderer.domElement.addEventListener('pointerdown', markTouch);
  const offSpin = engine.onUpdate((dt) => {
    if (performance.now() - lastTouch > 2500) rig.orbitBy(dt * SPIN, 0);
  });

  const dirty = () => JSON.stringify(draft) !== JSON.stringify(saved);
  let saveBtn = null;
  const preview = () => {
    cityApi.previewDesign({ ...draft });
    if (saveBtn) saveBtn.disabled = !dirty();
  };

  // ---- iskelet ----
  const tabs = Object.entries(GARAGE_UI.tabs).map(([key, label]) => el('button', {
    class: 'gr-tab', type: 'button', text: label, attrs: { role: 'tab', 'aria-selected': String(key === tab) },
    onclick: () => { tab = key; paintTabs(); render(); },
  }));
  const tabKeys = Object.keys(GARAGE_UI.tabs);
  function paintTabs() { tabs.forEach((t, i) => t.setAttribute('aria-selected', String(tabKeys[i] === tab))); }
  const body = el('div', { class: 'gr-body', attrs: { role: 'tabpanel' } });
  saveBtn = el('button', { class: 'btn btn-cyan', type: 'button', text: GARAGE_UI.save });
  const root = el('section', { class: 'garage', attrs: { role: 'dialog', 'aria-label': GARAGE_UI.title } },
    el('header', { class: 'gr-head' },
      el('h2', { text: GARAGE_UI.title }),
      el('button', { class: 'icon-btn', type: 'button', text: '✕', attrs: { 'aria-label': GARAGE_UI.cancel }, onclick: () => close() }),
    ),
    el('div', { class: 'gr-tabs', attrs: { role: 'tablist' } }, tabs),
    body,
    el('footer', { class: 'gr-foot' },
      el('button', { class: 'btn btn-ghost', type: 'button', text: GARAGE_UI.cancel, onclick: () => close() }),
      saveBtn,
    ),
  );
  document.body.appendChild(root);
  requestAnimationFrame(() => root.classList.add('open'));

  saveBtn.addEventListener('click', () => withBusy(saveBtn, async () => {
    try {
      const d = await saveDesign({ ...draft });
      Object.assign(draft, d);
      Object.assign(saved, d);
      cityApi.refreshPresence();
      toast(pick(GARAGE_UI.saved), 'ok');
      vibrate([15, 30, 15]);
      close();
    } catch (e) {
      toast(errorText(e), 'error');
    }
  }));

  function onKey(e) { if (e.key === 'Escape') close(); }
  window.addEventListener('keydown', onKey);
  const offData = onCityData((k) => { if (k === 'horns' && tab === 'korna') render(); });

  // ---- sekmeler ----
  const swatch = (color, selected, onPick, label) => el('button', {
    class: `gr-swatch${color ? '' : ' none'}`, type: 'button',
    attrs: { 'aria-pressed': String(selected), 'aria-label': label || color },
    style: color ? { background: color, boxShadow: selected ? `0 0 14px ${color}` : '' } : {},
    text: color ? '' : '∅',
    onclick: () => { onPick(color); render(); preview(); },
  });

  const option = (id, label, selected, unlock, onPick, extra) => el('div', { class: 'gr-opt-row' },
    el('button', {
      class: 'menu-item gr-opt', type: 'button', disabled: !!unlock,
      attrs: { 'aria-pressed': String(selected) },
      onclick: () => { onPick(id); render(); preview(); },
    }, el('span', { class: 'ico', text: selected ? '◉' : '○' }), el('span', { class: 'grow', text: label }),
    unlock ? el('span', { class: 'small muted', text: `🔒 ${GARAGE_UI.locked}` }) : null),
    extra || null);

  function renderColor() {
    const custom = el('input', { type: 'color', class: 'gr-color', value: draft.body, attrs: { 'aria-label': GARAGE_UI.customColor } });
    custom.addEventListener('input', () => { draft.body = custom.value.toLowerCase(); preview(); });
    custom.addEventListener('change', render);
    return [
      el('div', { class: 'gr-swatches' }, GARAGE.bodyColors.map((c) => swatch(c, draft.body === c, (v) => { draft.body = v; }))),
      el('label', { class: 'gr-custom' }, custom, el('span', { text: GARAGE_UI.customColor })),
    ];
  }
  function renderGlow() {
    return el('div', { class: 'gr-swatches' }, GARAGE.glowColors.map((c) => swatch(c, draft.glow === c, (v) => { draft.glow = v; }, c ? undefined : GARAGE_UI.noGlow)));
  }
  function renderWheels() {
    return el('div', { class: 'menu-list' }, GARAGE.wheels.map((w) => option(w.id, GARAGE_UI.wheels[w.id], draft.wheel === w.id, w.unlock, (v) => { draft.wheel = v; })));
  }
  function renderSpoilers() {
    return el('div', { class: 'menu-list' }, GARAGE.spoilers.map((x) => option(x.id, GARAGE_UI.spoilers[x.id], draft.spoiler === x.id, x.unlock, (v) => { draft.spoiler = v; })));
  }
  function renderPlate() {
    const input = el('input', {
      class: 'input gr-plate', type: 'text', value: draft.plate, maxLength: GARAGE.plateMax,
      placeholder: GARAGE_UI.platePh, attrs: { autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' },
    });
    input.addEventListener('input', () => {
      const c = cleanPlate(input.value);
      if (c !== input.value) input.value = c;
      draft.plate = c.trim() || saved.plate;
      preview();
    });
    return [input, el('p', { class: 'small muted', text: GARAGE_UI.plateHint })];
  }

  // ---- korna sekmesi ----
  let take = null; // { blob, ms, buffer } yeni kayıt (henüz kaydedilmedi)
  let recording = null;
  function playChoice(id) {
    unlockAudio();
    if (id === 'kendi') {
      const s = hornSoundOf(state.user.id);
      if (s.kind === 'buffer') playBuffer(s.buffer); else playPreset('klasik');
    } else playPreset(id);
  }
  function renderHorn() {
    const mine = hornOf(state.user.id);
    if (mine) loadHorn(mine.path).then(() => { if (tab === 'korna' && open) paintStatus(); });
    const status = el('p', { class: 'small muted' });
    function paintStatus() {
      if (take) { status.textContent = `${(take.ms / 1000).toFixed(1)} sn${take.buffer ? '' : ` · ${HORN_UI.cantDecode}`}`; return; }
      if (!mine) { status.textContent = HORN_UI.none; return; }
      const st = hornStatus(mine.path);
      status.textContent = HORN_UI.have((mine.duration_ms / 1000).toFixed(1)) + (st === 'cozulemedi' ? ` · ${HORN_UI.cantDecode}` : '');
    }
    paintStatus();

    const recBtn = el('button', { class: 'btn btn-block gr-rec', type: 'button', text: HORN_UI.record });
    recBtn.addEventListener('click', async () => {
      unlockAudio();
      if (recording) { recording.stop(); return; }
      try {
        recording = await startRecording({ onTick: (ms) => { recBtn.textContent = `${HORN_UI.recording} ${(ms / 1000).toFixed(1)}`; } });
        recBtn.classList.add('live');
        recBtn.textContent = HORN_UI.recording;
        const r = await recording.done;
        recording = null;
        if (r.ms < HORN.minRecordMs) { toast(HORN_UI.tooShort); render(); return; }
        if (r.blob.size > HORN.maxBytes) { toast(HORN_UI.tooBig, 'error'); render(); return; }
        take = { ...r, buffer: await decodeBlob(r.blob) };
        if (take.buffer) playBuffer(take.buffer);
        render();
      } catch (e) {
        recording = null;
        toast(errorText(e), 'error');
        render();
      }
    });

    const actions = take ? el('div', { class: 'gr-actions' },
      el('button', { class: 'btn btn-ghost', type: 'button', text: HORN_UI.listen, disabled: !take.buffer, onclick: () => playBuffer(take.buffer) }),
      el('button', { class: 'btn btn-ghost', type: 'button', text: HORN_UI.again, onclick: () => { take = null; render(); } }),
      el('button', {
        class: 'btn btn-cyan', type: 'button', text: HORN_UI.useIt,
        onclick: (e) => withBusy(e.currentTarget, async () => {
          try {
            await saveHorn(take.blob, take.ms);
            take = null;
            // kayıt yaptıysa kendi sesini kullanmak istiyordur: seçim hemen kalıcı olsun
            if (saved.horn !== 'kendi') {
              const d = await saveDesign({ ...saved, horn: 'kendi' });
              saved.horn = d.horn;
            }
            draft.horn = 'kendi';
            preview();
            toast(pick(HORN_UI.saved), 'ok');
            render();
          } catch (err) { toast(errorText(err), 'error'); }
        }),
      }),
    ) : mine ? el('div', { class: 'gr-actions' },
      el('button', { class: 'btn btn-ghost', type: 'button', text: HORN_UI.listen, onclick: () => playChoice('kendi') }),
      el('button', {
        class: 'btn btn-danger', type: 'button', text: HORN_UI.remove,
        onclick: (e) => withBusy(e.currentTarget, async () => {
          try { await deleteHorn(); toast(HORN_UI.removed); render(); } catch (err) { toast(errorText(err), 'error'); }
        }),
      }),
    ) : null;

    const play = (id) => el('button', {
      class: 'icon-btn gr-play', type: 'button', text: '▶', attrs: { 'aria-label': `${HORN_UI.listen}: ${GARAGE_UI.horns[id]}` },
      onclick: () => playChoice(id),
    });
    return [
      el('p', { class: 'small muted', text: HORN_UI.hint }),
      el('div', { class: 'card-inset' },
        el('div', { class: 'gr-sub', text: HORN_UI.sectionMine }),
        status,
        recorderSupported() ? (take ? null : recBtn) : el('p', { class: 'small muted', text: HORN_UI.noRecorder }),
        actions,
      ),
      el('div', { class: 'gr-sub', text: HORN_UI.presetsTitle }),
      el('div', { class: 'menu-list' }, GARAGE.horns.map((h) => option(h.id, GARAGE_UI.horns[h.id], draft.horn === h.id, h.unlock, (v) => { draft.horn = v; playChoice(v); }, play(h.id)))),
    ];
  }

  function render() {
    const views = { renk: renderColor, neon: renderGlow, jant: renderWheels, spoiler: renderSpoilers, plaka: renderPlate, korna: renderHorn };
    mount(body, views[tab]());
    saveBtn.disabled = !dirty();
  }
  render();
  preview();

  function close() {
    if (!open) return;
    open = false;
    recording?.stop();
    window.removeEventListener('keydown', onKey);
    offData();
    offSpin();
    ro.disconnect();
    engine.renderer.domElement.removeEventListener('pointerdown', markTouch);
    engine.camera.clearViewOffset();
    engine.limitFps('garaj', null);
    cityApi.previewDesign(null); // kaydedilmediyse eski haline döner
    setShowroom(cityApi.myCar, false);
    rig.exitPhoto();
    cityApi.setFrozen(false);
    cityApi.controls.setEnabled(true);
    document.body.classList.remove('garage-on');
    root.classList.remove('open');
    setTimeout(() => root.remove(), 280);
  }
}

// hazır korna kimlikleri ses modülüyle aynı mı (geliştirirken uyarı)
if (import.meta.env.DEV) {
  const ids = GARAGE.horns.map((h) => h.id).filter((x) => x !== 'kendi');
  if (ids.some((x) => !PRESET_HORNS.includes(x))) console.warn('Garaj kornaları ses modülünde yok', ids);
}
