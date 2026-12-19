// Garaj ve korna yazma işlemleri (sunucu doğrular; burada sadece çağrılır).
import { supabase } from '../lib/supabase.js';
import { state, setState } from '../lib/state.js';
import { upload, remove } from '../lib/storage.js';
import { city, reload } from '../city/data.js';

const fail = (code) => { throw new Error(code); };

/** Tasarımı kaydet. Dönen: sunucunun temizlediği tasarım (plaka büyük harf vb.) */
export async function saveDesign(design) {
  const { data, error } = await supabase.rpc('garage_save', { p_design: design });
  if (error) throw error;
  if (!data?.ok) fail(data?.hata || 'bilinmeyen');
  // yerel durumu hemen güncelle (Realtime birazdan zaten gelir)
  const i = city.designs.findIndex((d) => d.member_id === state.user.id);
  const row = { member_id: state.user.id, design: data.design };
  if (i >= 0) city.designs[i] = row; else city.designs.push(row);
  const color = data.design.body;
  setState({
    profile: { ...state.profile, color },
    members: state.members.map((m) => (m.id === state.user.id ? { ...m, color } : m)),
  });
  reload('car_designs').catch(() => {});
  return data.design;
}

const EXT = { 'audio/mp4': 'm4a', 'audio/aac': 'aac', 'audio/webm': 'webm', 'audio/ogg': 'ogg' };
/** Kayıt biçimini sunucunun tanıdığı yalın türe indir: "audio/webm;codecs=opus" → "audio/webm" */
export function baseMime(type) {
  const t = String(type || '').split(';')[0].trim().toLowerCase();
  if (t === 'audio/x-m4a' || t === 'audio/m4a') return 'audio/mp4';
  return EXT[t] ? t : null;
}

/** Kornayı yükle → kaydet → eskisini sil */
export async function saveHorn(blob, durationMs) {
  const mime = baseMime(blob.type);
  if (!mime) fail('korna_gecersiz');
  const path = `${state.user.id}/${Date.now()}.${EXT[mime]}`;
  await upload('kornalar', path, new Blob([blob], { type: mime }));
  const { data, error } = await supabase.rpc('horn_save', { p_path: path, p_mime: mime, p_duration_ms: Math.round(durationMs) });
  if (error || !data?.ok) {
    remove('kornalar', [path]).catch(() => {});
    if (error) throw error;
    fail(data?.hata || 'bilinmeyen');
  }
  if (data.eski && data.eski !== path) remove('kornalar', [data.eski]).catch(() => {});
  await reload('horns').catch(() => {});
  return path;
}

export async function deleteHorn() {
  const { data, error } = await supabase.rpc('horn_delete');
  if (error) throw error;
  if (!data?.ok) fail(data?.hata || 'bilinmeyen');
  if (data.eski) remove('kornalar', [data.eski]).catch(() => {});
  await reload('horns').catch(() => {});
}
