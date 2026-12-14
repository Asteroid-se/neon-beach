// Veritabanı ile konuşan fonksiyonlar (tek yerde dursun diye).
import { supabase } from './supabase.js';
import { ERRORS } from '../content.js';

/** Sunucu hatalarını Türkçe mesaja çevir */
export function errorText(err) {
  if (!err) return ERRORS.bilinmeyen;
  if (err.userMessage) return err.userMessage;
  const msg = typeof err === 'string' ? err : err.message || err.hata || '';
  if (ERRORS[msg]) return ERRORS[msg];
  for (const key of Object.keys(ERRORS)) if (msg.includes(key)) return ERRORS[key];
  if (/fetch|network|Failed to fetch|NetworkError/i.test(msg)) return ERRORS.ag;
  return ERRORS.bilinmeyen;
}

function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

export async function getMyProfile(userId) {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function listMembers() {
  return unwrap(await supabase.from('profiles').select('*').order('created_at'));
}

export async function updateMyProfile(userId, patch) {
  return unwrap(await supabase.from('profiles').update(patch).eq('id', userId).select().single());
}

/** Davet linkiyle yeni hesap aç (Edge Function) */
export async function signUpWithInvite({ token, email, password, name }) {
  const { data, error } = await supabase.functions.invoke('davet-kabul', {
    body: { token, email, password, name },
  });
  if (error) {
    // Edge Function 4xx döndüğünde gövdeyi oku
    let code = 'bilinmeyen';
    try {
      const body = await error.context?.json?.();
      code = body?.hata || code;
    } catch { /* gövde yok */ }
    throw new Error(code);
  }
  return data;
}

/** Giriş yapmış ama üye olmayan kişi daveti kullanır */
export async function claimInvite(token) {
  const status = unwrap(await supabase.rpc('claim_invite', { p_token: token }));
  if (status !== 'ok') throw new Error(status);
}

export async function createInvite(name) {
  return unwrap(await supabase.rpc('create_invite', { p_name: name }));
}
export async function listInvites() {
  return unwrap(await supabase.rpc('list_invites'));
}
export async function revokeInvite(id) {
  return unwrap(await supabase.rpc('revoke_invite', { p_id: id }));
}
export async function setRole(userId, role) {
  return unwrap(await supabase.rpc('admin_set_role', { p_user: userId, p_role: role }));
}
export async function removeMember(userId) {
  return unwrap(await supabase.rpc('admin_remove_member', { p_user: userId }));
}

export async function listSplashImages() {
  return unwrap(await supabase.from('splash_images').select('*').order('created_at', { ascending: false }));
}
export async function addSplashImage(row) {
  return unwrap(await supabase.from('splash_images').insert(row).select().single());
}
export async function updateSplashImage(id, patch) {
  return unwrap(await supabase.from('splash_images').update(patch).eq('id', id).select().single());
}
export async function deleteSplashImage(id) {
  return unwrap(await supabase.from('splash_images').delete().eq('id', id));
}

/** Davet linkinden token'ı çıkar (tam link ya da sadece kod) */
export function extractToken(text) {
  const m = String(text || '').match(/[0-9a-f]{64}/i);
  return m ? m[0].toLowerCase() : null;
}

export function inviteLink(token) {
  return `${location.origin}/#davet=${token}`;
}
