// Grafik ayarı: Otomatik / Düşük / Orta / Yüksek
import { el, mount } from '../../lib/dom.js';
import { openSheet } from '../sheet.js';
import { getGraphicsSetting, setGraphicsSetting, initialQuality, QUALITY } from '../../config/graphics.js';

export function openGraphics(cityApi) {
  const { body, close } = openSheet({ title: '⚙️ Grafik ayarı', onClose: () => offFps() });
  const fpsEl = el('div', { class: 'small muted' });
  const status = (f) => { const e = cityApi.engine; fpsEl.textContent = `Şu an: ${Math.round(f)} FPS · ${QUALITY[e.quality].label} · çözünürlük ${e.pixelRatio.toFixed(2)}×`; };
  const offFps = cityApi.engine.onFps(status);
  status(cityApi.engine.fps);
  const opt = (v, title, sub) => el('button', {
    class: 'menu-item', type: 'button', attrs: { 'aria-pressed': String(getGraphicsSetting() === v) },
    onclick: () => {
      setGraphicsSetting(v);
      cityApi.engine.setQuality(v === 'auto' ? initialQuality() : v);
      close();
    },
  }, el('span', { class: 'ico', text: getGraphicsSetting() === v ? '◉' : '○' }), el('span', {}, el('div', { text: title }), el('div', { class: 'small muted', text: sub })));
  mount(body,
    el('div', { class: 'menu-list' },
      opt('auto', 'Otomatik', 'Cihazına göre seçer; takılırsa önce çözünürlüğü kısar, yetmezse bir alt kademeye iner.'),
      opt('high', 'Yüksek', 'Keskin görüntü, kenar yumuşatma, cam bulanıklığı, en çok palmiye ve trafik.'),
      opt('medium', 'Orta', 'Çoğu telefon için dengeli: biraz daha az detay, çok daha az ısınma.'),
      opt('low', 'Düşük', 'Pil dostu, eski telefonlarda akıcı.'),
    ),
    el('div', { style: { marginTop: '14px' } }, fpsEl),
  );
}
