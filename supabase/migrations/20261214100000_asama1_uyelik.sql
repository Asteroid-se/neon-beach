-- ============================================================
-- AŞAMA 1: Üyelik, davetler, yönetici işlemleri, açılış görselleri
-- ============================================================
-- Mantık: Bir kişi "gruba üye" sayılırsa public.profiles'ta satırı vardır.
-- Bu satır SADECE geçerli bir davetle oluşur. Bütün okuma izinleri
-- private.is_member() kontrolüne bağlıdır; davetsiz hesap hiçbir şey görmez.

-- ---------- Özel şema (API'ye kapalı) ----------
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

-- ---------- Profiller ----------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 32),
  color        text not null default '#ff3cac' check (color ~ '^#[0-9a-fA-F]{6}$'),
  role         text not null default 'member' check (role in ('admin', 'member')),
  avatar_path  text check (avatar_path is null or char_length(avatar_path) <= 200),
  created_at   timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- ---------- Yardımcı fonksiyonlar (RLS içinde kullanılır) ----------
create or replace function private.is_member()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()));
$$;

create or replace function private.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

revoke all on function private.is_member() from public, anon;
revoke all on function private.is_admin()  from public, anon;
grant execute on function private.is_member() to authenticated, service_role;
grant execute on function private.is_admin()  to authenticated, service_role;

-- profiles izinleri: herkes (üye) okur, sadece kendi adını/rengini/avatarını değiştirir.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, color, avatar_path) on public.profiles to authenticated;

create policy "uyeler profilleri gorur" on public.profiles
  for select to authenticated
  using ((select private.is_member()));

create policy "kendi profilini duzenler" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) and (select private.is_member()))
  with check (id = (select auth.uid()));

-- ---------- Davetler (tamamen özel şemada; istemci doğrudan erişemez) ----------
create table private.invites (
  id          uuid primary key default gen_random_uuid(),
  token_hash  text not null unique,          -- sha256(token) hex; token'ın kendisi saklanmaz
  name        text not null check (char_length(btrim(name)) between 1 and 32),
  role        text not null default 'member' check (role in ('admin', 'member')),
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '7 days',
  used_by     uuid references auth.users (id) on delete set null,
  used_at     timestamptz,
  revoked_at  timestamptz
);
alter table private.invites enable row level security;  -- politika yok = kimse okuyamaz
revoke all on private.invites from public, anon, authenticated;

create table private.invite_attempts (
  id         bigint generated always as identity primary key,
  rate_key   text not null,
  created_at timestamptz not null default now()
);
create index invite_attempts_key_time on private.invite_attempts (rate_key, created_at desc);
alter table private.invite_attempts enable row level security;
revoke all on private.invite_attempts from public, anon, authenticated;

-- Token -> hash
create or replace function private.hash_token(p_token text)
returns text
language sql immutable
set search_path = ''
as $$
  select encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex');
$$;

-- Deneme sınırı: aynı anahtarla 15 dakikada en fazla 8 deneme.
-- ÖNEMLİ: Hata fırlatmıyoruz, true/false dönüyoruz. Hata fırlatılsaydı
-- işlem geri alınır ve deneme kaydı da silinirdi (sınır işe yaramazdı).
create or replace function private.rate_limit(p_key text)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
begin
  delete from private.invite_attempts where created_at < now() - interval '1 day';
  if (select count(*) from private.invite_attempts
      where rate_key = p_key and created_at > now() - interval '15 minutes') >= 8 then
    return false;
  end if;
  insert into private.invite_attempts (rate_key) values (p_key);
  return true;
end;
$$;

-- Yeni üyeye neon renk ver (sıradaki)
create or replace function private.next_color()
returns text
language sql stable
set search_path = ''
as $$
  select (array['#ff3cac','#2de2e6','#f9c80e','#7b2ff7','#ff6c11','#3df58b','#ff4365','#00b3ff'])
         [1 + ((select count(*) from public.profiles)::int % 8)];
$$;

-- Davet kullanımı (çekirdek). Dönüş: 'ok' | 'zaten_uye' | 'gecersiz_davet' | 'giris_gerekli'
create or replace function private.claim_core(p_token text, p_user uuid, p_display_name text)
returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  v_inv private.invites%rowtype;
  v_name text;
