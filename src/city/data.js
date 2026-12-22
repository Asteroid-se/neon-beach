// Şehir verileri: Supabase'den yüklenir, değişince (Realtime) yeniden çekilir.
import { supabase } from '../lib/supabase.js';
import { state, setState } from '../lib/state.js';
import { istanbulWeekStart } from '../lib/time.js';

const listeners = new Set();
export const city = {
  safehouses: [],
  crimes: [],
  votes: [],
  missions: [],
  missionMembers: [],
  billboards: [],
  radios: [],
  designs: [],   // garaj: { member_id, design }
  horns: [],     // kişisel kornalar: { member_id, path, mime, duration_ms, updated_at }
  houseOfWeek: null, // son Haftanın Evi: { week_start, member_id, likes, crown_until }
  aura: [],      // { member_id, balance, week_earned }
  loaded: false,
};

function emit(kind) { listeners.forEach((fn) => fn(kind)); }
export function onCityData(fn) { listeners.add(fn); return () => listeners.delete(fn); }

const check = ({ data, error }) => { if (error) throw error; return data; };

const loaders = {
  async profiles() {
    const members = check(await supabase.from('profiles').select('id, display_name, color, role, avatar_path, created_at').order('created_at'));
    setState({ members });
  },
  async safehouses() {
    city.safehouses = check(await supabase.from('safehouses').select('*'));
  },
  async crimes() {
    city.crimes = check(await supabase.from('crimes').select('*').eq('week_start', istanbulWeekStart()).order('created_at', { ascending: false }));
  },
  async crime_votes() {
    const ids = city.crimes.map((c) => c.id);
    city.votes = ids.length ? check(await supabase.from('crime_votes').select('*').in('crime_id', ids)) : [];
  },
  async missions() {
    const since = new Date(Date.now() - 12 * 3600 * 1000).toISOString();
    city.missions = check(await supabase.from('missions').select('*').gte('starts_at', since).order('starts_at').limit(50));
  },
  async mission_members() {
    const ids = city.missions.map((m) => m.id);
    city.missionMembers = ids.length ? check(await supabase.from('mission_members').select('*').in('mission_id', ids)) : [];
  },
  async billboards() {
    city.billboards = check(await supabase.from('billboards').select('*').order('created_at', { ascending: false }).limit(30));
  },
  async radio_stations() {
    city.radios = check(await supabase.from('radio_stations').select('*'));
  },
  async car_designs() {
    city.designs = check(await supabase.from('car_designs').select('member_id, design'));
  },
  async horns() {
    city.horns = check(await supabase.from('horns').select('member_id, path, mime, duration_ms, updated_at'));
  },
  async house_of_week() {
    const rows = check(await supabase.from('house_of_week').select('week_start, member_id, likes, crown_until').order('week_start', { ascending: false }).limit(1));
    city.houseOfWeek = rows[0] || null;
  },
  async aura_events() {
    city.aura = check(await supabase.from('aura_balances').select('member_id, balance, week_earned'));
  },
  // yarışlar kendi panelinde yüklenir; burada sadece "değişti" haberi yayılır
  async races() {},
  async race_entries() {},
};

// Bir tablo değişince ilgili bağımlılar da yenilensin
const DEPENDS = { crimes: ['crime_votes'], missions: ['mission_members'] };
const KIND = { aura_events: 'aura', crime_votes: 'crimes', mission_members: 'missions', radio_stations: 'radios', profiles: 'members', car_designs: 'designs' };

export async function reload(table) {
  await loaders[table]();
  for (const dep of DEPENDS[table] || []) await loaders[dep]();
  emit(KIND[table] || table);
}

export async function loadCityData(onProgress = () => {}) {
  const order = ['profiles', 'safehouses', 'crimes', 'crime_votes', 'missions', 'mission_members', 'billboards', 'radio_stations', 'car_designs', 'horns', 'house_of_week', 'aura_events'];
  let i = 0;
  // Bağımsız olanlar paralel, bağımlılar sırayla
  await Promise.all([
    loaders.profiles().then(() => onProgress(++i / order.length)),
    loaders.safehouses().then(() => onProgress(++i / order.length)),
    loaders.crimes().then(() => loaders.crime_votes()).then(() => { i += 2; onProgress(i / order.length); }),
    loaders.missions().then(() => loaders.mission_members()).then(() => { i += 2; onProgress(i / order.length); }),
    loaders.billboards().then(() => onProgress(++i / order.length)),
    loaders.radio_stations().then(() => onProgress(++i / order.length)),
    loaders.car_designs().then(() => onProgress(++i / order.length)),
    loaders.horns().then(() => onProgress(++i / order.length)),
    loaders.house_of_week().then(() => onProgress(++i / order.length)),
    loaders.aura_events().then(() => onProgress(++i / order.length)),
  ]);
  city.loaded = true;
  emit('all');
}

