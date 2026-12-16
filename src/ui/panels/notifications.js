// Bildirim ayarları: çağrı cihazını aç (izin + abonelik), olay düğmeleri, test, cihaz listesi
import { el, mount, toast, withBusy } from '../../lib/dom.js';
import { openSheet } from '../sheet.js';
import { confirmAction } from '../common.js';
import { errorText } from '../../lib/api.js';
import { NOTIFY } from '../../content.js';
import { PUSH } from '../../config/push.js';
import { isIOS } from '../../lib/device.js';
import {
  pushSupport, enablePush, currentSubscription, listDevices, removeDevice, getPrefs, setPref, sendTest,
} from '../../push/client.js';

const SUPPORT_TEXT = { denied: isIOS ? NOTIFY.denied : NOTIFY.deniedWeb, 'ios-home': NOTIFY.iosHome, 'ios-old': NOTIFY.iosOld, unsupported: NOTIFY.unsupported };

export function openNotifications() {
  let destroyed = false;
  const { body } = openSheet({ title: NOTIFY.title, onClose: () => { destroyed = true; } });

  async function render() {
    if (destroyed) return;
    const support = pushSupport();
    const [mine, devices, prefs] = await Promise.all([
      currentSubscription(),
      listDevices().catch(() => []),
      getPrefs().catch(() => Object.fromEntries(PUSH.events.map((e) => [e, true]))),
    ]);
    const active = !!mine && devices.some((d) => d.endpoint === mine.endpoint);

    const top = [];
    top.push(el('p', { class: 'muted', text: NOTIFY.intro }));
    if (support !== 'ok') {
      top.push(el('div', { class: 'np-note', text: SUPPORT_TEXT[support] }));
    } else if (!active) {
      top.push(el('button', {
        class: 'btn btn-block btn-cyan np-enable', type: 'button', text: NOTIFY.enable,
        onclick: (e) => withBusy(e.currentTarget, async () => {
          try { await enablePush(); toast(NOTIFY.enabled, 'success'); } catch (err) {
            const k = err?.message;
            const pushErr = err?.name === 'AbortError' || err?.name === 'NotAllowedError' || err?.name === 'InvalidStateError';
            toast(SUPPORT_TEXT[k] || (pushErr ? NOTIFY.subscribeFail : errorText(err)), 'error', 5000);
          }
          render();
        }),
      }));
    } else {
      top.push(el('div', { class: 'np-ok', text: NOTIFY.enabled }));
    }

    const toggles = PUSH.events.map((ev) => el('button', {
      class: 'menu-item np-toggle', type: 'button', attrs: { 'aria-pressed': String(!!prefs[ev]), role: 'switch', 'aria-checked': String(!!prefs[ev]) },
      onclick: async (e) => {
        const btn = e.currentTarget;
        const next = btn.getAttribute('aria-pressed') !== 'true';
        btn.setAttribute('aria-pressed', String(next)); btn.setAttribute('aria-checked', String(next));
        try { await setPref(ev, next); } catch (err) {
          btn.setAttribute('aria-pressed', String(!next)); btn.setAttribute('aria-checked', String(!next));
          toast(errorText(err), 'error');
        }
      },
    }, el('span', { class: 'grow', text: NOTIFY.events[ev] }), el('span', { class: 'np-switch', attrs: { 'aria-hidden': 'true' } })));

    const testBtn = el('button', {
      class: 'btn btn-block btn-ghost', type: 'button', text: NOTIFY.test, disabled: !devices.length,
      onclick: (e) => withBusy(e.currentTarget, async () => {
        try { await sendTest(); toast(NOTIFY.testSent, 'success'); } catch (err) {
          toast(err?.message === 'cok_hizli' ? NOTIFY.testWait : errorText(err), 'error');
        }
      }),
    });

    const deviceList = devices.length
      ? el('div', { class: 'list' }, devices.map((d) => el('div', { class: 'list-item' },
        el('span', { class: 'np-dev-ico', text: /iPhone|iPad|Android/.test(d.device_name) ? '📱' : '💻' }),
        el('div', { class: 'grow' },
          el('div', { class: 'title', text: d.device_name + (mine && mine.endpoint === d.endpoint ? ` (${NOTIFY.thisDevice})` : '') }),
          el('div', { class: 'sub', text: new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(d.last_seen_at)) }),
        ),
        el('button', {
          class: 'btn btn-ghost np-remove', type: 'button', text: NOTIFY.remove,
          onclick: (e) => {
            if (!confirmAction(NOTIFY.removeConfirm)) return;
            withBusy(e.currentTarget, async () => {
              try { await removeDevice(d); } catch (err) { toast(errorText(err), 'error'); }
              render();
            });
          },
        }),
      )))
      : el('p', { class: 'muted small', text: NOTIFY.noDevices });

    mount(body,
      ...top,
      el('div', { class: 'menu-list np-toggles' }, toggles),
      testBtn,
      el('h3', { class: 'np-h', text: NOTIFY.devices }),
      deviceList,
    );
  }

  mount(body, el('p', { class: 'muted', text: '…' }));
  render();
}
