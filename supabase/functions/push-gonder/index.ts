// push-gonder: Bildirim kuyruğunu (private.push_outbox) boşaltır.
// Veritabanı tetikleyicileri yeni olayda bu fonksiyonu boş bir istekle dürter;
// fonksiyon gönderilecekleri kendisi okur, o yüzden dışarıdan çağrılması zararsızdır.
// VAPID gizli anahtarı sadece bu fonksiyonun gizli ayarındadır (VAPID_PRIVATE_KEY).
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import { importVapidKey, sendPush, b64uEncode } from './webpush.js';
import METIN from './metinler.js';

// Açık anahtar gizli değildir; istemcide de aynısı var (src/config/push.js)
const VAPID_PUBLIC = 'BC7u-Z0Kbn9-efbtv97ACs19zuIurDsciZzQ0KsmZRkZdQRTrBsPlLhmoK6z-5kZcLolxAoF_hG8mvkaq0b1-Y4';
const VAPID_SUBJECT = 'https://neon-sahil-eight.vercel.app';

function secretKey(): string {
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (keys) {
    try {
      const parsed = JSON.parse(keys);
      if (parsed.default) return parsed.default;
    } catch { /* yoksa eski anahtara düş */ }
  }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const pick = (list: string[] | string) => (Array.isArray(list) ? list[Math.floor(Math.random() * list.length)] : list);
const fill = (tpl: string, data: Record<string, unknown>) =>
  tpl.replace(/\{(\w+)\}/g, (_, k) => (data[k] === undefined || data[k] === null ? '' : String(data[k])));

const zamanFmt = new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'Europe/Istanbul', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
});

type Row = { id: number; member_id: string; event: string; data: Record<string, unknown>; tag: string | null; url: string | null; badge: number; subs: { id: string; endpoint: string; p256dh: string; auth: string }[] };

function compose(row: Row): { title: string; body: string } {
  const d = row.data || {};
  if (row.event === 'mesaj') {
    const m = METIN.mesaj;
    const title = fill(d.sistem ? m.sistemBaslik : d.ozel ? m.ozelBaslik : m.grupBaslik, d);
    const text = String(d.metin || '').trim();
    return { title, body: text || (d.foto ? pick(m.foto) : '…') };
  }
  if (row.event === 'gorev') {
    const data = { ...d, zaman: d.zaman ? zamanFmt.format(new Date(String(d.zaman))) : '' };
    return { title: fill(pick(METIN.gorev.baslik), data), body: fill(pick(METIN.gorev.govde), data) };
  }
  if (row.event === 'suc') {
    return { title: pick(METIN.suc.baslik), body: fill(pick(METIN.suc.govde), d) };
  }
  if (row.event === 'yaris') {
    const set = (METIN.yaris as Record<string, { baslik: string[]; govde: string[] }>)[String(d.tur)] ?? METIN.yaris.acildi;
    const data = { ...d, zaman: d.zaman ? zamanFmt.format(new Date(String(d.zaman))) : '' };
    return { title: fill(pick(set.baslik), data), body: fill(pick(set.govde), data) };
  }
  if (row.event === 'ev') {
    const set = d.tur === 'sen' ? METIN.ev.sen : METIN.ev.herkes;
    return { title: fill(pick(set.baslik), d), body: fill(pick(set.govde), d) };
  }
  if (row.event === 'test') {
    return { title: pick(METIN.test.baslik), body: pick(METIN.test.govde) };
  }
  return { title: 'Neon Sahil', body: '📟' };
}

// Push servisinde aynı etiketli bekleyen bildirimler birleşsin (Topic: en fazla 32 karakter)
async function topicOf(tag: string | null) {
  if (!tag) return undefined;
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tag));
  return b64uEncode(h).slice(0, 32);
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ hata: 'yontem' }, 405);
  const priv = Deno.env.get('VAPID_PRIVATE_KEY');
  if (!priv) return json({ hata: 'vapid_yok' }, 500);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, secretKey(), { auth: { persistSession: false } });
  const vapid = { key: await importVapidKey(VAPID_PUBLIC, priv), publicKey: VAPID_PUBLIC, subject: VAPID_SUBJECT };

  let sentTotal = 0, deadTotal = 0, retryTotal = 0;
  for (let round = 0; round < 5; round++) {
    const { data: rows, error } = await admin.rpc('push_claim', { p_limit: 50 });
    if (error) return json({ hata: 'kuyruk', kod: error.code }, 500);
    if (!rows?.length) break;

    const sent: number[] = [], retry: number[] = [], dead: string[] = [];
    await Promise.all((rows as Row[]).map(async (row) => {
      const { title, body } = compose(row);
      const payload = { title, body, tag: row.tag, url: row.url || '/', badge: row.badge, event: row.event };
      const topic = await topicOf(row.tag);
      let ok = 0, transient = 0;
      await Promise.all(row.subs.map(async (sub) => {
        try {
          const { status } = await sendPush(sub, payload, {
            vapid, ttl: row.event === 'test' ? 600 : 86400, urgency: row.event === 'mesaj' ? 'high' : 'normal', topic,
          });
          if (status >= 200 && status < 300) ok++;
          else if (status === 404 || status === 410) dead.push(sub.id);
          else if (status === 429 || status >= 500) transient++;
          else console.log('push reddedildi', status, new URL(sub.endpoint).host);
        } catch (e) {
          transient++;
          console.log('push hatası', new URL(sub.endpoint).host, String(e).slice(0, 120));
        }
      }));
      if (ok || !transient) sent.push(row.id); else retry.push(row.id);
    }));

    const fin = await admin.rpc('push_finish', { p_sent: sent, p_retry: retry, p_dead: dead });
    if (fin.error) return json({ hata: 'sonuc', kod: fin.error.code }, 500);
    sentTotal += sent.length; deadTotal += dead.length; retryTotal += retry.length;
    if (rows.length < 50) break;
  }
  return json({ gonderilen: sentTotal, silinen_cihaz: deadTotal, tekrar: retryTotal });
});
