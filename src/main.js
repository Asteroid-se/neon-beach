// Uygulamanın giriş noktası: yazı tipleri, stiller, service worker ve ekran akışı.
import '@fontsource/monoton/latin-ext.css';
import '@fontsource/monoton/latin.css';
import '@fontsource/righteous/latin-ext.css';
import '@fontsource/righteous/latin.css';
import '@fontsource/chakra-petch/latin-ext-400.css';
import '@fontsource/chakra-petch/latin-400.css';
import '@fontsource/chakra-petch/latin-ext-600.css';
import '@fontsource/chakra-petch/latin-600.css';
import '@fontsource/vt323/latin-ext.css';
import '@fontsource/vt323/latin.css';
// Nova Edge arayüz yazı tipleri (Türkçe harfler latin-ext'te)
import '@fontsource/cormorant-garamond/latin-ext-500.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-ext-500-italic.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import '@fontsource/inter/latin-ext-400.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-ext-500.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/jetbrains-mono/latin-ext-400.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/city.css';
import './styles/pager.css';
import './styles/race.css';

import './lib/install.js'; // "kur" olayını erkenden yakala
import { registerSW } from 'virtual:pwa-register';
import { supabase } from './lib/supabase.js';
import { getMyProfile, listMembers, extractToken, errorText } from './lib/api.js';
import { setState } from './lib/state.js';
import { el, mount, clear } from './lib/dom.js';
import { renderLogin, renderInviteSignup, renderNoInvite } from './ui/auth.js';
import { renderInstall, shouldShowInstall } from './ui/install.js';
import { showSplash } from './ui/splash.js';
import { sunsetBackground } from './ui/backdrop.js';
import { asteroidEgg } from './ui/asteroid.js';
import { ERROR_SCREEN } from './content.js';

registerSW({ immediate: true });

const root = document.getElementById('app');

// Davet linki: https://site/#davet=<64 karakter>
function readInviteToken() {
  const m = location.hash.match(/davet=([0-9a-f]{64})/i);
  return m ? extractToken(m[1]) : null;
}
let pendingToken = readInviteToken();
window.addEventListener('hashchange', () => {
  const t = readInviteToken();
  if (t) { pendingToken = t; route(); }
});

function clearInviteFromUrl() {
  if (location.hash.includes('davet=')) history.replaceState(null, '', location.pathname + location.search);
  pendingToken = null;
}

function renderError(message) {
  mount(root,
    sunsetBackground(),
    el('div', { class: 'screen' },
      el('div', { class: 'card yok-edildi' },
        asteroidEgg({ className: 'ast-damga' }),
        el('div', { class: 'etiket', text: ERROR_SCREEN.path }),
        el('h1', { class: 'yok-baslik' }, ERROR_SCREEN.titleStart, el('em', { text: ERROR_SCREEN.titleEm })),
        el('p', { class: 'yok-neden', text: message }),
        el('p', { class: 'small muted', text: ERROR_SCREEN.hint }),
        el('button', { class: 'btn', type: 'button', text: ERROR_SCREEN.retry, onclick: () => route() }),
      ),
    ),
  );
}

let routing = false;
async function route() {
  if (routing) return;
  routing = true;
  try {
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      setState({ session: null, user: null, profile: null });
      prefetchCity(); // kullanıcı formu doldururken şehir kodu boşta insin
      if (pendingToken) {
        renderInviteSignup(root, {
          token: pendingToken,
          onDone: route,
          onHaveAccount: () => renderLogin(root, { onDone: route }),
        });
        return;
      }
      if (shouldShowInstall()) {
        renderInstall(root, { onDone: () => renderLogin(root, { onDone: route }) });
        return;
      }
      renderLogin(root, { onDone: route });
      return;
    }

    setState({ session, user: session.user });
    loadCityChunks().catch(() => {}); // profil gelirken şehir kodu da insin
    let profile;
    try {
      profile = await getMyProfile(session.user.id);
    } catch (e) {
      renderError(errorText(e));
      return;
    }

    if (!profile) {
      // Giriş yapmış ama davetsiz: hiçbir veri göremez
      renderNoInvite(root, { pendingToken, onJoined: () => { clearInviteFromUrl(); route(); } });
      return;
    }

    clearInviteFromUrl();
    setState({ profile });
    listMembers().then((members) => setState({ members })).catch(() => {});

    if (shouldShowInstall()) {
      renderInstall(root, { onDone: () => startCity() });
      return;
    }
    startCity();
  } finally {
    routing = false;
  }
}

// ---------- Şehir: açılış ekranı → 3D şehir ----------
// Şehir kodu (three.js dahil) ayrı parça. Bir kez indirilir; giriş ekranındayken boşta önceden çekilir.
let cityChunks = null;
function loadCityChunks() {
  if (!cityChunks) {
    cityChunks = Promise.all([import('./city/index.js'), import('./ui/hud.js')]);
    cityChunks.catch(() => { cityChunks = null; }); // ağ koptuysa sonra yeniden denensin
  }
  return cityChunks;
}
function prefetchCity() {
  const go = () => loadCityChunks().catch(() => {});
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 4000 });
  else setTimeout(go, 1500);
}
let cityStarted = false;
async function startCity() {
  if (cityStarted) return;
  cityStarted = true;
  clear(root);
  const stage = el('div', { class: 'city-screen' });
  root.appendChild(stage);
  const splash = showSplash(root);
  splash.setProgress(0.03);
  try {
    // Şehir kodu ayrı parça: giriş ekranı hızlı açılsın
    const [{ createCity }, { renderCity }] = await loadCityChunks();
    splash.setProgress(0.12);
    const cityApi = await createCity(stage, { onProgress: (p) => splash.setProgress(0.12 + p * 0.88) });
    if (import.meta.env.DEV) window.__city = cityApi; // sadece geliştirme: otomatik testler için
    renderCity(stage, cityApi);
    await splash.finish();
    cityApi.start();
  } catch (e) {
    console.error(e);
    splash.remove();
    cityStarted = false;
    const webgl = /webgl|context/i.test(String(e?.message));
    renderError(webgl ? 'Bu cihaz 3D şehri açamadı (WebGL yok). Başka bir tarayıcı dene.' : errorText(e));
  }
}

supabase.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT') route();
});

route();
