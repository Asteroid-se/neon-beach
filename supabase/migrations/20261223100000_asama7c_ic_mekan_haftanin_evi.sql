-- Aşama 7C: iç mekân, beğeniler, Haftanın Evi, kupa rafı.

-- ---------- İç mekân doğrulaması ----------
-- design.ic = [{t, x, z, r}] (foto ise + foto). Oda 8 × 6 m, 1 m hücre; x ∈ [0,8) sağa, z ∈ [0,6) öne.
-- Yer eşyaları (r 0..3, tekse en/boy yer değiştirir): kanepe 3×1, arcade 1×1, tv 1×1, kaset 2×1, bitki 1×1;
--   halı 3×2 yerde ayrı katman (sadece halılarla çakışamaz).
-- Duvar eşyaları: neon (3 m), foto (2 m). r = 0 → arka duvar (z = 0, x boyunca), r = 1 → sol duvar (x = 0, z boyunca).
-- En fazla 20 eşya, 2 neon, 6 foto (sadece kendi safehouse fotoğrafından).
-- Ölçüler src/config/safehouse.js → ROOM_ITEMS / ROOM ile aynı olmalı.
create or replace function private.safehouse_interior(p jsonb, p_photos text[])
returns jsonb
language plpgsql immutable
set search_path = ''
as $$
declare
  e jsonb;
  v_out jsonb := '[]'::jsonb;
  v_t text; v_x int; v_z int; v_r int; v_fw int; v_fd int; v_tmp int; v_len int;
  v_floor boolean[] := array_fill(false, array[48]);
  v_rug   boolean[] := array_fill(false, array[48]);
  v_back  boolean[] := array_fill(false, array[8]);
  v_left  boolean[] := array_fill(false, array[6]);
  v_neon int := 0; v_foto int := 0;
  i int; j int; k int;
begin
  if p is null or jsonb_typeof(p) <> 'array' or jsonb_array_length(p) > 20 then
    return null;
  end if;
  for e in select value from jsonb_array_elements(p) loop
    if jsonb_typeof(e) <> 'object' or jsonb_typeof(e -> 't') <> 'string' then return null; end if;
    v_t := e ->> 't';
    if v_t = 'foto' then
      if (select count(*) from jsonb_object_keys(e)) <> 5
         or exists (select 1 from jsonb_object_keys(e) kk where kk not in ('t', 'x', 'z', 'r', 'foto'))
         or jsonb_typeof(e -> 'foto') <> 'string'
         or not ((e ->> 'foto') = any (coalesce(p_photos, '{}'))) then
        return null;
      end if;
    elsif (select count(*) from jsonb_object_keys(e)) <> 4
       or exists (select 1 from jsonb_object_keys(e) kk where kk not in ('t', 'x', 'z', 'r')) then
      return null;
    end if;
    if not private.json_int_between(e -> 'x', 0, 7)
       or not private.json_int_between(e -> 'z', 0, 5)
       or not private.json_int_between(e -> 'r', 0, 3) then
      return null;
    end if;
    v_x := (e ->> 'x')::int; v_z := (e ->> 'z')::int; v_r := (e ->> 'r')::int;

    if v_t in ('neon', 'foto') then
      v_len := case v_t when 'neon' then 3 else 2 end;
      if v_t = 'neon' then v_neon := v_neon + 1; else v_foto := v_foto + 1; end if;
      if v_neon > 2 or v_foto > 6 then return null; end if;
      if v_r = 0 then
        if v_z <> 0 or v_x + v_len > 8 then return null; end if;
        for i in v_x .. v_x + v_len - 1 loop
          if v_back[i + 1] then return null; end if;
          v_back[i + 1] := true;
        end loop;
      elsif v_r = 1 then
        if v_x <> 0 or v_z + v_len > 6 then return null; end if;
        for j in v_z .. v_z + v_len - 1 loop
          if v_left[j + 1] then return null; end if;
          v_left[j + 1] := true;
        end loop;
      else
        return null;
      end if;
    else
      select w, d into v_fw, v_fd from (values
        ('kanepe', 3, 1), ('arcade', 1, 1), ('tv', 1, 1), ('kaset', 2, 1), ('bitki', 1, 1), ('hali', 3, 2)) f(id, w, d)
       where f.id = v_t;
      if v_fw is null then return null; end if;
      if v_r % 2 = 1 then v_tmp := v_fw; v_fw := v_fd; v_fd := v_tmp; end if;
      if v_x + v_fw > 8 or v_z + v_fd > 6 then return null; end if;
      for i in v_x .. v_x + v_fw - 1 loop
        for j in v_z .. v_z + v_fd - 1 loop
          k := i * 6 + j + 1;
          if v_t = 'hali' then
            if v_rug[k] then return null; end if;
            v_rug[k] := true;
          else
            if v_floor[k] then return null; end if;
            v_floor[k] := true;
          end if;
        end loop;
      end loop;
    end if;
    v_out := v_out || jsonb_build_array(
      case when v_t = 'foto'
        then jsonb_build_object('t', v_t, 'x', v_x, 'z', v_z, 'r', v_r, 'foto', e ->> 'foto')
        else jsonb_build_object('t', v_t, 'x', v_x, 'z', v_z, 'r', v_r) end);
  end loop;
  return v_out;
