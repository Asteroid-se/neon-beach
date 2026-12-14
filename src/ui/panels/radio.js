// Radyo: her üyenin bir istasyonu (ad + Spotify/YouTube linki + DJ anonsları).
// Uygulama ses çalmaz; "Dinle" linki dışarıda açar.
import { el, mount, toast, withBusy, field } from '../../lib/dom.js';
import { errorText } from '../../lib/api.js';
import { state } from '../../lib/state.js';
import { openSheet } from '../sheet.js';
import { confirmAction } from '../common.js';
import { city, onCityData, saveRadio, deleteRadio, memberById } from '../../city/data.js';
import { DEFAULT_RADIO, DJ_LINES } from '../../content.js';

const URL_RE = /^https:\/\/([a-z0-9-]+\.)*(spotify\.com|youtube\.com|youtu\.be)(\/|$)/i;
export const safeUrl = (u) => (typeof u === 'string' && URL_RE.test(u) ? u : null);

function stations() {
  const list = city.radios.map((r) => ({ ...r, owner: memberById(r.member_id)?.display_name }));
  return list.length ? list : [{ ...DEFAULT_RADIO, dj_lines: DJ_LINES, member_id: null }];
}

/** HUD'daki küçük radyo şeridi: istasyon adı + kayan DJ anonsu */
export function radioTicker({ onOpen }) {
  let idx = Math.floor(Math.random() * 100);
  let line = 0;
  const name = el('span', { class: 'radio-name' });
  const text = el('span', { class: 'radio-text' });
  const next = el('button', {
    class: 'radio-next', type: 'button', text: '⏭', attrs: { 'aria-label': 'Sonraki istasyon' },
    onclick: (e) => { e.stopPropagation(); idx++; line = 0; paint(); },
  });
  const root = el('div', { class: 'radio-widget' },
    el('button', { class: 'radio-main', type: 'button', onclick: onOpen, attrs: { 'aria-label': 'Radyo' } },
      el('span', { class: 'radio-ico', text: '📻' }), el('span', { class: 'radio-col' }, name, el('span', { class: 'radio-marquee' }, text))),
    next,
  );
  function paint() {
    const list = stations();
    const s = list[idx % list.length];
    name.textContent = s.name;
    const lines = (s.dj_lines && s.dj_lines.length ? s.dj_lines : DJ_LINES);
    text.textContent = lines[line % lines.length];
    text.style.animation = 'none';
    void text.offsetWidth;
    text.style.animation = '';
  }
  paint();
  const timer = setInterval(() => { line++; paint(); }, 9000);
  const off = onCityData((k) => { if (k === 'radios' || k === 'all') paint(); });
  return { root, destroy() { clearInterval(timer); off(); } };
}

export function openRadio() {
  const { body } = openSheet({ title: '📻 Radyo', onClose: () => off() });
  const off = onCityData((k) => { if (k === 'radios' || k === 'all') render(); });

  function render() {
    const mine = city.radios.find((r) => r.member_id === state.user.id);
    mount(body,
      el('p', { class: 'small muted', text: 'Uygulama müzik çalmaz; "Dinle" Spotify veya YouTube\'da açar. DJ anonsları şehrin üstündeki şeritte döner.' }),
      el('div', { class: 'list' }, stations().map((s) => {
        const url = safeUrl(s.url);
        return el('div', { class: 'list-item' },
          el('span', { class: 'radio-ico big', text: '📻' }),
          el('div', { class: 'grow' },
            el('div', { class: 'title', text: s.name }),
            el('div', { class: 'sub', text: s.owner ? `DJ ${s.owner}` : 'Şehrin varsayılan istasyonu' }),
          ),
          url ? el('a', { class: 'btn btn-sm btn-cyan', href: url, target: '_blank', rel: 'noopener noreferrer', text: 'Dinle ↗' }) : null,
        );
      })),
      el('h3', { class: 'section-title', text: mine ? 'İstasyonunu düzenle' : 'Kendi istasyonunu kur', style: { marginTop: '22px' } }),
      form(mine),
    );
  }

  function form(mine) {
    const name = el('input', { class: 'input', type: 'text', maxLength: 32, value: mine?.name || '', placeholder: 'Örn: Gece Yarısı FM' });
    const url = el('input', { class: 'input', type: 'url', value: mine?.url || '', placeholder: 'https://open.spotify.com/playlist/...', attrs: { inputmode: 'url', autocapitalize: 'off' } });
    const lines = el('textarea', { class: 'input', rows: 4, value: (mine?.dj_lines || []).join('\n'), placeholder: 'Her satır bir DJ anonsu (en fazla 8)' });
    const err = el('div', { class: 'form-error' });
    const save = el('button', { class: 'btn btn-block', type: 'submit', text: 'Yayına başla' });
    return el('form', {
      class: 'card-inset',
      onsubmit: (e) => {
        e.preventDefault();
        err.textContent = '';
        const n = name.value.trim();
        const u = url.value.trim();
        const l = lines.value.split('\n').map((x) => x.trim()).filter(Boolean);
        if (!n) { err.textContent = 'İstasyon adı yaz.'; return; }
        if (!safeUrl(u)) { err.textContent = 'Sadece https ile başlayan Spotify veya YouTube linki.'; return; }
        if (l.length > 8) { err.textContent = 'En fazla 8 anons.'; return; }
        if (l.some((x) => x.length > 120)) { err.textContent = 'Her anons en fazla 120 karakter.'; return; }
        withBusy(save, async () => {
          try { await saveRadio({ name: n, url: u, dj_lines: l }); toast('Yayındasın!', 'ok'); }
          catch (e2) { err.textContent = errorText(e2); }
        });
      },
    },
    field('İstasyon adı', name),
    field('Spotify / YouTube linki', url),
    field('DJ anonsları', lines),
    err, save,
    mine ? el('button', {
      class: 'btn btn-danger btn-block', type: 'button', text: 'İstasyonu kapat', style: { marginTop: '8px' },
      onclick: async () => {
        if (!confirmAction('İstasyonun kapatılsın mı?')) return;
        try { await deleteRadio(); } catch (e2) { toast(errorText(e2), 'error'); }
      },
    }) : null);
  }
  render();
}
