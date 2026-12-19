// Ses ayarı: ana ses seviyesi, sessiz, ortam sesleri, korna denemesi.
import { el, mount, toast } from '../../lib/dom.js';
import { state } from '../../lib/state.js';
import { openSheet } from '../sheet.js';
import { audioSettings, setAudioSettings, audioReady, unlockAudio } from '../../audio/core.js';
import { playHornOf } from '../../audio/horn-bank.js';
import { AUDIO_UI } from '../../content.js';

function toggle(label, sub, on, onChange) {
  const btn = el('button', {
    class: 'menu-item np-toggle', type: 'button',
    attrs: { role: 'switch', 'aria-checked': String(on), 'aria-pressed': String(on) },
    onclick: () => {
      on = !on;
      btn.setAttribute('aria-checked', String(on));
      btn.setAttribute('aria-pressed', String(on));
      onChange(on);
    },
  }, el('span', { class: 'grow' }, el('div', { text: label }), el('div', { class: 'small muted', text: sub })),
  el('span', { class: 'np-switch', attrs: { 'aria-hidden': 'true' } }));
  return btn;
}

export function openSound() {
  const { body } = openSheet({ title: AUDIO_UI.title });
  const s = audioSettings();
  const pct = el('span', { class: 'small muted', text: `%${Math.round(s.volume * 100)}` });
  const range = el('input', {
    class: 'snd-range', type: 'range', min: '0', max: '100', step: '1', value: String(Math.round(s.volume * 100)),
    attrs: { 'aria-label': AUDIO_UI.volume },
  });
  range.addEventListener('input', () => {
    pct.textContent = `%${range.value}`;
    setAudioSettings({ volume: Number(range.value) / 100 });
  });
  const test = el('button', {
    class: 'btn btn-ghost btn-block', type: 'button', text: AUDIO_UI.test,
    onclick: () => {
      unlockAudio(); // bu dokunuşun içinde: iOS'ta da açılsın
      if (!audioReady()) { setTimeout(() => { if (!audioReady()) toast(AUDIO_UI.notReady); else playHornOf(state.user.id); }, 120); return; }
      playHornOf(state.user.id);
    },
  });
  mount(body,
    el('div', { class: 'snd-row' }, el('label', { text: AUDIO_UI.volume }), pct),
    range,
    el('div', { class: 'menu-list', style: { marginTop: '12px' } },
      toggle(AUDIO_UI.mute, AUDIO_UI.muteSub, s.muted, (v) => setAudioSettings({ muted: v })),
      toggle(AUDIO_UI.ambient, AUDIO_UI.ambientSub, s.ambient, (v) => setAudioSettings({ ambient: v })),
    ),
    el('div', { style: { marginTop: '14px' } }, test),
    el('p', { class: 'small muted', style: { marginTop: '12px' }, text: AUDIO_UI.iosNote }),
  );
}
