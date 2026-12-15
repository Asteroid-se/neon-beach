// Çağrı cihazı verileri: mesajlar, tepkiler, okundu bilgisi, "yazıyor...".
// Canlılık: tablo değişiklikleri (Realtime postgres_changes, RLS'e uyar) +
// "yazıyor" için private broadcast kanalları.
import { supabase } from '../lib/supabase.js';
import { state } from '../lib/state.js';
import { upload, remove } from '../lib/storage.js';
import { resizeImage } from '../lib/image.js';
import { CHAT } from '../config/chat.js';

const listeners = new Set();
const emit = (type, detail) => listeners.forEach((fn) => fn(type, detail));
export function onChat(fn) { listeners.add(fn); return () => listeners.delete(fn); }

const check = ({ data, error }) => { if (error) throw error; return data; };
const me = () => state.user?.id;

/** Sohbet anahtarı: 'grup' ya da 'dm:<küçük id>:<büyük id>' (sunucuyla aynı kural) */
export function dmKey(otherId) {
  const [a, b] = [me(), otherId].sort();
  return `dm:${a}:${b}`;
}
export function otherOf(key) {
  if (key === 'grup') return null;
  const [, a, b] = key.split(':');
  return a === me() ? b : a;
}

export const chat = {
  threads: new Map(),   // key → { messages: [], hasMore, loaded }
  unread: new Map(),    // key → sayı
  lastAt: new Map(),    // key → ISO
  reads: new Map(),     // key → Map(memberId → ISO)
  reactions: new Map(), // messageId → [{member_id, emoji}]
  active: null,         // açık ve görünen sohbet
  typing: new Map(),    // key → Map(memberId → zaman)
};

export function totalUnread() {
  let n = 0;
  for (const v of chat.unread.values()) n += v;
  return n;
}

// ---------- Yükleme ----------
async function loadUnread() {
  const rows = check(await supabase.rpc('chat_unread'));
  chat.unread.clear();
  for (const r of rows || []) {
    chat.unread.set(r.thread_key, r.unread);
    chat.lastAt.set(r.thread_key, r.last_at);
  }
}

async function loadReads() {
  const rows = check(await supabase.from('chat_reads').select('*'));
  chat.reads.clear();
  for (const r of rows || []) setRead(r);
}
function setRead(r) {
  if (!chat.reads.has(r.thread_key)) chat.reads.set(r.thread_key, new Map());
  chat.reads.get(r.thread_key).set(r.member_id, r.last_read_at);
}

async function loadReactions(ids) {
  if (!ids.length) return;
  const rows = check(await supabase.from('message_reactions').select('message_id, member_id, emoji').in('message_id', ids));
  for (const id of ids) chat.reactions.set(id, []);
  for (const r of rows || []) chat.reactions.get(r.message_id)?.push(r);
}

export async function loadThread(key, { older = false } = {}) {
  let t = chat.threads.get(key);
  if (!t) { t = { messages: [], hasMore: true, loaded: false }; chat.threads.set(key, t); }
  if (t.loaded && !older) return t;
  let q = supabase.from('messages').select('*').eq('thread_key', key).order('created_at', { ascending: false }).limit(CHAT.pageSize);
  if (older && t.messages.length) q = q.lt('created_at', t.messages[0].created_at);
  const rows = check(await q).reverse();
  t.hasMore = rows.length === CHAT.pageSize;
  t.messages = older ? [...rows, ...t.messages] : rows;
  t.loaded = true;
  await loadReactions(rows.map((m) => m.id));
  // yanıtlanan ama sayfada olmayan mesajları da getir (alıntı için)
  const missing = [...new Set(rows.map((m) => m.reply_to).filter((id) => id && !findMessage(id)))];
  if (missing.length) {
    const extra = check(await supabase.from('messages').select('*').in('id', missing));
    t.extra = [...(t.extra || []), ...extra];
  }
  return t;
}

export function findMessage(id) {
  for (const t of chat.threads.values()) {
    const m = t.messages.find((x) => x.id === id) || t.extra?.find((x) => x.id === id);
    if (m) return m;
  }
  return null;
}

// ---------- Canlı ----------
let dataChannel = null;
const typingChannels = new Map(); // key → channel
let lastTypingSent = 0;

export async function startChat() {
  if (dataChannel) return;
  await Promise.all([loadUnread(), loadReads()]).catch((e) => console.warn('sohbet', e));
  emit('unread');
  dataChannel = supabase.channel('cagri-veri')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, ({ new: m }) => onInsert(m))
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, ({ new: m }) => onUpdate(m))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'message_reactions' }, (p) => onReaction(p))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_reads' }, ({ new: r }) => {
      if (r?.thread_key) { setRead(r); emit('reads', r.thread_key); }
    })
    .subscribe((s) => {
      // bağlantı kopup gelince kaçanları topla
      if (s === 'SUBSCRIBED' && startedOnce) resync();
      if (s === 'SUBSCRIBED') startedOnce = true;
    });
  // Grup "yazıyor" kanalı hep açık (listede de gösterilir)
  typingChannel('grup');
  // uygulama arka plandan dönünce tazele
  document.addEventListener('visibilitychange', () => { if (!document.hidden) resync(); });
}
let startedOnce = false;

async function resync() {
  await loadUnread().catch(() => {});
  for (const [key, t] of chat.threads) {
    if (!t.loaded) continue;
    t.loaded = false;
    await loadThread(key).catch(() => {});
    emit('thread', key);
  }
  if (chat.active) markRead(chat.active);
  emit('unread');
}