begin
  if p_user is null then
    return 'giris_gerekli';
  end if;
  if exists (select 1 from public.profiles where id = p_user) then
    return 'zaten_uye';
  end if;

  update private.invites
     set used_by = p_user, used_at = now()
   where token_hash = private.hash_token(p_token)
     and used_at is null and revoked_at is null and expires_at > now()
  returning * into v_inv;

  if not found then
    return 'gecersiz_davet';
  end if;

  v_name := left(btrim(coalesce(nullif(btrim(p_display_name), ''), v_inv.name)), 32);

  insert into public.profiles (id, display_name, role, color)
  values (p_user, v_name, v_inv.role, private.next_color());
  return 'ok';
end;
$$;

revoke all on function private.hash_token(text) from public, anon, authenticated;
revoke all on function private.rate_limit(text) from public, anon, authenticated;
revoke all on function private.next_color() from public, anon, authenticated;
revoke all on function private.claim_core(text, uuid, text) from public, anon, authenticated;

-- ---------- Dışarıya açık RPC'ler ----------

-- (1) Giriş yapmış ama üye olmayan kişi, elindeki davet linkiyle gruba katılır.
create or replace function public.claim_invite(p_token text)
returns text
language plpgsql security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return 'giris_gerekli';
  end if;
  if not private.rate_limit('uid:' || (select auth.uid())::text) then
    return 'cok_fazla_deneme';
  end if;
  return private.claim_core(p_token, (select auth.uid()), null);
end;
$$;
revoke all on function public.claim_invite(text) from public, anon;
grant execute on function public.claim_invite(text) to authenticated;

