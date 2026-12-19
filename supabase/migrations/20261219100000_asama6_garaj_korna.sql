-- DURUM: henüz veritabanına UYGULANMADI (onay ekranında reddedildi, kullanıcı kararı bekleniyor).
-- Aşama 6: garaj (araba tasarımı) ve kişisel kornalar.
-- Yazma işlemleri sadece RPC ile (private, security definer, sabit search_path); istemciye güvenilmez.
-- Seçenek listeleri src/config/garage.js ile aynı olmalı (birini değiştirirsen ötekini de).

-- ---------- Araba tasarımı ----------
create table public.car_designs (
  member_id  uuid primary key references public.profiles (id) on delete cascade,
  design     jsonb not null check (jsonb_typeof(design) = 'object' and octet_length(design::text) <= 2048),
  updated_at timestamptz not null default now()
);
alter table public.car_designs enable row level security;
create policy "uyeler araba tasarimlarini gorur" on public.car_designs
  for select to authenticated using ((select private.is_member()));
revoke insert, update, delete on public.car_designs from anon, authenticated;

create or replace function private.garage_save(p_design jsonb)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me    uuid := (select auth.uid());
  v_body  text;
  v_glow  text;
  v_wheel text;
  v_spoil text;
  v_horn  text;
  v_plate text;
  v_out   jsonb;
begin
  if v_me is null or not private.is_member() then
    return jsonb_build_object('hata', 'yetkisiz');
  end if;
  if p_design is null or jsonb_typeof(p_design) <> 'object' or octet_length(p_design::text) > 2048
     or exists (select 1 from jsonb_object_keys(p_design) k
                 where k not in ('v', 'body', 'glow', 'wheel', 'spoiler', 'plate', 'horn')) then
    return jsonb_build_object('hata', 'tasarim_gecersiz');
  end if;
  -- tipler: metin olmayan değer gelirse ->> yine metin verir, o yüzden önce tipe bak
  if jsonb_typeof(p_design -> 'body') is distinct from 'string'
     or (p_design ? 'glow' and jsonb_typeof(p_design -> 'glow') not in ('string', 'null'))
     or jsonb_typeof(p_design -> 'wheel') is distinct from 'string'
     or jsonb_typeof(p_design -> 'spoiler') is distinct from 'string'
     or jsonb_typeof(p_design -> 'horn') is distinct from 'string'
     or jsonb_typeof(p_design -> 'plate') is distinct from 'string' then
    return jsonb_build_object('hata', 'tasarim_gecersiz');
  end if;
  v_body  := p_design ->> 'body';
  v_glow  := p_design ->> 'glow';
  v_wheel := p_design ->> 'wheel';
  v_spoil := p_design ->> 'spoiler';
  v_horn  := p_design ->> 'horn';
  v_plate := upper(btrim(regexp_replace(p_design ->> 'plate', '\s+', ' ', 'g')));
  if v_body !~ '^#[0-9a-fA-F]{6}$'
     or (v_glow is not null and v_glow !~ '^#[0-9a-fA-F]{6}$')
     or v_wheel not in ('klasik', 'yildiz', 'tel', 'disk')
     or v_spoil not in ('yok', 'kucuk', 'kanat', 'gt')
     or v_horn not in ('kendi', 'klasik', 'kamyon', 'kaz', 'disko', 'gemi') then
    return jsonb_build_object('hata', 'tasarim_gecersiz');
  end if;
  if char_length(v_plate) not between 1 and 9 or v_plate !~ '^[A-Z0-9ÇĞİÖŞÜ -]+$' then
    return jsonb_build_object('hata', 'plaka_gecersiz');
  end if;
  -- küfür filtresi maskelediyse plaka uygunsuz (plakada *** olmaz)
  if private.clean_text(v_plate) is distinct from v_plate
     or private.clean_text(lower(v_plate)) is distinct from lower(v_plate) then
    return jsonb_build_object('hata', 'plaka_uygunsuz');
  end if;
  v_out := jsonb_build_object('v', 1, 'body', lower(v_body), 'glow', lower(v_glow), 'wheel', v_wheel,
                              'spoiler', v_spoil, 'plate', v_plate, 'horn', v_horn);
  insert into public.car_designs (member_id, design, updated_at) values (v_me, v_out, now())
  on conflict (member_id) do update set design = excluded.design, updated_at = now();
  -- profil rengi = araba rengi (işaretler, sohbet, mini harita aynı rengi kullanmaya devam etsin)
  update public.profiles set color = lower(v_body) where id = v_me and color is distinct from lower(v_body);
  return jsonb_build_object('ok', true, 'design', v_out);