let channel = null;
const auraRowListeners = new Set();
/** Deftere yeni satır düştüğünde (herkesinki) — örn. "+300 aura" bildirimi için */
export function onAuraRow(fn) { auraRowListeners.add(fn); return () => auraRowListeners.delete(fn); }
const timers = {};
export function subscribeCityData() {
  if (channel) return;
  channel = supabase.channel('sehir-veri');
  for (const table of Object.keys(loaders)) {
    channel.on('postgres_changes', { event: '*', schema: 'public', table }, (payload) => {
      if (table === 'aura_events' && payload.new?.id) auraRowListeners.forEach((fn) => fn(payload.new));
      clearTimeout(timers[table]);
      timers[table] = setTimeout(() => reload(table).catch(() => {}), 250);
    });
  }
  channel.subscribe();
}

export function unsubscribeCityData() {
  if (channel) supabase.removeChannel(channel);
  channel = null;
}

// ---------- Hesaplananlar ----------
export function memberById(id) { return state.members.find((m) => m.id === id); }
export function designRow(memberId) { return city.designs.find((d) => d.member_id === memberId)?.design ?? null; }
export function hornOf(memberId) { return city.horns.find((h) => h.member_id === memberId) ?? null; }
export function safehouseOf(memberId) { return city.safehouses.find((s) => s.member_id === memberId); }
/** Tacı hâlâ süren Haftanın Evi sahibi (yoksa null) */
export function crownedMember() {
  const h = city.houseOfWeek;
  return h && new Date(h.crown_until).getTime() > Date.now() ? h.member_id : null;
}

/** Bu hafta onaylanmış suçların toplamı (en fazla 5 yıldız) */
export function wantedStars(memberId) {
  const sum = city.crimes.filter((c) => c.accused === memberId && c.status === 'approved').reduce((a, c) => a + c.stars, 0);
  return Math.min(5, sum);
}

export function votesFor(crimeId) {
  const v = city.votes.filter((x) => x.crime_id === crimeId);
  return { yes: v.filter((x) => x.approve).length, no: v.filter((x) => !x.approve).length, mine: v.find((x) => x.voter === state.user?.id) };
}

export function missionParticipants(missionId) {
  return city.missionMembers.filter((m) => m.mission_id === missionId).map((m) => m.member_id);
}

// ---------- Yazma işlemleri ----------
export async function updateSafehouse(patch) {
  check(await supabase.from('safehouses').update(patch).eq('member_id', state.user.id).select());
  await reload('safehouses');
}
export async function proposeCrime({ accused, description, stars }) {
  check(await supabase.from('crimes').insert({ accused, description, stars }));
  await reload('crimes');
}
export async function voteCrime(crimeId, approve) {
  check(await supabase.from('crime_votes').insert({ crime_id: crimeId, approve }));
  await reload('crimes');
}
export async function withdrawCrime(crimeId) {
  check(await supabase.from('crimes').delete().eq('id', crimeId));
  await reload('crimes');
}
export async function createMission(row) {
  check(await supabase.from('missions').insert(row));
  await reload('missions');
}
export async function deleteMission(id) {
  check(await supabase.from('missions').delete().eq('id', id));
  await reload('missions');
}
export async function joinMission(id) {
  check(await supabase.from('mission_members').insert({ mission_id: id }));
  await reload('mission_members');
}
export async function leaveMission(id) {
  check(await supabase.from('mission_members').delete().eq('mission_id', id).eq('member_id', state.user.id));
  await reload('mission_members');
}
export async function addBillboard(row) {
  check(await supabase.from('billboards').insert(row));
  await reload('billboards');
}
export async function deleteBillboard(id) {
  check(await supabase.from('billboards').delete().eq('id', id));
  await reload('billboards');
}
export async function saveRadio(row) {
  const mine = city.radios.find((r) => r.member_id === state.user.id);
  if (mine) check(await supabase.from('radio_stations').update(row).eq('member_id', state.user.id));
  else check(await supabase.from('radio_stations').insert(row));
  await reload('radio_stations');
}
export async function deleteRadio() {
  check(await supabase.from('radio_stations').delete().eq('member_id', state.user.id));
  await reload('radio_stations');
}

// ---------- Aura ----------
export function auraOf(memberId) {
  return city.aura.find((a) => a.member_id === memberId) ?? { member_id: memberId, balance: 0, week_earned: 0 };
}
/** Bu haftanın sıralaması: kazanılana göre, sonra isme göre */
export function auraBoard() {
  const name = (id) => memberById(id)?.display_name || '';
  return state.members
    .map((m) => auraOf(m.id))
    .sort((a, b) => b.week_earned - a.week_earned || name(a.member_id).localeCompare(name(b.member_id), 'tr'));
}
/** Haftanın aura birincisi (bu hafta hiç kazanan yoksa ya da eşitlik varsa null) */
export function auraLeader() {
  const [a, b] = auraBoard();
  if (!a || a.week_earned <= 0 || (b && b.week_earned === a.week_earned)) return null;
  return a.member_id;
}