end;
$$;
revoke all on function private.safehouse_interior(jsonb, text[]) from public, anon, authenticated;

create or replace function private.safehouse_save(p_design jsonb, p_sign_text text, p_sign_color text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me   uuid := (select auth.uid());
  v_r    jsonb;
  v_n    jsonb;
  v_sign text;
  v_out  jsonb;
  v_b    jsonb;
  v_i    jsonb;
  v_photos text[];
begin
  if v_me is null or not private.is_member() then
    return jsonb_build_object('hata', 'yetkisiz');
  end if;
  if not exists (select 1 from public.safehouses where member_id = v_me) then
    return jsonb_build_object('hata', 'safehouse_yok');
  end if;
  if p_design is null or jsonb_typeof(p_design) <> 'object' or octet_length(p_design::text) > 16384
     or exists (select 1 from jsonb_object_keys(p_design) k
                 where k not in ('v', 'stil', 'kat', 'kaydir', 'cati', 'pencere', 'ekler', 'renk', 'neon', 'bahce', 'ic'))
     or (select count(*) from jsonb_object_keys(p_design)) <> 11 then
    return jsonb_build_object('hata', 'ev_gecersiz');
  end if;

  v_r := p_design -> 'renk';
  v_n := p_design -> 'neon';
  if not private.json_int_between(p_design -> 'v', 1, 1)
     or jsonb_typeof(p_design -> 'stil') <> 'string'
     or (p_design ->> 'stil') not in ('deco', 'motel', 'penthouse', 'kulube', 'loft', 'karavan')
     or not private.json_int_between(p_design -> 'kat', 1, 4)
     or not private.json_int_between(p_design -> 'kaydir', 0, 2)
     or jsonb_typeof(p_design -> 'cati') <> 'string'
     or (p_design ->> 'cati') not in ('teras', 'havuz', 'kubbe', 'egik', 'heli')
     or jsonb_typeof(p_design -> 'pencere') <> 'string'
     or (p_design ->> 'pencere') not in ('serit', 'yuvarlak', 'kemer', 'cam')
     or not private.json_text_set_ok(p_design -> 'ekler', array['balkon', 'sutun', 'garaj', 'merdiven', 'tente'], 5)
     -- renkler: tam olarak ana, ikinci, vurgu
     or jsonb_typeof(v_r) <> 'object'
     or (select count(*) from jsonb_object_keys(v_r)) <> 3
     or not (private.json_hex_ok(v_r -> 'ana') and private.json_hex_ok(v_r -> 'ikinci') and private.json_hex_ok(v_r -> 'vurgu'))
     -- neon: yer, renk, efekt
     or jsonb_typeof(v_n) <> 'object'
     or (select count(*) from jsonb_object_keys(v_n)) <> 3
     or not private.json_text_set_ok(v_n -> 'yer', array['cati', 'pencere', 'kose', 'kapi'], 4)
     or not private.json_hex_ok(v_n -> 'renk')
     or jsonb_typeof(v_n -> 'efekt') <> 'string'
     or (v_n ->> 'efekt') not in ('sabit', 'nabiz', 'yanip', 'gokkusagi')
     or jsonb_typeof(p_design -> 'ic') <> 'array' then
    return jsonb_build_object('hata', 'ev_gecersiz');
  end if;

  -- bahçe: stil doğrulandıktan sonra (evin ayak izi stile bağlı)
  select coalesce(photo_paths, '{}') into v_photos from public.safehouses where member_id = v_me;
  v_b := private.safehouse_garden(p_design -> 'bahce', p_design ->> 'stil', v_photos);
  if v_b is null then
    return jsonb_build_object('hata', 'bahce_gecersiz');
  end if;
  v_i := private.safehouse_interior(p_design -> 'ic', v_photos);
  if v_i is null then
    return jsonb_build_object('hata', 'ic_gecersiz');
  end if;

  -- tabela: en fazla 16 harf, büyük harf, küfür filtresinden geçer
  v_sign := upper(btrim(regexp_replace(coalesce(p_sign_text, ''), '\s+', ' ', 'g')));
  if char_length(v_sign) > 16 then
    return jsonb_build_object('hata', 'tabela_gecersiz');
  end if;
  v_sign := left(upper(private.clean_text(v_sign)), 16); -- *** maskesi uzatabilir
  if p_sign_color is null or p_sign_color !~ '^#[0-9a-fA-F]{6}$' then
    return jsonb_build_object('hata', 'ev_gecersiz');
  end if;

  -- istemcinin gönderdiğini değil, sunucunun kurduğunu kaydet (fazladan alan sızamaz)
  v_out := jsonb_build_object(
    'v', 1,
    'stil', p_design ->> 'stil',
    'kat', (p_design ->> 'kat')::int,
    'kaydir', (p_design ->> 'kaydir')::int,
    'cati', p_design ->> 'cati',
    'pencere', p_design ->> 'pencere',
    'ekler', p_design -> 'ekler',
    'renk', jsonb_build_object('ana', lower(v_r ->> 'ana'), 'ikinci', lower(v_r ->> 'ikinci'), 'vurgu', lower(v_r ->> 'vurgu')),
    'neon', jsonb_build_object('yer', v_n -> 'yer', 'renk', lower(v_n ->> 'renk'), 'efekt', v_n ->> 'efekt'),
    'bahce', v_b,
    'ic', v_i);

  update public.safehouses
     set design = v_out,
         building_color = lower(v_r ->> 'ana'),
         sign_text = v_sign,
         sign_color = lower(p_sign_color),
         updated_at = now()
   where member_id = v_me;
  return jsonb_build_object('ok', true, 'design', v_out, 'sign_text', v_sign, 'sign_color', lower(p_sign_color));
end;
$$;
revoke all on function private.safehouse_save(jsonb, text, text) from public, anon;
grant execute on function private.safehouse_save(jsonb, text, text) to authenticated;

create or replace function public.safehouse_save(p_design jsonb, p_sign_text text, p_sign_color text)
returns jsonb
language sql security invoker
set search_path = ''
as $$ select private.safehouse_save(p_design, p_sign_text, p_sign_color); $$;
revoke all on function public.safehouse_save(jsonb, text, text) from public, anon;
grant execute on function public.safehouse_save(jsonb, text, text) to authenticated;

-- ---------- Beğeniler: üye her eve haftada bir kez (kendi evine değil) ----------
create table public.house_likes (
  week_start  date not null default private.current_week(),
  house_owner uuid not null references public.profiles (id) on delete cascade,
  liker       uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (week_start, house_owner, liker),
  check (house_owner <> liker)
);
create index house_likes_liker on public.house_likes (liker);
create index house_likes_owner on public.house_likes (house_owner, week_start);
alter table public.house_likes enable row level security;
revoke all on public.house_likes from anon, authenticated;
grant select on public.house_likes to authenticated;
create policy "uyeler begenileri gorur" on public.house_likes
  for select to authenticated using ((select private.is_member()));

create or replace function private.house_like_status(p_owner uuid)
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'hafta', private.current_week(),
    'sayi', (select count(*) from public.house_likes where week_start = private.current_week() and house_owner = p_owner),
    'begendim', exists (select 1 from public.house_likes where week_start = private.current_week()
                         and house_owner = p_owner and liker = (select auth.uid())))
  where private.is_member();
