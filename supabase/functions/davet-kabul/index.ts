// davet-kabul: Davet linkiyle gelen kişiyi kaydeder.
// 1) Token geçerli mi diye bakar (deneme sınırı IP başına)
// 2) E-postası onaylanmış bir hesap açar (onay e-postası gerekmez)
// 3) Daveti tek seferde tüketir ve profili oluşturur; başarısızsa hesabı geri siler.
// Gizli anahtar sadece bu fonksiyonun ortamında durur (SUPABASE_SECRET_KEYS).
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ hata: 'yontem' }, 405);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ hata: 'gecersiz_istek' }, 400);
  }

  const token = String(body.token ?? '');
  const email = String(body.email ?? '').trim().toLowerCase();
  const password = String(body.password ?? '');
  const name = String(body.name ?? '').trim().slice(0, 32);

  if (!/^[0-9a-f]{64}$/.test(token)) return json({ hata: 'gecersiz_davet' }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return json({ hata: 'gecersiz_eposta' }, 400);
  }
  if (password.length < 8 || password.length > 72) return json({ hata: 'zayif_sifre' }, 400);

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'bilinmiyor';
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, secretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1) Davet kontrolü (tüketmez)
  const { data: check, error: checkErr } = await admin.rpc('check_invite_service', {
    p_token: token,
    p_rate_key: ip,
  });
  if (checkErr) return json({ hata: 'sunucu' }, 500);
  if (check?.durum !== 'ok') {
    return json({ hata: check?.durum ?? 'gecersiz_davet' }, check?.durum === 'cok_fazla_deneme' ? 429 : 400);
  }

  // 2) Onaylı hesap aç
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (createErr || !created?.user) {
    const msg = (createErr?.message ?? '').toLowerCase();
    if (msg.includes('already') || (createErr as { code?: string })?.code === 'email_exists') {
      return json({ hata: 'eposta_kayitli' }, 409);
    }
    if (msg.includes('password')) return json({ hata: 'zayif_sifre' }, 400);
    return json({ hata: 'sunucu' }, 500);
  }

  // 3) Daveti uygula (atomik). Olmazsa hesabı geri al.
  const { data: status, error: claimErr } = await admin.rpc('claim_invite_service', {
    p_token: token,
    p_user: created.user.id,
    p_display_name: name || check.isim,
  });
  if (claimErr || status !== 'ok') {
    await admin.auth.admin.deleteUser(created.user.id);
    return json({ hata: claimErr ? 'sunucu' : status }, 400);
  }

  return json({ ok: true });
});
