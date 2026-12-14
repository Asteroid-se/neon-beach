// Supabase istemcisi. Sadece proje adresi ve publishable (anon) anahtar kullanılır.
// Bu iki değer tarayıcıda görünse de güvenlidir: veriyi RLS kuralları korur.
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  throw new Error('VITE_SUPABASE_URL ve VITE_SUPABASE_ANON_KEY tanımlı değil (.env dosyasına bak).');
}

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});
