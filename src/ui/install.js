// "Uygulamayı kur" ekranı: iPhone'da Paylaş → Ana Ekrana Ekle adımları,
// Android'de kur butonu. Ana ekrandan açıldıysa hiç gösterilmez.
import { el, mount } from '../lib/dom.js';
import { isIOS, isIOSSafari, isAndroid, isInAppBrowser, isStandalone, isMobile } from '../lib/device.js';
import { canPromptInstall, promptInstall, onInstallAvailability } from '../lib/install.js';
import { sunsetBackground, brand } from './backdrop.js';
import shareIcon from '../assets/share-ios.svg';
import addHomeIcon from '../assets/add-home-ios.svg';
import addTextIcon from '../assets/add-text-ios.svg';
import menuIcon from '../assets/menu-android.svg';

const SEEN_KEY = 'ns_install_seen';

/** İlk girişte bir kez gösterilir; sonra menüden tekrar açılabilir. */
export function shouldShowInstall() {
  if (isStandalone()) return false;
  if (!isMobile) return false;
  return localStorage.getItem(SEEN_KEY) !== '1';
}

export function canOfferInstall() {
  return !isStandalone() && (isMobile || canPromptInstall());
}

function step(num, picUrl, text, dark = false) {
  return el('li', {},
    el('span', { class: 'num', text: String(num) }),
    el('span', { class: `pic${dark ? ' dark' : ''}` }, el('img', { src: picUrl, alt: '' })),
    el('span', { text }),
  );
}

export function renderInstall(root, { onDone }) {
  localStorage.setItem(SEEN_KEY, '1');
  const skip = el('button', {
    class: 'link-btn', type: 'button', text: 'Şimdilik tarayıcıda devam et',
    onclick: () => onDone(),
  });

  let content;
  if (isIOS) {
    content = [
      !isIOSSafari
        ? el('div', { class: 'warn-box', text: isInAppBrowser || !/Safari/i.test(navigator.userAgent)
          ? 'Bu link uygulama içi bir tarayıcıda açılmış. Sağ üstteki menüden "Safari\'de aç" de, sonra aşağıdaki adımları yap.'
          : 'En iyi sonuç için bu sayfayı Safari\'de aç.' })
        : null,
      el('p', { text: 'Ana ekrana eklersen tam ekran açılır ve bildirim alabilirsin. Üç adım:' }),
      el('ol', { class: 'install-steps' },
        step(1, shareIcon, 'Alttaki Paylaş düğmesine dokun (kare ve yukarı ok).'),
        step(2, addHomeIcon, 'Listeyi kaydır, "Ana Ekrana Ekle"yi seç.', true),
        step(3, addTextIcon, 'Sağ üstte "Ekle"ye dokun. Sonra ana ekrandaki ikondan aç.'),
      ),
      el('p', { class: 'small muted', text: 'Not: Ana ekrandan açtığında bir kez daha giriş yapman gerekecek (iPhone tarayıcıyla uygulamayı ayrı tutar).' }),
      isIOSSafari ? el('div', { class: 'install-arrow', attrs: { 'aria-hidden': 'true' }, text: '⬇' }) : null,
    ];
  } else {
    const installBtn = el('button', {
      class: 'btn btn-block', type: 'button', text: '📲 Uygulamayı kur',
      onclick: async () => { if (await promptInstall()) onDone(); },
    });
    const manual = el('ol', { class: 'install-steps' },
      step(1, menuIcon, 'Tarayıcının sağ üstündeki ⋮ menüsüne dokun.'),
      step(2, addHomeIcon, '"Uygulamayı yükle" ya da "Ana ekrana ekle"yi seç.', true),
    );
    const update = () => {
      installBtn.hidden = !canPromptInstall();
      manual.hidden = canPromptInstall();
    };
    onInstallAvailability(update);
    update();
    content = [
      el('p', { text: isAndroid ? 'Telefonuna kurarsan tam ekran açılır ve bildirim alabilirsin.' : 'Uygulama olarak kurabilirsin.' }),
      installBtn,
      manual,
    ];
  }

  mount(root,
    sunsetBackground(),
    el('div', { class: 'screen' },
      el('div', { class: 'card' },
        brand('Uygulamayı kur'),
        ...content,
        el('div', { class: 'center', style: { marginTop: '8px' } }, skip),
      ),
    ),
  );
}
