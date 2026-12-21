// Nova Edge easter egg'i: köşede süzülen asteroid. Dokununca pembe kılıç ikiye biçer,
// 14 kıvılcım saçılır, sayaç artar. Kendini göstermeye çalışmaz; dokunulmazsa hiçbir şey olmaz.
import { el } from '../lib/dom.js';
import { ASTEROID_UI } from '../content.js';

const KEY = 'ns_asteroid';
const SVG = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs) {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

function rock() {
  const s = svgEl('svg', { viewBox: '0 0 30 26', 'aria-hidden': 'true' });
  s.append(
    svgEl('path', { d: 'M6 4 L12 2 L17 1 L23 3 L27 7 L29 12 L29 17 L25 21 L20 25 L13 24 L8 23 L4 19 L1 14 L3 8 Z', class: 'ast-govde' }),
    svgEl('circle', { cx: 11, cy: 10, r: 2.5, class: 'ast-krater' }),
    svgEl('circle', { cx: 19, cy: 16, r: 2, class: 'ast-krater' }),
    svgEl('circle', { cx: 21, cy: 7, r: 1.3, class: 'ast-krater' }),
  );
  return s;
}

const readCount = () => Math.max(0, Number(localStorage.getItem(KEY)) || 0);

/** Asteroid + sayaç. `className` ile yeri verilir (ör. 'ast-kose'). */
export function asteroidEgg({ className = '' } = {}) {
  const btn = el('button', { class: 'ast', type: 'button', attrs: { 'aria-label': ASTEROID_UI.label } }, rock());
  const counter = el('div', { class: 'ast-sayac', attrs: { 'aria-live': 'polite' }, text: ASTEROID_UI.counter(readCount()) });
  const wrap = el('div', { class: `ast-alan ${className}`.trim() }, btn, counter);
  let busy = false;

  btn.addEventListener('click', () => {
    if (busy) return;
    busy = true;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const a = wrap.getBoundingClientRect();
    const r = btn.getBoundingClientRect();
    const x = r.left - a.left, y = r.top - a.top, cx = x + r.width / 2, cy = y + r.height / 2;
    const temp = [];
    const add = (n) => { wrap.appendChild(n); temp.push(n); return n; };

    const cut = add(el('div', { class: 'ast-vurus' }));
    Object.assign(cut.style, { left: `${cx - r.width * 0.8}px`, top: `${cy + r.height * 0.45}px`, width: `${r.width * 1.8}px`, transform: 'rotate(-32deg) scaleX(0)' });
    requestAnimationFrame(() => { cut.style.transform = 'rotate(-32deg) scaleX(1)'; cut.style.opacity = '0'; });

    setTimeout(() => {
      btn.style.visibility = 'hidden';
      for (const [clip, s] of [['polygon(0 0,58% 0,38% 100%,0 100%)', -1], ['polygon(58% 0,100% 0,100% 100%,38% 100%)', 1]]) {
        const h = add(el('div', { class: 'ast-yarim' }, rock()));
        Object.assign(h.style, { left: `${x}px`, top: `${y}px`, width: `${r.width}px`, height: `${r.height}px`, clipPath: clip });
        requestAnimationFrame(() => { h.style.transform = calm ? 'none' : `translate(${s * r.width * 0.45}px,${-s * r.height * 0.2}px) rotate(${s * 25}deg)`; h.style.opacity = '0'; });
      }
      if (!calm) {
        for (let i = 0; i < 14; i++) {
          const p = add(el('div', { class: 'ast-parca' }));
          Object.assign(p.style, { left: `${cx - 3}px`, top: `${cy - 3}px` });
          const ang = Math.random() * Math.PI * 2, d = r.width * (0.5 + Math.random() * 0.7);
          requestAnimationFrame(() => { p.style.transform = `translate(${Math.round(Math.cos(ang) * d)}px,${Math.round(Math.sin(ang) * d)}px)`; p.style.opacity = '0'; });
        }
      }
      const n = readCount() + 1;
      try { localStorage.setItem(KEY, String(n)); } catch { /* gizli sekme */ }
      counter.textContent = ASTEROID_UI.counter(n);
      navigator.vibrate?.(20);
      setTimeout(() => { temp.forEach((t) => t.remove()); btn.style.visibility = ''; busy = false; }, 1200);
    }, 120);
  });

  return wrap;
}
