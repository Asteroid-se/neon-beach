// Yarış ve drift veritabanı çağrıları. Yazma işlemlerinin hepsi sunucuda doğrulanan RPC'ler.
import { supabase } from '../lib/supabase.js';
import { istanbulWeekStart } from '../lib/time.js';

const check = ({ data, error }) => { if (error) throw error; return data; };
/** RPC: {hata: 'kod'} dönerse Error fırlatır (mesajı ERRORS'tan çevrilir) */
async function rpc(name, args) {
  const res = check(await supabase.rpc(name, args));
  if (res && res.hata) { const e = new Error(res.hata); e.code = res.hata; throw e; }
  return res;
}

export const startSession = (track, race = null) => rpc('race_session_start', { p_track: track, p_race: race });
export const submitLap = (session, ghost) => rpc('race_submit_lap', { p_session: session, p_ghost: ghost });
export const createRace = (track, endsAt) => rpc('race_create', { p_track: track, p_ends_at: endsAt });
export const joinRace = (race, wish) => rpc('race_join', { p_race: race, p_wish: wish });
export const submitDrift = (score, ms) => rpc('drift_submit', { p_score: score, p_duration_ms: ms });

/** Serbest mod rekorları (hayaletsiz): pist → [{member_id,total_ms,penalty_ms}] süreye göre */
export async function freeBoards() {
  const rows = check(await supabase.from('race_laps').select('track_id, member_id, total_ms, penalty_ms, created_at')
    .is('race_id', null).order('total_ms').limit(200));
  const out = {};
  for (const r of rows) (out[r.track_id] ||= []).push(r);
  return out;
}

/** Hayalet: kendi rekorum ya da grubun en iyisi */
export async function loadGhost(track, { memberId = null } = {}) {
  let q = supabase.from('race_laps').select('member_id, total_ms, ghost').eq('track_id', track).is('race_id', null);
  if (memberId) q = q.eq('member_id', memberId);
  const rows = check(await q.order('total_ms').limit(1));
  return rows[0] || null;
}

export async function racesOverview() {
  const [open, done] = await Promise.all([
    supabase.from('races').select('*').eq('status', 'acik').order('ends_at'),
    supabase.from('races').select('*').eq('status', 'bitti').order('finished_at', { ascending: false }).limit(5),
  ]);
  const openRows = check(open), doneRows = check(done);
  const ids = openRows.map((r) => r.id);
  let entries = [], laps = [];
  if (ids.length) {
    [entries, laps] = await Promise.all([
      supabase.from('race_entries').select('race_id, member_id, wish, created_at').in('race_id', ids).order('created_at').then(check),
      supabase.from('race_laps').select('race_id, member_id, total_ms, penalty_ms').in('race_id', ids).order('total_ms').then(check),
    ]);
  }
  return { open: openRows, done: doneRows, entries, laps };
}

export async function latestFinishedRace() {
  const rows = check(await supabase.from('races').select('*').eq('status', 'bitti').not('winner_id', 'is', null)
    .order('finished_at', { ascending: false }).limit(1));
  return rows[0] || null;
}

export async function driftBoard() {
  return check(await supabase.from('drift_scores').select('member_id, best, best_ms')
    .eq('week_start', istanbulWeekStart()).order('best', { ascending: false }).limit(10));
}
