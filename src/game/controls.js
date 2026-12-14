// Dokunmatik kontroller: solda joystick (direksiyon), sağda GAZ ve FREN.
// Masaüstünde WASD / ok tuşları / boşluk (fren).
import { el } from '../lib/dom.js';
import { vibrate } from '../lib/device.js';

export function createControls() {
  const input = { steer: 0, throttle: 0, brake: 0 };
  const keys = new Set();
  let joy = { id: null, ox: 0, oy: 0, x: 0 };
  let gasId = null, brakeId = null;

  const knob = el('div', { class: 'joy-knob' });
  const base = el('div', { class: 'joy-base' }, knob);
  const joyZone = el('div', { class: 'joy-zone', attrs: { 'aria-label': 'Direksiyon' } }, base);
  const gas = el('button', { class: 'pedal pedal-gas', type: 'button', attrs: { 'aria-label': 'Gaz' } }, el('span', { text: 'GAZ' }));
  const brake = el('button', { class: 'pedal pedal-brake', type: 'button', attrs: { 'aria-label': 'Fren' } }, el('span', { text: 'FREN' }));
  const pedals = el('div', { class: 'pedals' }, brake, gas);
  const root = el('div', { class: 'controls' }, joyZone, pedals);

  const RADIUS = 46;

  function placeBase(x, y) {
    const r = joyZone.getBoundingClientRect();
    base.style.left = `${x - r.left}px`;
    base.style.top = `${y - r.top}px`;
  }
  function resetBase() {
    base.style.left = '';
    base.style.top = '';
    knob.style.transform = '';
    base.classList.remove('active');
  }

  joyZone.addEventListener('pointerdown', (e) => {
    if (joy.id !== null) return;
    e.preventDefault();
    joyZone.setPointerCapture?.(e.pointerId);
    joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0 };
    placeBase(e.clientX, e.clientY);
    base.classList.add('active');
  });
  joyZone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joy.id) return;
    e.preventDefault();
    let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy;
    const d = Math.hypot(dx, dy);
    if (d > RADIUS) { dx = (dx / d) * RADIUS; dy = (dy / d) * RADIUS; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    // küçük ölü bölge + yumuşak eğri
    const v = dx / RADIUS;
    joy.x = Math.abs(v) < 0.08 ? 0 : Math.sign(v) * Math.min(1, (Math.abs(v) - 0.08) / 0.85);
  });
  const endJoy = (e) => {
    if (e.pointerId !== joy.id) return;
    joy = { id: null, ox: 0, oy: 0, x: 0 };
    resetBase();
  };
  joyZone.addEventListener('pointerup', endJoy);
  joyZone.addEventListener('pointercancel', endJoy);

  function pedal(btn, set) {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      btn.setPointerCapture?.(e.pointerId);
      set(e.pointerId);
      btn.classList.add('down');
      vibrate(8);
    });
    const up = (e) => { set(null, e.pointerId); btn.classList.remove('down'); };
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  pedal(gas, (id) => { gasId = id; });
  pedal(brake, (id) => { brakeId = id; });

  // Klavye
  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'down',
  };
  const typing = () => {
    const a = document.activeElement;
    return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable);
  };
  const onKey = (down) => (e) => {
    if (typing()) return;
    const k = KEYMAP[e.code];
    if (!k) return;
    e.preventDefault();
    if (down) keys.add(k); else keys.delete(k);
  };
  const kd = onKey(true), ku = onKey(false);
  const blur = () => keys.clear();
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);
  window.addEventListener('blur', blur);

  let enabled = true;
  return {
    root,
    /** O anki girdi (her karede okunur) */
    read() {
      if (!enabled) { input.steer = 0; input.throttle = 0; input.brake = 0; return input; }
      const kSteer = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
      input.steer = kSteer || joy.x;
      input.throttle = gasId !== null || keys.has('up') ? 1 : 0;
      input.brake = brakeId !== null || keys.has('down') ? 1 : 0;
      return input;
    },
    setEnabled(v) {
      enabled = v;
      if (!v) { keys.clear(); gasId = null; brakeId = null; joy.id = null; joy.x = 0; resetBase(); gas.classList.remove('down'); brake.classList.remove('down'); }
    },
    destroy() {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      window.removeEventListener('blur', blur);
      root.remove();
    },
  };
}
