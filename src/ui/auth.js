// Giriş, davetle kayıt ve "davet linkin yok mu?" ekranları
import { el, field, mount, toast, withBusy } from '../lib/dom.js';
import { supabase } from '../lib/supabase.js';
import { signUpWithInvite, claimInvite, errorText, extractToken } from '../lib/api.js';
import { sunsetBackground, brand } from './backdrop.js';
import { UI } from '../content.js';
import { asteroidEgg } from './asteroid.js';

function input(type, name, extra = {}) {
  return el('input', { class: 'input', type, name, ...extra });
}

/** E-posta + şifre ile giriş */
export function renderLogin(root, { onDone }) {
  const email = input('email', 'email', { autocomplete: 'email', required: true, inputMode: 'email', attrs: { autocapitalize: 'off', spellcheck: 'false' } });
  const pass = input('password', 'password', { autocomplete: 'current-password', required: true });
  const err = el('div', { class: 'form-error', attrs: { 'aria-live': 'assertive' } });
  const btn = el('button', { class: 'btn btn-block', type: 'submit', text: 'Giriş yap' });

  const form = el('form', {
    onsubmit: (e) => {
      e.preventDefault();
      err.textContent = '';
      withBusy(btn, async () => {
        const { error } = await supabase.auth.signInWithPassword({ email: email.value.trim(), password: pass.value });
        if (error) { err.textContent = errorText(error.message); return; }
        onDone();
      });
    },
  },
  field('E-posta', email),
  field('Şifre', pass),
  err,
  btn,
  );

  mount(root,
    sunsetBackground(),
    asteroidEgg({ className: 'ast-kose' }),
    el('div', { class: 'screen' },
      el('div', { class: 'card' },
        brand(),
        el('h2', { text: UI.loginTitle }),
        form,
        el('p', { class: 'small muted', style: { marginTop: '14px' }, text: UI.forgotPassword }),
        el('p', { class: 'small muted', text: 'Hesabın yok mu? Sadece davetle girilir — yöneticiden link iste.' }),
      ),
    ),
  );
  email.focus({ preventScroll: true });
}

/** Davet linkiyle kayıt */
export function renderInviteSignup(root, { token, onDone, onHaveAccount }) {
  const name = input('text', 'name', { autocomplete: 'nickname', maxLength: 32, placeholder: 'Şehirde görünecek adın' });
  const email = input('email', 'email', { autocomplete: 'email', required: true, inputMode: 'email', attrs: { autocapitalize: 'off', spellcheck: 'false' } });
  const pass = input('password', 'password', { autocomplete: 'new-password', required: true, minLength: 8 });
  const err = el('div', { class: 'form-error', attrs: { 'aria-live': 'assertive' } });
  const btn = el('button', { class: 'btn btn-block', type: 'submit', text: 'Şehre katıl' });

  const form = el('form', {
    onsubmit: (e) => {
      e.preventDefault();
      err.textContent = '';
      if (pass.value.length < 8) { err.textContent = errorText('zayif_sifre'); return; }
      withBusy(btn, async () => {
        try {
          await signUpWithInvite({ token, email: email.value.trim(), password: pass.value, name: name.value.trim() });
          const { error } = await supabase.auth.signInWithPassword({ email: email.value.trim(), password: pass.value });
          if (error) throw error;
          toast('Hoş geldin! 🌴', 'ok');
          onDone();
        } catch (e2) {
          err.textContent = errorText(e2);
        }
      });
    },
  },
  field('Adın', name, 'Boş bırakırsan davetteki isim kullanılır.'),
  field('E-posta', email),
  field('Şifre', pass, 'En az 8 karakter.'),
  err,
  btn,
  );

  mount(root,
    sunsetBackground(),
    el('div', { class: 'screen' },
      el('div', { class: 'card' },
        brand(),
        el('h2', { text: UI.inviteTitle }),
        el('p', { text: UI.inviteText }),
        form,
        el('div', { class: 'center', style: { marginTop: '10px' } },
          el('button', { class: 'link-btn', type: 'button', text: 'Zaten hesabım var, giriş yapacağım', onclick: onHaveAccount }),
        ),
      ),
    ),
  );
}

/** Giriş yapmış ama gruba üye olmayan hesap: veri görmez, sadece bu ekranı görür */
export function renderNoInvite(root, { onJoined, pendingToken }) {
  const linkInput = input('text', 'invite', { placeholder: 'Davet linkini buraya yapıştır', value: pendingToken || '', attrs: { autocapitalize: 'off', spellcheck: 'false' } });
  const err = el('div', { class: 'form-error', attrs: { 'aria-live': 'assertive' } });
  const btn = el('button', { class: 'btn btn-block', type: 'submit', text: 'Daveti kullan' });

  const form = el('form', {
    onsubmit: (e) => {
      e.preventDefault();
      err.textContent = '';
      const token = extractToken(linkInput.value);
      if (!token) { err.textContent = errorText('gecersiz_davet'); return; }
      withBusy(btn, async () => {
        try {
          await claimInvite(token);
          toast('Gruba katıldın! 🌴', 'ok');
          onJoined();
        } catch (e2) {
          err.textContent = errorText(e2);
        }
      });
    },
  }, field('Davet linki', linkInput), err, btn);

  mount(root,
    sunsetBackground(),
    el('div', { class: 'screen' },
      el('div', { class: 'card' },
        brand(),
        el('h2', { text: UI.noInviteTitle }),
        el('p', { text: UI.noInviteText }),
        form,
        el('div', { class: 'center', style: { marginTop: '10px' } },
          el('button', {
            class: 'link-btn', type: 'button', text: 'Çıkış yap',
            onclick: async () => { await supabase.auth.signOut(); location.hash = ''; location.reload(); },
          }),
        ),
      ),
    ),
  );
}
