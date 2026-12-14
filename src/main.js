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
import './styles/base.css';
import './styles/ui.css';

import './lib/install.js'; // "kur" olayını erkenden yakala
import { registerSW } from 'virtual:pwa-register';
import { supabase } from './lib/supabase.js';
import { getMyProfile, listMembers, extractToken, errorText } from './lib/api.js';
import { setState } from './lib/state.js';
import { el, mount } from './lib/dom.js';
import { renderLogin, renderInviteSignup, renderNoInvite } from './ui/auth.js';
import { renderInstall, shouldShowInstall } from './ui/install.js';
import { renderHome } from './ui/home.js';
import { sunsetBackground } from './ui/backdrop.js';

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
      el('div', { class: 'card center' },
        el('h2', { text: 'Bağlantı yok' }),
        el('p', { text: message }),
        el('button', { class: 'btn', type: 'button', text: 'Tekrar dene', onclick: () => route() }),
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
      renderInstall(root, { onDone: () => renderHome(root) });
      return;
    }
    renderHome(root);
  } finally {
    routing = false;
  }
}

supabase.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT') route();
});

route();
