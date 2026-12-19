// Çevrimiçi üyeler: Realtime presence (kim burada) + broadcast (konum, ~5/sn).
// Kanal "private": sadece üyeler dinleyip yazabilir (RLS: realtime.messages).
// Korna: aynı kanalda 'korna' yayını { id, x, z } — gönderen tarafta 1,5 sn sınırı.
import { supabase } from '../lib/supabase.js';
import { HORN } from '../config/audio.js';

const SEND_HZ = 5;
const DELAY = 0.25; // saniye: bu kadar geriden oynat → yumuşak hareket

export function createMultiplayer({ user, profile, onPresence = () => {}, onStatus = () => {}, onHorn = () => {} }) {
  const others = new Map(); // id → { samples: [{t,x,z,h,s}], name, color }
  let lastSent = 0;
  let lastPayload = '';
  let status = 'baglaniyor';

  const channel = supabase.channel('sehir:canli', {
    config: { private: true, presence: { key: user.id }, broadcast: { self: false, ack: false } },
  });

  channel.on('broadcast', { event: 'pos' }, ({ payload }) => {
    if (!payload || payload.id === user.id || typeof payload.x !== 'number') return;
    let o = others.get(payload.id);
    if (!o) { o = { samples: [] }; others.set(payload.id, o); }
    const now = performance.now() / 1000;
    o.samples.push({ t: now, x: payload.x, z: payload.z, h: payload.h, s: payload.s || 0 });
    if (o.samples.length > 12) o.samples.shift();
    o.lastSeen = now;
  });

  channel.on('broadcast', { event: 'korna' }, ({ payload }) => {
    if (!payload || payload.id === user.id || typeof payload.x !== 'number' || typeof payload.z !== 'number') return;
    if (!channel.presenceState()[payload.id]) return; // şehirde (presence'ta) olmayan birinden gelmez
    onHorn({ id: payload.id, x: payload.x, z: payload.z });
  });

  const presenceList = () => {
    const st = channel.presenceState();
    const list = [];
    for (const [id, metas] of Object.entries(st)) {
      const m = metas[0] || {};
      list.push({ id, name: String(m.name || '').slice(0, 32), color: /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#ffffff' });
    }
    return list;
  };
  channel.on('presence', { event: 'sync' }, () => {
    const list = presenceList();
    const ids = new Set(list.map((p) => p.id));
    for (const id of others.keys()) if (!ids.has(id)) others.delete(id);
    for (const p of list) {
      if (p.id === user.id) continue;
      const o = others.get(p.id) || { samples: [] };
      o.name = p.name; o.color = p.color;
      others.set(p.id, o);
    }
    onPresence(list);
  });

  channel.subscribe(async (s) => {
    status = s === 'SUBSCRIBED' ? 'bagli' : s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' ? 'hata' : status;
    onStatus(status);
    if (s === 'SUBSCRIBED') {
      await channel.track({ name: profile.display_name, color: profile.color, at: Date.now() });
    }
  });

  /** Kendi konumunu gönder (kısıtlı sıklıkta) */
  function send(t, car) {
    if (status !== 'bagli' || t - lastSent < 1 / SEND_HZ) return;
    const payload = {
      id: user.id,
      x: Math.round(car.x * 10) / 10,
      z: Math.round(car.z * 10) / 10,
      h: Math.round(car.heading * 100) / 100,
      s: Math.round(car.speed),
    };
    const key = `${payload.x},${payload.z},${payload.h}`;
    // durağansa saniyede bir gönder (yeni gelenler görsün)
    if (key === lastPayload && t - lastSent < 1) return;
    lastPayload = key;
    lastSent = t;
    channel.send({ type: 'broadcast', event: 'pos', payload });
  }

  let lastHorn = 0;
  /** Korna çal: yakındaki arkadaşlara yayınla. Dönen: gönderildi mi (spam sınırı) */
  function sendHorn(car) {
    const now = performance.now();
    if (now - lastHorn < HORN.cooldownMs) return false;
    lastHorn = now;
    if (status === 'bagli') {
      channel.send({ type: 'broadcast', event: 'korna', payload: { id: user.id, x: Math.round(car.x), z: Math.round(car.z) } });
    }
    return true;
  }

  /** Garajda renk değişince listede yeni renk görünsün */
  function retrack(p) {
    if (status === 'bagli') channel.track({ name: p.display_name, color: p.color, at: Date.now() }).catch(() => {});
  }

  /** Her üye için gecikmeli ara değer (interpolasyon) */
  function sample(id) {
    const o = others.get(id);
    if (!o || !o.samples.length) return null;
    const rt = performance.now() / 1000 - DELAY;
    const S = o.samples;
    if (rt <= S[0].t) return S[0];
    for (let i = S.length - 1; i >= 0; i--) {
      if (S[i].t <= rt) {
        const a = S[i], b = S[i + 1];
        if (!b) return a;
        const k = (rt - a.t) / (b.t - a.t || 1);
        let dh = b.h - a.h;
        dh = Math.atan2(Math.sin(dh), Math.cos(dh));
        return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, h: a.h + dh * k, s: b.s };
      }
    }
    return S[S.length - 1];
  }

  return {
    others, send, sample, sendHorn, retrack,
    get status() { return status; },
    destroy() { supabase.removeChannel(channel); others.clear(); },
  };
}