-- (2) Edge Function'ın kullandığı: davet geçerli mi? (tüketmez) — sadece service_role
-- Dönüş: {"durum": "ok", "isim": "..."} veya {"durum": "<hata_kodu>"}
create or replace function public.check_invite_service(p_token text, p_rate_key text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  if not private.rate_limit('ip:' || left(coalesce(p_rate_key, 'bilinmiyor'), 64)) then
    return jsonb_build_object('durum', 'cok_fazla_deneme');
  end if;
  select name into v_name from private.invites
   where token_hash = private.hash_token(p_token)
     and used_at is null and revoked_at is null and expires_at > now();
  if v_name is null then
    return jsonb_build_object('durum', 'gecersiz_davet');
  end if;
  return jsonb_build_object('durum', 'ok', 'isim', v_name);
end;
$$;
revoke all on function public.check_invite_service(text, text) from public, anon, authenticated;
grant execute on function public.check_invite_service(text, text) to service_role;

-- (3) Edge Function'ın kullandığı: yeni oluşturulan kullanıcıya daveti uygula — sadece service_role
create or replace function public.claim_invite_service(p_token text, p_user uuid, p_display_name text)
returns text
language plpgsql security definer
set search_path = ''
as $$
begin
  return private.claim_core(p_token, p_user, p_display_name);
end;
$$;
revoke all on function public.claim_invite_service(text, uuid, text) from public, anon, authenticated;
grant execute on function public.claim_invite_service(text, uuid, text) to service_role;

-- (4) Yönetici: davet oluştur. Token sadece bir kez döner; veritabanında hash'i kalır.
create or replace function public.create_invite(p_name text)
returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  v_token text;
begin
  if not private.is_admin() then
    raise exception 'yetkisiz' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 1 and 32 then
    raise exception 'gecersiz_isim' using errcode = 'P0001';
  end if;
  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into private.invites (token_hash, name, created_by)
  values (private.hash_token(v_token), btrim(p_name), (select auth.uid()));
  return v_token;
end;
$$;
revoke all on function public.create_invite(text) from public, anon;
grant execute on function public.create_invite(text) to authenticated;

-- (5) Yönetici: bekleyen davetler
create or replace function public.list_invites()
returns table (id uuid, name text, created_at timestamptz, expires_at timestamptz)
language plpgsql security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'yetkisiz' using errcode = '42501';
  end if;
  return query
    select i.id, i.name, i.created_at, i.expires_at
      from private.invites i
     where i.used_at is null and i.revoked_at is null and i.expires_at > now()
     order by i.created_at desc;
end;
$$;
revoke all on function public.list_invites() from public, anon;
grant execute on function public.list_invites() to authenticated;

-- (6) Yönetici: daveti iptal et
create or replace function public.revoke_invite(p_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'yetkisiz' using errcode = '42501';
  end if;
  update private.invites set revoked_at = now()
   where id = p_id and used_at is null and revoked_at is null;
end;
$$;
revoke all on function public.revoke_invite(uuid) from public, anon;
grant execute on function public.revoke_invite(uuid) to authenticated;

-- (7) Yönetici: rol değiştir (son yöneticiyi düşüremezsin)
create or replace function public.admin_set_role(p_user uuid, p_role text)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'yetkisiz' using errcode = '42501';
  end if;
  if p_role not in ('admin', 'member') then
    raise exception 'gecersiz_rol' using errcode = 'P0001';
  end if;
  if p_role = 'member'
     and (select role from public.profiles where id = p_user) = 'admin'
     and (select count(*) from public.profiles where role = 'admin') <= 1 then
    raise exception 'son_yonetici' using errcode = 'P0001';
  end if;
  update public.profiles set role = p_role where id = p_user;
end;
$$;
revoke all on function public.admin_set_role(uuid, text) from public, anon;
grant execute on function public.admin_set_role(uuid, text) to authenticated;

-- (8) Yönetici: üyeyi gruptan çıkar (hesabı tamamen silinir, oturumları da)
create or replace function public.admin_remove_member(p_user uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'yetkisiz' using errcode = '42501';
  end if;
  if p_user = (select auth.uid()) then
    raise exception 'kendini_cikaramazsin' using errcode = 'P0001';
  end if;
  delete from auth.sessions where user_id = p_user;
  delete from auth.users where id = p_user;   -- profiles ON DELETE CASCADE
end;
$$;
revoke all on function public.admin_remove_member(uuid) from public, anon;
grant execute on function public.admin_remove_member(uuid) to authenticated;

-- ---------- Açılış ekranı görselleri ----------
create table public.splash_images (
  id           uuid primary key default gen_random_uuid(),
  storage_path text not null unique check (char_length(storage_path) <= 200),
  member_id    uuid references public.profiles (id) on delete set null,
  caption      text check (caption is null or char_length(caption) <= 80),
  focus_x      real not null default 0.5 check (focus_x between 0 and 1),
  focus_y      real not null default 0.5 check (focus_y between 0 and 1),
  created_by   uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now()
);
create index splash_images_member on public.splash_images (member_id);
create index splash_images_created_by on public.splash_images (created_by);
alter table public.splash_images enable row level security;
revoke all on public.splash_images from anon, authenticated;
grant select, insert, delete on public.splash_images to authenticated;
grant update (member_id, caption, focus_x, focus_y) on public.splash_images to authenticated;

create policy "uyeler acilis gorsellerini gorur" on public.splash_images
  for select to authenticated using ((select private.is_member()));
create policy "yonetici gorsel ekler" on public.splash_images
  for insert to authenticated with check ((select private.is_admin()));
create policy "yonetici gorsel duzenler" on public.splash_images
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "yonetici gorsel siler" on public.splash_images
  for delete to authenticated using ((select private.is_admin()));

-- ---------- Storage: private bucket'lar ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', false, 1048576,  array['image/webp', 'image/jpeg', 'image/png']),
  ('splash',  'splash',  false, 4194304,  array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

-- avatars: üyeler görür; herkes sadece kendi klasörüne (uid/) yazar/siler
create policy "avatars okuma" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (select private.is_member()));
create policy "avatars yukleme" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (select private.is_member())
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars silme" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- splash: üyeler görür; sadece yönetici yükler/siler
create policy "splash okuma" on storage.objects
  for select to authenticated
  using (bucket_id = 'splash' and (select private.is_member()));
create policy "splash yukleme" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'splash' and (select private.is_admin()));
create policy "splash silme" on storage.objects
  for delete to authenticated
  using (bucket_id = 'splash' and (select private.is_admin()));
