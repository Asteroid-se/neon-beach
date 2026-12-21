// Safehouse tasarımı yazma (sunucu doğrular; burada sadece çağrılır).
import { supabase } from '../lib/supabase.js';
import { state } from '../lib/state.js';
import { city, reload } from '../city/data.js';

/** Kaydet. Dönen: sunucunun temizlediği tasarım ve tabela (küfür maskesi, büyük harf). */
export async function saveHouse(design, signText, signColor) {
  const { data, error } = await supabase.rpc('safehouse_save', { p_design: design, p_sign_text: signText, p_sign_color: signColor });
  if (error) throw error;
  if (!data?.ok) throw new Error(data?.hata || 'bilinmeyen');
  // yerel durumu hemen güncelle (Realtime birazdan zaten gelir)
  const row = city.safehouses.find((s) => s.member_id === state.user.id);
  if (row) Object.assign(row, { design: data.design, sign_text: data.sign_text, sign_color: data.sign_color, building_color: data.design.renk.ana });
  reload('safehouses').catch(() => {});
  return data;
}

/** Bu haftaki beğeni durumu: { hafta, sayi, begendim } */
export async function likeStatus(owner) {
  const { data, error } = await supabase.rpc('house_like_status', { p_owner: owner });
  if (error) throw error;
  return data || { sayi: 0, begendim: false };
}

/** Beğen (on = true) ya da geri al; sunucu haftada bir sayar, kendi evini kabul etmez */
export async function setLike(owner, on) {
  const { data, error } = await supabase.rpc('house_like', { p_owner: owner, p_on: on });
  if (error) throw error;
  if (!data?.ok) throw new Error(data?.hata || 'bilinmeyen');
  return data;
}

/** Kupa rafı: { yaris, drift, ev } (sunucuda mevcut veriden sayılır) */
export async function trophiesOf(member) {
  const { data, error } = await supabase.rpc('house_trophies', { p_member: member });
  if (error) throw error;
  return data || { yaris: 0, drift: 0, ev: 0 };
}