function onInsert(m) {
  const t = chat.threads.get(m.thread_key);
  if (t?.loaded && !t.messages.some((x) => x.id === m.id)) {
    t.messages.push(m);
    chat.reactions.set(m.id, []);
  }
  chat.lastAt.set(m.thread_key, m.created_at);
  const mine = m.sender === me();
  // yazan kişi artık yazmıyor
  chat.typing.get(m.thread_key)?.delete(m.sender);
  if (!mine) {
    if (chat.active === m.thread_key && !document.hidden) markRead(m.thread_key);
    else {
      chat.unread.set(m.thread_key, (chat.unread.get(m.thread_key) || 0) + 1);
      emit('incoming', m);
    }
  }
  emit('message', m);
  emit('unread');
}

function onUpdate(m) {
  for (const t of chat.threads.values()) {
    const i = t.messages.findIndex((x) => x.id === m.id);
    if (i >= 0) t.messages[i] = m;
    const j = t.extra?.findIndex((x) => x.id === m.id) ?? -1;
    if (j >= 0) t.extra[j] = m;
  }
  if (m.deleted_at) chat.reactions.set(m.id, []);
  emit('message', m);
}

let reactionTimer = null;
const pendingReactionIds = new Set();
function onReaction(p) {
  // silmelerde sadece anahtar gelir; ilgili mesajın tepkilerini yeniden çek
  const id = p.new?.message_id || p.old?.message_id;
  if (!id || !findMessage(id)) return;
  pendingReactionIds.add(id);
  clearTimeout(reactionTimer);
  reactionTimer = setTimeout(async () => {
    const ids = [...pendingReactionIds];
    pendingReactionIds.clear();
    await loadReactions(ids).catch(() => {});
    ids.forEach((x) => emit('reactions', x));
  }, 150);
}

// ---------- "Yazıyor..." ----------
function typingChannel(key) {
  if (typingChannels.has(key)) return typingChannels.get(key);
  const ch = supabase.channel(`sohbet:${key}`, { config: { private: true, broadcast: { self: false } } });
  ch.on('broadcast', { event: 'yaziyor' }, ({ payload }) => {
    if (!payload?.id || payload.id === me()) return;
    if (!chat.typing.has(key)) chat.typing.set(key, new Map());
    chat.typing.get(key).set(payload.id, Date.now());
    emit('typing', key);
    setTimeout(() => emit('typing', key), CHAT.typingShowFor * 1000 + 50);
  });
  ch.subscribe();
  typingChannels.set(key, ch);
  return ch;
}

export function openTypingChannel(key) { typingChannel(key); }

export function sendTyping(key) {
  const now = Date.now();
  if (now - lastTypingSent < CHAT.typingEvery * 1000) return;
  lastTypingSent = now;
  typingChannel(key).send({ type: 'broadcast', event: 'yaziyor', payload: { id: me() } });
}

export function typingNames(key) {
  const m = chat.typing.get(key);
  if (!m) return [];
  const cutoff = Date.now() - CHAT.typingShowFor * 1000;
  const out = [];
  for (const [id, at] of m) {
    if (at < cutoff) { m.delete(id); continue; }
    const p = state.members.find((x) => x.id === id);
    if (p) out.push(p.display_name);
  }
  return out;
}

// ---------- Yazma işlemleri ----------
export async function sendMessage(key, { body, file, replyTo }) {
  const text = (body || '').trim().slice(0, CHAT.maxLength);
  let imagePath = null;
  if (file) {
    const img = await resizeImage(file, { maxSize: CHAT.photoMaxSize, quality: CHAT.photoQuality });
    imagePath = `${me()}/${crypto.randomUUID()}.${img.ext}`;
    await upload('chat', imagePath, img.blob);
  }
  if (!text && !imagePath) return null;
  const row = { recipient: otherOf(key), body: text || null, image_path: imagePath, reply_to: replyTo || null };
  try {
    const m = check(await supabase.from('messages').insert(row).select().single());
    onInsert(m); // Realtime'dan önce göster (tekrar eklenmez)
    markRead(key);
    return m;
  } catch (e) {
    if (imagePath) remove('chat', [imagePath]).catch(() => {});
    throw e;
  }
}

export async function deleteMessage(id) {
  const res = check(await supabase.rpc('delete_message', { p_id: id }));
  if (res === 'bulunamadi') throw new Error('yetkisiz');
  if (res) remove('chat', [res]).catch(() => {});
}

export async function toggleReaction(messageId, emoji) {
  const list = chat.reactions.get(messageId) || [];
  const mine = list.find((r) => r.member_id === me() && r.emoji === emoji);
  if (mine) {
    check(await supabase.from('message_reactions').delete().eq('message_id', messageId).eq('member_id', me()).eq('emoji', emoji));
    chat.reactions.set(messageId, list.filter((r) => r !== mine));
  } else {
    check(await supabase.from('message_reactions').insert({ message_id: messageId, emoji }));
    chat.reactions.set(messageId, [...list, { message_id: messageId, member_id: me(), emoji }]);
  }
  emit('reactions', messageId);
}

let readTimers = {};
export function markRead(key) {
  chat.unread.set(key, 0);
  emit('unread');
  clearTimeout(readTimers[key]);
  readTimers[key] = setTimeout(() => {
    supabase.rpc('mark_read', { p_thread: key }).then(() => {}, () => {});
  }, 400);
}

export function setActive(key) {
  chat.active = key;
  if (key) { openTypingChannel(key); markRead(key); }
}

export function stopChat() {
  if (dataChannel) supabase.removeChannel(dataChannel);
  for (const ch of typingChannels.values()) supabase.removeChannel(ch);
  typingChannels.clear();
  dataChannel = null;
}
