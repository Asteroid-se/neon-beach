// Performans göstergesi: adrese ?perf=1 eklenince açılır (cihazda hatırlanır, ?perf=0 kapatır).
// Ana ekrana eklenmiş uygulamada adres çubuğu olmadığı için bir kez tarayıcıdan açmak yeter.
import { el } from '../lib/dom.js';
import { QUALITY } from '../config/graphics.js';

const KEY = 'ns_perf';

export function perfEnabled() {
  const v = new URLSearchParams(location.search).get('perf');
  if (v === '1') localStorage.setItem(KEY, '1');
  if (v === '0') localStorage.removeItem(KEY);
  return localStorage.getItem(KEY) === '1';
}

export function createPerfMeter(engine) {
  const box = el('div', { class: 'perf-meter', attrs: { 'aria-hidden': 'true' } });
  const info = engine.renderer.info;
  const off = engine.onFps((fps) => {
    const r = info.render;
    const mem = performance.memory ? ` · ${Math.round(performance.memory.usedJSHeapSize / 1e6)} MB` : '';
    const cap = engine.fpsCap ? ` (sınır ${engine.fpsCap})` : '';
    box.textContent = `${Math.round(fps)} FPS${cap} · ${QUALITY[engine.quality].label} · ${engine.pixelRatio.toFixed(2)}×\n`
      + `${r.calls} çizim · ${Math.round(r.triangles / 1000)}k üçgen · ${info.memory.textures} doku${mem}`;
  });
  return { root: box, destroy: off };
}