end;
$$;
revoke all on function private.garage_save(jsonb) from public, anon;
grant execute on function private.garage_save(jsonb) to authenticated;

create or replace function public.garage_save(p_design jsonb)
returns jsonb
language sql security invoker
set search_path = ''
as $$ select private.garage_save(p_design); $$;
revoke all on function public.garage_save(jsonb) from public, anon;
grant execute on function public.garage_save(jsonb) to authenticated;

-- ---------- Kişisel korna ----------
create table public.horns (
  member_id   uuid primary key references public.profiles (id) on delete cascade,
  path        text not null check (char_length(path) <= 120),
  mime        text not null check (mime in ('audio/mp4', 'audio/aac', 'audio/webm', 'audio/ogg')),
  duration_ms int not null check (duration_ms between 200 and 2600),
  updated_at  timestamptz not null default now()
);
alter table public.horns enable row level security;
create policy "uyeler kornalari gorur" on public.horns
  for select to authenticated using ((select private.is_member()));
revoke insert, update, delete on public.horns from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kornalar', 'kornalar', false, 204800, array['audio/mp4', 'audio/aac', 'audio/webm', 'audio/ogg'])
on conflict (id) do nothing;

create policy "kornalar okuma" on storage.objects
  for select to authenticated using (bucket_id = 'kornalar' and (select private.is_member()));
create policy "kornalar yukleme" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'kornalar' and (select private.is_member())
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "kornalar silme" on storage.objects
  for delete to authenticated
  using (bucket_id = 'kornalar' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Yüklenen dosyayı kornan olarak kaydet: yol senin klasörün, dosya gerçekten var, süre ≤ 2,6 sn
create or replace function private.horn_save(p_path text, p_mime text, p_duration_ms int)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me   uuid := (select auth.uid());
  v_old  text;
  v_size bigint;
begin
  if v_me is null or not private.is_member() then
    return jsonb_build_object('hata', 'yetkisiz');
  end if;
  if p_path is null or p_path !~ ('^' || v_me::text || '/[0-9]{10,16}\.(m4a|aac|webm|ogg)$')
     or p_mime not in ('audio/mp4', 'audio/aac', 'audio/webm', 'audio/ogg')
     or p_duration_ms is null or p_duration_ms not between 200 and 2600 then
    return jsonb_build_object('hata', 'korna_gecersiz');
  end if;
  select (metadata ->> 'size')::bigint into v_size
    from storage.objects where bucket_id = 'kornalar' and name = p_path;
  if not found or v_size is null or v_size > 204800 then
    return jsonb_build_object('hata', 'korna_gecersiz');
  end if;
  select path into v_old from public.horns where member_id = v_me;
  insert into public.horns (member_id, path, mime, duration_ms, updated_at)
  values (v_me, p_path, p_mime, p_duration_ms, now())
  on conflict (member_id) do update
    set path = excluded.path, mime = excluded.mime, duration_ms = excluded.duration_ms, updated_at = now();
  -- eski dosyanın yolu istemciye döner, o siler (storage API ile)
  return jsonb_build_object('ok', true, 'eski', case when v_old is distinct from p_path then v_old end);
end;
$$;
revoke all on function private.horn_save(text, text, int) from public, anon;
grant execute on function private.horn_save(text, text, int) to authenticated;

create or replace function public.horn_save(p_path text, p_mime text, p_duration_ms int)
returns jsonb
language sql security invoker
set search_path = ''
as $$ select private.horn_save(p_path, p_mime, p_duration_ms); $$;
revoke all on function public.horn_save(text, text, int) from public, anon;
grant execute on function public.horn_save(text, text, int) to authenticated;

create or replace function private.horn_delete()
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me  uuid := (select auth.uid());
  v_old text;
begin
  if v_me is null or not private.is_member() then
    return jsonb_build_object('hata', 'yetkisiz');
  end if;
  delete from public.horns where member_id = v_me returning path into v_old;
  return jsonb_build_object('ok', true, 'eski', v_old);
end;
$$;
revoke all on function private.horn_delete() from public, anon;
grant execute on function private.horn_delete() to authenticated;

create or replace function public.horn_delete()
returns jsonb
language sql security invoker
set search_path = ''
as $$ select private.horn_delete(); $$;
revoke all on function public.horn_delete() from public, anon;
grant execute on function public.horn_delete() to authenticated;

-- Tasarım ve korna değişince herkesin şehrinde canlı güncellensin
alter publication supabase_realtime add table public.car_designs, public.horns;
