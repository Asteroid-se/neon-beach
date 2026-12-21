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
