// Push bildirimleri: izin, abonelik, cihaz listesi, olay ayarları, ikon rozeti.
// İzin SADECE kullanıcı bir butona bastığında istenir (enablePush).
import { supabase } from '../lib/supabase.js';
import { isIOS, isStandalone } from '../lib/device.js';
import { PUSH } from '../config/push.js';

const ua = navigator.userAgent || '';

/** Bu cihazda push açılabilir mi? 'ok' | 'denied' | 'ios-home' | 'ios-old' | 'unsupported' */
export function pushSupport() {
  const hasApi = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (isIOS) {
    // iOS push'u sadece ana ekrana eklenmiş uygulamada açar (16.4+)
    const v = ua.match(/OS (\d+)_(\d+)/);
    const ver = v ? Number(v[1]) + Number(v[2]) / 100 : 99;
    if (ver < 16.04) return 'ios-old';
    if (!isStandalone()) return 'ios-home';
  }
  if (!hasApi) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  return 'ok';
}

function keyBytes(b64u) {
  const pad = '='.repeat((4 - (b64u.length % 4)) % 4);
  const bin = atob((b64u + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export function deviceName() {
  const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Tarayıcı';
  if (/iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'iPad';
  if (/iPhone|iPod/.test(ua)) return 'iPhone';
  if (/Android/.test(ua)) return `Android · ${browser}`;
  if (/Mac OS X/.test(ua)) return `Mac · ${browser}`;
  if (/Windows/.test(ua)) return `Windows · ${browser}`;
  if (/Linux/.test(ua)) return `Linux · ${browser}`;
  return browser;
}

async function registration() {
  return navigator.serviceWorker.ready;
}

export async function currentSubscription() {
  if (pushSupport() !== 'ok') return null;
  try { return await (await registration()).pushManager.getSubscription(); } catch { return null; }
}

async function save(sub) {
  const j = sub.toJSON();
  const { data, error } = await supabase.rpc('push_subscribe', {
    p_endpoint: j.endpoint, p_p256dh: j.keys?.p256dh, p_auth: j.keys?.auth, p_device: deviceName(),
  });
  if (error) throw error;
  if (data !== 'ok') throw new Error(data || 'bilinmeyen');
}

/** Butona basınca: izin iste, abone ol, sunucuya kaydet */
export async function enablePush() {
  const s = pushSupport();
  if (s !== 'ok') throw new Error(s);
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('denied');
  const reg = await registration();
  let sub = await reg.pushManager.getSubscription();
  const want = keyBytes(PUSH.vapidPublicKey);
  // farklı anahtarla açılmış eski abonelik varsa yenile
  if (sub?.options?.applicationServerKey) {
    const have = new Uint8Array(sub.options.applicationServerKey);
    if (have.length !== want.length || have.some((b, i) => b !== want[i])) { await sub.unsubscribe(); sub = null; }
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: want });
  await save(sub);
  return sub;
}

/** Uygulama açılışında: izin zaten verilmişse aboneliği tazele (adres değişmiş olabilir). İzin İSTEMEZ. */
export async function syncPush() {
  try {
    if (pushSupport() !== 'ok' || Notification.permission !== 'granted') return;
    const reg = await registration();
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUSH.vapidPublicKey) });
    await save(sub);
  } catch { /* sessizce geç; panelden tekrar açılabilir */ }
}

export async function listDevices() {
  const { data, error } = await supabase.from('push_subscriptions')
    .select('id, endpoint, device_name, last_seen_at').order('last_seen_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function removeDevice(device) {
  const mine = await currentSubscription();
  if (mine && mine.endpoint === device.endpoint) { try { await mine.unsubscribe(); } catch { /* yine de sil */ } }
  const { error } = await supabase.from('push_subscriptions').delete().eq('id', device.id);
  if (error) throw error;
}

export async function getPrefs() {
  const { data, error } = await supabase.from('push_prefs').select('event, enabled');
  if (error) throw error;
  const out = Object.fromEntries(PUSH.events.map((e) => [e, true]));
  for (const r of data) out[r.event] = r.enabled;
  return out;
}

export async function setPref(event, enabled) {
  const { data, error } = await supabase.rpc('push_set_pref', { p_event: event, p_enabled: enabled });
  if (error) throw error;
  if (data !== 'ok') throw new Error(data);
}

export async function sendTest() {
  const { data, error } = await supabase.rpc('push_test');
  if (error) throw error;
  if (data !== 'ok') throw new Error(data);
}

/** Ana ekran ikonundaki rozet (destekleyen cihazlarda) */
export function setAppBadge(n) {
  try {
    if (n > 0) navigator.setAppBadge?.(n)?.catch?.(() => {});
    else navigator.clearAppBadge?.()?.catch?.(() => {});
  } catch { /* desteklenmiyor */ }
}

/** Bildirime dokunulunca gelen hedef: ?ac=sohbet&t=grup | ?ac=gorevler | ?ac=suclar */
export function parseTarget(url) {
  try {
    const u = new URL(url, location.origin);
    if (u.origin !== location.origin) return null;
    const ac = u.searchParams.get('ac');
    if (ac === 'sohbet') {
      const t = u.searchParams.get('t') || 'grup';
      if (t === 'grup' || /^dm:[0-9a-f-]{36}:[0-9a-f-]{36}$/.test(t)) return { type: 'sohbet', thread: t };
      return { type: 'sohbet', thread: null };
    }
    if (ac === 'gorevler' || ac === 'suclar' || ac === 'yarislar') return { type: ac };
    return null;
  } catch { return null; }
}

/** Bildirimden açılan ekranları dinle (açılış adresi + çalışan uygulamaya gelen mesaj) */
export function onOpenTarget(fn) {
  const first = parseTarget(location.href);
  if (first) {
    const u = new URL(location.href);
    u.searchParams.delete('ac'); u.searchParams.delete('t');
    history.replaceState(null, '', u.pathname + u.search + u.hash);
    setTimeout(() => fn(first), 400);
  }
  const handler = (e) => {
    if (e.data?.type !== 'open-url') return;
    const t = parseTarget(e.data.url);
    if (t) fn(t);
  };
  navigator.serviceWorker?.addEventListener('message', handler);
  return () => navigator.serviceWorker?.removeEventListener('message', handler);
}