$$;
revoke all on function private.house_like_status(uuid) from public, anon;
grant execute on function private.house_like_status(uuid) to authenticated;

create or replace function public.house_like_status(p_owner uuid)
returns jsonb
language sql security invoker
set search_path = ''
as $$ select private.house_like_status(p_owner); $$;
revoke all on function public.house_like_status(uuid) from public, anon;
grant execute on function public.house_like_status(uuid) to authenticated;

-- p_on: true → beğen, false → geri al
create or replace function private.house_like(p_owner uuid, p_on boolean)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null or not private.is_member() then
    return jsonb_build_object('hata', 'yetkisiz');
  end if;
  if p_owner is null or p_on is null or not exists (select 1 from public.safehouses where member_id = p_owner) then
    return jsonb_build_object('hata', 'safehouse_yok');
  end if;
  if p_owner = v_me then
    return jsonb_build_object('hata', 'kendi_evin');
  end if;
  if p_on then
    insert into public.house_likes (week_start, house_owner, liker)
    values (private.current_week(), p_owner, v_me)
    on conflict do nothing;
  else
    delete from public.house_likes
     where week_start = private.current_week() and house_owner = p_owner and liker = v_me;
  end if;
  return jsonb_build_object('ok', true) || private.house_like_status(p_owner);
