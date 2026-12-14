// Grafik ayarı: Otomatik / Düşük / Yüksek
import { el, mount } from '../../lib/dom.js';
import { openSheet } from '../sheet.js';
import { getGraphicsSetting, setGraphicsSetting, initialQuality } from '../../config/graphics.js';

export function openGraphics(cityApi) {
  const { body, close } = openSheet({ title: '⚙️ Grafik ayarı', onClose: () => offFps() });
  const fpsEl = el('div', { class: 'small muted' });
  const offFps = cityApi.engine.onFps((f) => { fpsEl.textContent = `Şu an: ${Math.round(f)} FPS · ${cityApi.engine.quality === 'high' ? 'Yüksek' : 'Düşük'}`; });
  fpsEl.textContent = `Şu an: ${Math.round(cityApi.engine.fps)} FPS · ${cityApi.engine.quality === 'high' ? 'Yüksek' : 'Düşük'}`;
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
      opt('auto', 'Otomatik', 'Cihazına göre seçer; takılırsa kendiliğinden düşüğe iner.'),
      opt('high', 'Yüksek', 'Keskin görüntü, daha çok palmiye ve trafik.'),
      opt('low', 'Düşük', 'Pil dostu, eski telefonlarda akıcı.'),
    ),
    el('div', { style: { marginTop: '14px' } }, fpsEl),
  );
}