end;
$$;
revoke all on function private.house_like(uuid, boolean) from public, anon;
grant execute on function private.house_like(uuid, boolean) to authenticated;

create or replace function public.house_like(p_owner uuid, p_on boolean)
returns jsonb
language sql security invoker
set search_path = ''
as $$ select private.house_like(p_owner, p_on); $$;
revoke all on function public.house_like(uuid, boolean) from public, anon;
grant execute on function public.house_like(uuid, boolean) to authenticated;

-- ---------- Haftanın Evi ----------
create table public.house_of_week (
  week_start  date primary key,
  member_id   uuid not null references public.profiles (id) on delete cascade,
  likes       int not null check (likes >= 1),
  crown_until timestamptz not null,
  created_at  timestamptz not null default now()
);
create index house_of_week_member on public.house_of_week (member_id);
alter table public.house_of_week enable row level security;
revoke all on public.house_of_week from anon, authenticated;
grant select on public.house_of_week to authenticated;
create policy "uyeler haftanin evini gorur" on public.house_of_week
  for select to authenticated using ((select private.is_member()));

-- Bildirim: yeni 'ev' olayı (kapatılabilir)
create or replace function private.push_toggle_events()
returns text[]
language sql immutable
set search_path = ''
as $$ select array['mesaj', 'gorev', 'suc', 'yaris', 'ev']::text[]; $$;

-- Geçen haftanın kazananı: en çok beğeni; eşitlikte o sayıya önce ulaşan (son beğenisi daha erken olan).
-- En az 1 beğeni yoksa kimse kazanmaz. Aynı hafta için ikinci kez çalışırsa hiçbir şey yapmaz.
-- Pazartesi 09:00 UTC = 12:00 Türkiye.
create or replace function private.house_of_week_pick()
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_week  date := private.current_week() - 7;
  v_win   uuid;
  v_n     int;
  v_name  text;
  v_id    uuid;
  v_sent  int := 0;
begin
  if exists (select 1 from public.house_of_week where week_start = v_week) then
    return jsonb_build_object('durum', 'zaten');
  end if;
  select l.house_owner, count(*) into v_win, v_n
    from public.house_likes l
    join public.safehouses s on s.member_id = l.house_owner
   where l.week_start = v_week
   group by l.house_owner
   order by count(*) desc, max(l.created_at) asc
   limit 1;
  if v_win is null then
    return jsonb_build_object('durum', 'begeni_yok');
  end if;
  insert into public.house_of_week (week_start, member_id, likes, crown_until)
  values (v_week, v_win, v_n, now() + interval '7 days');
  select display_name into v_name from public.profiles where id = v_win;
  perform private.post_system_message('haftanin_evi',
    format('👑 Haftanın Evi: %s! %s beğeniyle bir hafta boyunca taç onda.', coalesce(v_name, '?'), v_n),
    jsonb_build_object('member', v_win, 'likes', v_n, 'week', v_week));
  for v_id in select id from public.profiles loop
    v_sent := v_sent + private.push_enqueue(v_id, 'ev',
      jsonb_build_object('tur', case when v_id = v_win then 'sen' else 'herkes' end, 'isim', coalesce(v_name, '?'), 'begeni', v_n),
      'ev:' || v_week::text, '/', null);
  end loop;
  if v_sent > 0 then
    perform private.push_ping();
  end if;
  return jsonb_build_object('durum', 'secildi', 'uye', v_win, 'begeni', v_n);
end;
$$;
revoke all on function private.house_of_week_pick() from public, anon, authenticated;

select cron.schedule('haftanin-evi', '0 9 * * 1', 'select private.house_of_week_pick()');

-- Haftanın Evi sohbete düşer ama ayrıca 'mesaj' bildirimi atmaz (kendi 'ev' bildirimi var).
create or replace function private.push_on_message()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_name text;
  v_data jsonb;
  v_tag  text := 'sohbet:' || new.thread_key;
  v_url  text := '/?ac=sohbet&t=' || new.thread_key;
  v_n    int := 0;
  v_id   uuid;
begin
  if new.deleted_at is not null or (new.kind = 'system' and new.system_type in ('yaris_sonuc', 'drift_rekor', 'haftanin_evi')) then
    return null;
  end if;
  select display_name into v_name from public.profiles where id = new.sender;
  v_data := jsonb_build_object(
    'isim', coalesce(v_name, '📰'),
    'metin', left(coalesce(new.body, ''), 80),
    'foto', new.image_path is not null,
    'ozel', new.recipient is not null,
    'sistem', new.kind = 'system'
  );
  if new.recipient is not null then
    v_n := private.push_enqueue(new.recipient, 'mesaj', v_data, v_tag, v_url, interval '20 seconds');
  else
    for v_id in select id from public.profiles where id is distinct from new.sender loop
      v_n := v_n + private.push_enqueue(v_id, 'mesaj', v_data, v_tag, v_url, interval '20 seconds');
    end loop;
  end if;
  if v_n > 0 then
    perform private.push_ping();
  end if;
  return null;
end;
$$;

-- ---------- Kupa rafı: mevcut veriden sayılır ----------
-- yaris: kazanılan bahisli yarış; drift: haftalık drift rekoru (biten haftalar, eşitlikte ikisi de);
-- ev: Haftanın Evi seçilme sayısı.
create or replace function private.house_trophies(p_member uuid)
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'yaris', (select count(*) from public.races where status = 'bitti' and winner_id = p_member),
    'drift', (select count(*) from (
                select member_id, rank() over (partition by week_start order by best desc) rk
                  from public.drift_scores where week_start < private.current_week()) r
               where r.rk = 1 and r.member_id = p_member),
    'ev', (select count(*) from public.house_of_week where member_id = p_member))
  where private.is_member();
$$;
revoke all on function private.house_trophies(uuid) from public, anon;
grant execute on function private.house_trophies(uuid) to authenticated;

create or replace function public.house_trophies(p_member uuid)
returns jsonb
language sql security invoker
set search_path = ''
as $$ select private.house_trophies(p_member); $$;
revoke all on function public.house_trophies(uuid) from public, anon;
grant execute on function public.house_trophies(uuid) to authenticated;
