-- ============================================================
-- AŞAMA 5B: Yarış ve drift
-- Pistler, en iyi turlar (hayalet verisiyle), bahisli yarışlar, dilekler,
-- haftalık drift puanları. Her yazma işlemi sunucuda doğrulanır:
-- tur süresi ve ceza hayalet örneklerinden yeniden hesaplanır.
-- ============================================================

create extension if not exists pg_cron with schema pg_catalog;

-- ---------- Metin temizleme (küfür filtresi) ----------
-- Kontrol karakterlerini atar, boşlukları sadeleştirir, bilinen küfürleri *** yapar.
create or replace function private.clean_text(p text)
returns text
language plpgsql immutable
set search_path = ''
as $$
declare
  v_out   text := '';
  v_tok   text;
  v_norm  text;
  v_bad   boolean;
  v_exact text[] := array['amk','amq','aq','oç','oc','piç','pic','sik','sikik','göt','got','yarak','amcık','amcik',
                          'orospu','pezevenk','kahpe','gavat','yavşak','yavsak','şerefsiz','serefsiz','ibne',
                          'fuck','shit','bitch','dick','pussy'];
  v_pref  text[] := array['siktir','sikiş','sikis','sikerim','sikeyim','siktiğ','siktig','sikim','orospu','amına','amina',
                          'amını','amini','yarra','yarak','pezeven','kahpe','yavşa','yavsa','şerefsiz','serefsiz',
                          'fuck','motherf','bitch','shit'];
  v_p     text;
begin
  if p is null then
    return null;
  end if;
  p := regexp_replace(p, '[[:cntrl:]]', ' ', 'g');
  p := btrim(regexp_replace(p, '\s+', ' ', 'g'));
  if p = '' then
    return '';
  end if;
  foreach v_tok in array regexp_split_to_array(p, ' ') loop
    v_norm := lower(translate(v_tok, 'İIŞĞÜÖÇ@$0134', 'iışğüöçasoiea'));
    v_norm := regexp_replace(v_norm, '[.,!?;:''"()*_+\-/\\<>\[\]{}~`^%&=|#0-9]', '', 'g');
    v_norm := regexp_replace(v_norm, '(.)\1+', '\1', 'g');
    -- hem Türkçe (I→ı) hem İngilizce (I→i) okunuşu dene
    v_bad := v_norm = any (v_exact) or translate(v_norm, 'ı', 'i') = any (v_exact);
    if not v_bad then
      foreach v_p in array v_pref loop
        if left(v_norm, char_length(v_p)) = v_p or left(translate(v_norm, 'ı', 'i'), char_length(v_p)) = v_p then
          v_bad := true;
          exit;
        end if;
      end loop;
    end if;
    v_out := v_out || case when v_out = '' then '' else ' ' end
                   || case when v_bad then repeat('*', greatest(3, least(char_length(v_tok), 8))) else v_tok end;
  end loop;
  return v_out;
end;
$$;
revoke all on function private.clean_text(text) from public, anon;
grant execute on function private.clean_text(text) to authenticated, service_role;

-- ---------- Pistler (şekil src/config/race.js'ten `npm run pistler` ile gelir) ----------
create table public.race_tracks (
  id          text primary key check (id ~ '^[a-z_]{2,24}$'),
  name        text not null check (char_length(name) between 1 and 40),
  emoji       text not null default '🏁' check (char_length(emoji) <= 8),
  path        jsonb not null,
  gates       jsonb not null,
  half_width  real not null check (half_width > 0),
  gate_radius real not null check (gate_radius > 0),
  min_ms      int not null check (min_ms > 0),
  sort        int not null default 0
);
alter table public.race_tracks enable row level security;
revoke all on public.race_tracks from anon, authenticated;
grant select on public.race_tracks to authenticated;
create policy "uyeler pistleri gorur" on public.race_tracks
  for select to authenticated using ((select private.is_member()));

insert into public.race_tracks (id, name, emoji, path, gates, half_width, gate_radius, min_ms, sort)
values
  ('palmiye', 'Palmiye Turu', '🌴', '[[-40,-20],[125,-20],[125,80],[-40,80]]'::jsonb, '[[42.5,-20],[125,-20],[125,80],[42.5,80],[-40,80],[-40,-20]]'::jsonb, 9, 10, 11521, 0),
  ('sahil', 'Sahil Sprinti', '🏖️', '[[50,-120],[125,-120],[125,145],[50,145]]'::jsonb, '[[87.5,-120],[125,-120],[125,12.5],[125,145],[50,145],[50,12.5],[50,-120]]'::jsonb, 9, 10, 14782, 1),
  ('kanal', 'Kanal Kıvrımı', '🌊', '[[-130,-120],[-40,-120],[-40,-20],[50,-20],[50,80],[125,80],[125,145],[-130,145]]'::jsonb, '[[-85,-120],[-40,-120],[-40,-20],[50,-20],[50,80],[125,80],[125,145],[-2.5,145],[-130,145],[-130,12.5],[-130,-120]]'::jsonb, 9, 10, 22608, 2)
on conflict (id) do update set name = excluded.name, emoji = excluded.emoji, path = excluded.path, gates = excluded.gates,
  half_width = excluded.half_width, gate_radius = excluded.gate_radius, min_ms = excluded.min_ms, sort = excluded.sort;

-- ---------- Bahisli yarışlar ----------
create table public.races (
  id            uuid primary key default gen_random_uuid(),
  track_id      text not null references public.race_tracks (id),
  created_by    uuid references public.profiles (id) on delete set null,
  ends_at       timestamptz not null,
  status        text not null default 'acik' check (status in ('acik', 'bitti')),
  winner_id     uuid references public.profiles (id) on delete set null,
  winner_wish   text check (winner_wish is null or char_length(winner_wish) <= 60),
  winner_ms     int,
  hour_notified boolean not null default false,
  created_at    timestamptz not null default now(),
  finished_at   timestamptz
);
create index races_status_end on public.races (status, ends_at);
create index races_finished on public.races (finished_at desc) where status = 'bitti';
create index races_created_by on public.races (created_by);
create index races_winner on public.races (winner_id);
create index races_track on public.races (track_id);
alter table public.races enable row level security;
revoke all on public.races from anon, authenticated;
grant select on public.races to authenticated;
create policy "uyeler yarislari gorur" on public.races
  for select to authenticated using ((select private.is_member()));

create table public.race_entries (
  race_id    uuid not null references public.races (id) on delete cascade,
  member_id  uuid not null references public.profiles (id) on delete cascade,
  wish       text not null check (char_length(wish) between 1 and 60),
  created_at timestamptz not null default now(),
  primary key (race_id, member_id)
);
create index race_entries_member on public.race_entries (member_id);
alter table public.race_entries enable row level security;
revoke all on public.race_entries from anon, authenticated;
grant select on public.race_entries to authenticated;
create policy "uyeler dilekleri gorur" on public.race_entries
  for select to authenticated using ((select private.is_member()));

-- ---------- En iyi turlar: pist başına (ve yarış başına) üye başına tek satır ----------
create table public.race_laps (
  id          bigint generated always as identity primary key,
  track_id    text not null references public.race_tracks (id),
  member_id   uuid not null references public.profiles (id) on delete cascade,
  race_id     uuid references public.races (id) on delete cascade,
  total_ms    int not null check (total_ms > 0),
  raw_ms      int not null check (raw_ms > 0),
  penalty_ms  int not null default 0 check (penalty_ms >= 0),
  ghost       jsonb not null check (octet_length(ghost::text) <= 24576),
  created_at  timestamptz not null default now(),
  unique nulls not distinct (track_id, member_id, race_id)
);
create index race_laps_board on public.race_laps (track_id, race_id, total_ms);
create index race_laps_member on public.race_laps (member_id);
create index race_laps_race on public.race_laps (race_id, total_ms);
alter table public.race_laps enable row level security;
revoke all on public.race_laps from anon, authenticated;
grant select on public.race_laps to authenticated;
create policy "uyeler turlari gorur" on public.race_laps
  for select to authenticated using ((select private.is_member()));

-- Sürüş oturumu: tur süreleri toplamı gerçek geçen süreyi aşamaz.
create table private.race_sessions (
  id         uuid primary key default gen_random_uuid(),
  member_id  uuid not null references public.profiles (id) on delete cascade,
  track_id   text not null references public.race_tracks (id),
  race_id    uuid references public.races (id) on delete cascade,
  started_at timestamptz not null default now(),
  used_ms    bigint not null default 0,
  laps       int not null default 0
);
create index race_sessions_member on private.race_sessions (member_id, started_at desc);
create index race_sessions_track on private.race_sessions (track_id);
create index race_sessions_race on private.race_sessions (race_id);
alter table private.race_sessions enable row level security;
revoke all on private.race_sessions from public, anon, authenticated;

-- ---------- Haftalık drift puanı (üye başına haftada tek satır, en iyisi) ----------
create table public.drift_scores (
  member_id  uuid not null references public.profiles (id) on delete cascade,
  week_start date not null,
  best       int not null check (best >= 0),
  best_ms    int not null check (best_ms >= 0),
  last_at    timestamptz not null default now(),
  primary key (member_id, week_start)
);
create index drift_scores_week on public.drift_scores (week_start, best desc);
alter table public.drift_scores enable row level security;
revoke all on public.drift_scores from anon, authenticated;
grant select on public.drift_scores to authenticated;
create policy "uyeler drift puanlarini gorur" on public.drift_scores
  for select to authenticated using ((select private.is_member()));

-- ---------- Geometri yardımcısı ----------
create or replace function private.seg_dist(px float8, pz float8, ax float8, az float8, bx float8, bz float8)
returns float8
language sql immutable
set search_path = ''
as $$
  select sqrt(power(px - (ax + t * (bx - ax)), 2) + power(pz - (az + t * (bz - az)), 2))
    from (select case when (bx - ax) * (bx - ax) + (bz - az) * (bz - az) = 0 then 0
                      else greatest(0, least(1, ((px - ax) * (bx - ax) + (pz - az) * (bz - az))
                                               / ((bx - ax) * (bx - ax) + (bz - az) * (bz - az)))) end as t) s;
$$;
revoke all on function private.seg_dist(float8, float8, float8, float8, float8, float8) from public, anon, authenticated;

-- ---------- Oturum başlat ----------
create or replace function private.race_session_start(p_track text, p_race uuid)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me   uuid := (select auth.uid());
  v_race public.races;
  v_id   uuid;
begin
  if v_me is null or not private.is_member() then
    return jsonb_build_object('hata', 'yetkisiz');
  end if;
  if not exists (select 1 from public.race_tracks where id = p_track) then
    return jsonb_build_object('hata', 'gecersiz');
  end if;
  if p_race is not null then
    select * into v_race from public.races where id = p_race;
    if not found or v_race.track_id <> p_track then
      return jsonb_build_object('hata', 'gecersiz');
    end if;
    if v_race.status <> 'acik' or v_race.ends_at <= now() then
      return jsonb_build_object('hata', 'yaris_bitti');
    end if;
    if not exists (select 1 from public.race_entries where race_id = p_race and member_id = v_me) then
      return jsonb_build_object('hata', 'yarisa_kayitli_degil');
    end if;
  end if;
  -- eski oturumları temizle; dakikada en fazla 6 oturum
  delete from private.race_sessions where member_id = v_me and started_at < now() - interval '1 day';
  if (select count(*) from private.race_sessions where member_id = v_me and started_at > now() - interval '1 minute') >= 6 then
    return jsonb_build_object('hata', 'cok_hizli');
  end if;
  insert into private.race_sessions (member_id, track_id, race_id) values (v_me, p_track, p_race)
  returning id into v_id;
  return jsonb_build_object('oturum', v_id);
end;
$$;
revoke all on function private.race_session_start(text, uuid) from public, anon;
grant execute on function private.race_session_start(text, uuid) to authenticated;

create or replace function public.race_session_start(p_track text, p_race uuid default null)
returns jsonb
language sql security invoker
set search_path = ''
as $$ select private.race_session_start(p_track, p_race); $$;
revoke all on function public.race_session_start(text, uuid) from public, anon;
grant execute on function public.race_session_start(text, uuid) to authenticated;

-- ---------- Tur gönder: hayaletten süre, ceza, kapı sırası ve hız yeniden hesaplanır ----------
-- Hayalet: {"v":1,"f":son_aralik_ms(1-100),"d":[x0,z0,h0, dx,dz,dh, ...]}  (x,z desimetre; h santiradyan)
-- Örnekler 10 Hz. Ham süre = (n-2)*100 + f.
create or replace function private.race_submit_lap(p_session uuid, p_ghost jsonb)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me      uuid := (select auth.uid());
  v_s       private.race_sessions;
  v_t       public.race_tracks;
  v_race    public.races;
  v_d       jsonb;
  v_len     int;
  v_n       int;
  v_f       int;
  v_x       float8; v_z float8; v_px float8; v_pz float8;
  v_i       int;
  v_gn      int;
  v_next    int := 1;
  v_finish  boolean := false;
  v_pn      int;
  v_off     boolean;
  v_min     float8;
  v_seg     float8;
  v_k       int;
  v_step    float8;
  v_raw     int;
  v_pen     int := 0;
  v_total   int;
  v_tol     float8;
  v_old     int;
  v_pb      boolean := false;
  v_rec     boolean := false;
  v_best    int;
  c_step    constant float8 := 5.2;   -- metre / 100 ms (en yüksek hız 40 m/sn × 1.3)
begin
  if v_me is null or not private.is_member() then
    return jsonb_build_object('hata', 'yetkisiz');
  end if;
  select * into v_s from private.race_sessions where id = p_session and member_id = v_me;
  if not found or v_s.started_at < now() - interval '1 day' then
    return jsonb_build_object('hata', 'oturum_yok');
  end if;
  select * into v_t from public.race_tracks where id = v_s.track_id;

  -- biçim
  if p_ghost is null or jsonb_typeof(p_ghost) <> 'object' or octet_length(p_ghost::text) > 24576
     or (p_ghost ->> 'v') is distinct from '1' or jsonb_typeof(p_ghost -> 'd') <> 'array'
     or jsonb_typeof(p_ghost -> 'f') <> 'number' then
    return jsonb_build_object('hata', 'tur_gecersiz');
  end if;
  v_d := p_ghost -> 'd';
  v_len := jsonb_array_length(v_d);
  v_f := (p_ghost ->> 'f')::numeric::int;
  v_n := v_len / 3;
  if v_len % 3 <> 0 or v_n < 3 or v_n > 1801 or v_f < 1 or v_f > 100 then
    return jsonb_build_object('hata', 'tur_gecersiz');
  end if;
  if exists (select 1 from jsonb_array_elements(v_d) e
              where case when jsonb_typeof(e) <> 'number' then true
                         else (e #>> '{}')::numeric <> trunc((e #>> '{}')::numeric) or abs((e #>> '{}')::numeric) > 100000 end) then
    return jsonb_build_object('hata', 'tur_gecersiz');
  end if;

  v_raw := (v_n - 2) * 100 + v_f;
  if v_raw < v_t.min_ms then
    return jsonb_build_object('hata', 'cok_hizli_tur');
  end if;
  if v_raw > 180000 then
    return jsonb_build_object('hata', 'tur_cok_uzun');
  end if;
  -- toplam tur süresi oturumdan beri geçen gerçek süreyi aşamaz (3 sn pay)
  if v_s.used_ms + v_raw > extract(epoch from (now() - v_s.started_at)) * 1000 + 3000 then
    return jsonb_build_object('hata', 'zaman_tutmuyor');
  end if;

  v_gn := jsonb_array_length(v_t.gates);
  v_pn := jsonb_array_length(v_t.path);
  v_tol := v_t.gate_radius + 1;

  for v_i in 0 .. v_n - 1 loop
    if v_i = 0 then
      v_x := (v_d ->> 0)::float8 / 10; v_z := (v_d ->> 1)::float8 / 10;
    else
      v_px := v_x; v_pz := v_z;
      v_x := v_x + (v_d ->> (v_i * 3))::float8 / 10;
      v_z := v_z + (v_d ->> (v_i * 3 + 1))::float8 / 10;
      v_step := sqrt(power(v_x - v_px, 2) + power(v_z - v_pz, 2));
      if v_i < v_n - 1 then
        if v_step > c_step then
          return jsonb_build_object('hata', 'hiz_tutmuyor');
        end if;
      elsif v_step > c_step * v_f / 100.0 + 0.5 then
        return jsonb_build_object('hata', 'hiz_tutmuyor');
      end if;
      -- pist dışı cezası: o aralık kadar ek süre
      v_min := 1e9;
      for v_k in 0 .. v_pn - 1 loop
        v_seg := private.seg_dist(v_x, v_z,
          (v_t.path -> v_k ->> 0)::float8, (v_t.path -> v_k ->> 1)::float8,
          (v_t.path -> ((v_k + 1) % v_pn) ->> 0)::float8, (v_t.path -> ((v_k + 1) % v_pn) ->> 1)::float8);
        if v_seg < v_min then v_min := v_seg; end if;
      end loop;
      v_off := v_min > v_t.half_width;
      if v_off then
        v_pen := v_pen + case when v_i = v_n - 1 then v_f else 100 end;
      end if;
      -- kapılar sırayla
      if v_next < v_gn then
        if sqrt(power(v_x - (v_t.gates -> v_next ->> 0)::float8, 2) + power(v_z - (v_t.gates -> v_next ->> 1)::float8, 2)) <= v_tol then
          v_next := v_next + 1;
        end if;
      elsif v_i = v_n - 1 then
        v_finish := sqrt(power(v_x - (v_t.gates -> 0 ->> 0)::float8, 2) + power(v_z - (v_t.gates -> 0 ->> 1)::float8, 2)) <= v_tol;
      end if;
    end if;
    -- başlangıç 0. kapıda olmalı
    if v_i = 0 and sqrt(power(v_x - (v_t.gates -> 0 ->> 0)::float8, 2) + power(v_z - (v_t.gates -> 0 ->> 1)::float8, 2)) > v_tol then
      return jsonb_build_object('hata', 'kapi_atlandi');
    end if;
  end loop;
  if v_next < v_gn or not v_finish then
    return jsonb_build_object('hata', 'kapi_atlandi');
  end if;

  v_total := v_raw + v_pen;

  -- yarış kontrolü
  if v_s.race_id is not null then
    select * into v_race from public.races where id = v_s.race_id;
    if not found or v_race.status <> 'acik' or now() > v_race.ends_at + interval '30 seconds'
       or now() - make_interval(secs => v_raw / 1000.0) > v_race.ends_at then
      return jsonb_build_object('hata', 'yaris_bitti');
    end if;
  end if;

  update private.race_sessions set used_ms = used_ms + v_raw, laps = laps + 1 where id = v_s.id;

  -- serbest rekor (her tur buna da sayılır)
  select min(total_ms) into v_best from public.race_laps
   where track_id = v_t.id and race_id is null and member_id <> v_me;
  select total_ms into v_old from public.race_laps where track_id = v_t.id and member_id = v_me and race_id is null;
  if v_old is null or v_total < v_old then
    v_pb := true;
    v_rec := v_best is null or v_total < v_best;
    insert into public.race_laps (track_id, member_id, race_id, total_ms, raw_ms, penalty_ms, ghost)
    values (v_t.id, v_me, null, v_total, v_raw, v_pen, p_ghost)
    on conflict (track_id, member_id, race_id) do update
      set total_ms = excluded.total_ms, raw_ms = excluded.raw_ms, penalty_ms = excluded.penalty_ms,
          ghost = excluded.ghost, created_at = now();
  end if;
  if v_s.race_id is not null then
    insert into public.race_laps (track_id, member_id, race_id, total_ms, raw_ms, penalty_ms, ghost)
    values (v_t.id, v_me, v_s.race_id, v_total, v_raw, v_pen, p_ghost)
    on conflict (track_id, member_id, race_id) do update
      set total_ms = excluded.total_ms, raw_ms = excluded.raw_ms, penalty_ms = excluded.penalty_ms,
          ghost = excluded.ghost, created_at = now()
      where public.race_laps.total_ms > excluded.total_ms;
  end if;

  return jsonb_build_object('ok', true, 'total_ms', v_total, 'raw_ms', v_raw, 'penalty_ms', v_pen,
                            'kisisel_rekor', v_pb, 'grup_rekoru', v_rec);
end;
$$;
revoke all on function private.race_submit_lap(uuid, jsonb) from public, anon;
grant execute on function private.race_submit_lap(uuid, jsonb) to authenticated;

create or replace function public.race_submit_lap(p_session uuid, p_ghost jsonb)
returns jsonb
language sql security invoker
set search_path = ''
as $$ select private.race_submit_lap(p_session, p_ghost); $$;
revoke all on function public.race_submit_lap(uuid, jsonb) from public, anon;
grant execute on function public.race_submit_lap(uuid, jsonb) to authenticated;

-- ---------- Bahisli yarış aç ----------
create or replace function private.race_create(p_track text, p_ends_at timestamptz)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_id uuid;
begin
  if v_me is null or not private.is_member() then
    return jsonb_build_object('hata', 'yetkisiz');
  end if;
  if not exists (select 1 from public.race_tracks where id = p_track) or p_ends_at is null then
    return jsonb_build_object('hata', 'gecersiz');
  end if;
  if p_ends_at < now() + interval '10 minutes' or p_ends_at > now() + interval '7 days' then
    return jsonb_build_object('hata', 'yaris_zamani');
  end if;
  if (select count(*) from public.races where status = 'acik') >= 3 then
    return jsonb_build_object('hata', 'cok_yaris');
  end if;
  if exists (select 1 from public.races where created_by = v_me and created_at > now() - interval '5 minutes') then
    return jsonb_build_object('hata', 'cok_hizli');
  end if;
  insert into public.races (track_id, created_by, ends_at, hour_notified)
  values (p_track, v_me, p_ends_at, p_ends_at < now() + interval '65 minutes')
  returning id into v_id;
  return jsonb_build_object('id', v_id);
end;
$$;
revoke all on function private.race_create(text, timestamptz) from public, anon;
grant execute on function private.race_create(text, timestamptz) to authenticated;

create or replace function public.race_create(p_track text, p_ends_at timestamptz)
returns jsonb
language sql security invoker
set search_path = ''
as $$ select private.race_create(p_track, p_ends_at); $$;
revoke all on function public.race_create(text, timestamptz) from public, anon;
grant execute on function public.race_create(text, timestamptz) to authenticated;

-- ---------- Yarışa gir / dileği değiştir ----------
create or replace function private.race_join(p_race uuid, p_wish text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me   uuid := (select auth.uid());
  v_wish text := private.clean_text(p_wish);
begin
  if v_me is null or not private.is_member() then
    return jsonb_build_object('hata', 'yetkisiz');
  end if;
  if not exists (select 1 from public.races where id = p_race and status = 'acik' and ends_at > now()) then
    return jsonb_build_object('hata', 'yaris_bitti');
  end if;
  if v_wish is null or char_length(v_wish) < 1 or char_length(v_wish) > 60 then
    return jsonb_build_object('hata', 'gecersiz_dilek');
  end if;
  insert into public.race_entries (race_id, member_id, wish) values (p_race, v_me, v_wish)
  on conflict (race_id, member_id) do update set wish = excluded.wish;
  return jsonb_build_object('ok', true, 'dilek', v_wish);
end;
$$;
revoke all on function private.race_join(uuid, text) from public, anon;
grant execute on function private.race_join(uuid, text) to authenticated;

create or replace function public.race_join(p_race uuid, p_wish text)
returns jsonb
language sql security invoker
set search_path = ''
as $$ select private.race_join(p_race, p_wish); $$;
revoke all on function public.race_join(uuid, text) from public, anon;
grant execute on function public.race_join(uuid, text) to authenticated;

-- ---------- Drift puanı ----------
-- Zincir süresi gerçek zamanda geçmiş olmalı; puan/süre oranı sınırlı (saniyede en fazla 750).
create or replace function private.drift_submit(p_score int, p_duration_ms int)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me    uuid := (select auth.uid());
  v_week  date := private.current_week();
  v_row   public.drift_scores;
  v_top   int;
  v_name  text;
  v_rec   boolean := false;
begin
  if v_me is null or not private.is_member() then
    return jsonb_build_object('hata', 'yetkisiz');
  end if;
  if p_score is null or p_duration_ms is null or p_score < 150 or p_duration_ms < 500 or p_duration_ms > 120000
     or p_score > ceil(p_duration_ms / 1000.0 * 750) then
    return jsonb_build_object('hata', 'drift_gecersiz');
  end if;
  select * into v_row from public.drift_scores where member_id = v_me and week_start = v_week;
  if found and now() - v_row.last_at < make_interval(secs => greatest(1, (p_duration_ms - 2000) / 1000.0)) then
    return jsonb_build_object('hata', 'drift_gecersiz');
  end if;
  select max(best) into v_top from public.drift_scores where week_start = v_week;
  insert into public.drift_scores (member_id, week_start, best, best_ms, last_at)
  values (v_me, v_week, p_score, p_duration_ms, now())
  on conflict (member_id, week_start) do update
    set best = greatest(public.drift_scores.best, excluded.best),
        best_ms = case when excluded.best > public.drift_scores.best then excluded.best_ms else public.drift_scores.best_ms end,
        last_at = now();
  -- haftanın rekoru: sohbete sistem mesajı (saatte en fazla bir)
  if p_score >= 1000 and (v_top is null or p_score > v_top) then
    v_rec := true;
    if not exists (select 1 from public.messages where kind = 'system' and system_type = 'drift_rekor'
                    and created_at > now() - interval '1 hour') then
      select display_name into v_name from public.profiles where id = v_me;
      perform private.post_system_message('drift_rekor',
        format('🌀 Haftanın drift rekoru: %s — %s aura', v_name, p_score),
        jsonb_build_object('isim', v_name, 'skor', p_score, 'satir', floor(random() * 100)::int));
    end if;
  end if;
  return jsonb_build_object('ok', true, 'haftalik_rekor', v_rec,
    'en_iyi', (select best from public.drift_scores where member_id = v_me and week_start = v_week));
end;
$$;
revoke all on function private.drift_submit(int, int) from public, anon;
grant execute on function private.drift_submit(int, int) to authenticated;

create or replace function public.drift_submit(p_score int, p_duration_ms int)
returns jsonb
language sql security invoker
set search_path = ''
as $$ select private.drift_submit(p_score, p_duration_ms); $$;
revoke all on function public.drift_submit(int, int) from public, anon;
grant execute on function public.drift_submit(int, int) to authenticated;

-- ---------- Bildirimler: yeni 'yaris' olayı ----------
create or replace function private.push_toggle_events()
returns text[]
language sql immutable
set search_path = ''
as $$ select array['mesaj', 'gorev', 'suc', 'yaris']::text[]; $$;

-- Yarış sonucu ve drift rekoru sohbete düşer ama ayrıca "mesaj" bildirimi atmaz
-- (yarış sonu zaten 'yaris' bildirimiyle gider; drift rekoru sadece sohbette).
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
  if new.deleted_at is not null or (new.kind = 'system' and new.system_type in ('yaris_sonuc', 'drift_rekor')) then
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

-- Yeni bahisli yarış: açan hariç herkese.
create or replace function private.push_on_race()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_name  text;
  v_track text;
  v_n     int := 0;
  v_id    uuid;
begin
  select display_name into v_name from public.profiles where id = new.created_by;
  select name into v_track from public.race_tracks where id = new.track_id;
  for v_id in select id from public.profiles where id is distinct from new.created_by loop
    v_n := v_n + private.push_enqueue(v_id, 'yaris',
      jsonb_build_object('tur', 'acildi', 'isim', coalesce(v_name, '?'), 'pist', v_track, 'zaman', new.ends_at),
      'yaris:' || new.id::text, '/?ac=yarislar');
  end loop;
  if v_n > 0 then
    perform private.push_ping();
  end if;
  return null;
end;
$$;
revoke all on function private.push_on_race() from public, anon, authenticated;
create trigger races_push after insert on public.races
  for each row execute function private.push_on_race();

-- ---------- Dakikalık zamanlayıcı: yarışları bitir, son saat uyarısı ----------
create or replace function private.race_tick()
returns int
language plpgsql security definer
set search_path = ''
as $$
declare
  r        public.races;
  v_track  text;
  v_win    record;
  v_last   text;
  v_wish   text;
  v_data   jsonb;
  v_n      int := 0;
  v_done   int := 0;
  v_id     uuid;
begin
  for r in select * from public.races where status = 'acik' and ends_at <= now() for update skip locked loop
    select name into v_track from public.race_tracks where id = r.track_id;
    select l.member_id, l.total_ms, p.display_name into v_win
      from public.race_laps l join public.profiles p on p.id = l.member_id
     where l.race_id = r.id order by l.total_ms, l.created_at limit 1;
    if not found then
      update public.races set status = 'bitti', finished_at = now() where id = r.id;
      v_data := jsonb_build_object('tur', 'bos', 'pist', v_track);
      perform private.post_system_message('yaris_sonuc', format('🏁 %s yarışı bitti. Kimse tur atmadı.', v_track),
        jsonb_build_object('pist', v_track, 'satir', floor(random() * 100)::int));
    else
      select p.display_name into v_last
        from public.race_laps l join public.profiles p on p.id = l.member_id
       where l.race_id = r.id order by l.total_ms desc, l.created_at desc limit 1;
      select wish into v_wish from public.race_entries where race_id = r.id and member_id = v_win.member_id;
      update public.races set status = 'bitti', finished_at = now(), winner_id = v_win.member_id,
             winner_wish = v_wish, winner_ms = v_win.total_ms where id = r.id;
      v_data := jsonb_build_object('tur', 'bitti', 'pist', v_track, 'kazanan', v_win.display_name, 'dilek', coalesce(v_wish, ''));
      perform private.post_system_message('yaris_sonuc',
        format('🏁 %s: %s kazandı (%s sn). Dilek: "%s"', v_track, v_win.display_name,
               to_char(v_win.total_ms / 1000.0, 'FM990.00'), coalesce(v_wish, '')),
        jsonb_build_object('pist', v_track, 'kazanan', v_win.display_name, 'sonuncu', coalesce(v_last, v_win.display_name),
                           'sure_ms', v_win.total_ms, 'dilek', coalesce(v_wish, ''), 'satir', floor(random() * 100)::int));
    end if;
    for v_id in select id from public.profiles loop
      v_n := v_n + private.push_enqueue(v_id, 'yaris', v_data, 'yaris:' || r.id::text, '/?ac=yarislar');
    end loop;
    v_done := v_done + 1;
  end loop;

  for r in select * from public.races
            where status = 'acik' and not hour_notified and ends_at > now() and ends_at <= now() + interval '1 hour'
            for update skip locked loop
    update public.races set hour_notified = true where id = r.id;
    select name into v_track from public.race_tracks where id = r.track_id;
    for v_id in select id from public.profiles loop
      v_n := v_n + private.push_enqueue(v_id, 'yaris',
        jsonb_build_object('tur', 'son_saat', 'pist', v_track, 'zaman', r.ends_at),
        'yaris:' || r.id::text, '/?ac=yarislar');
    end loop;
  end loop;

  delete from private.race_sessions where started_at < now() - interval '1 day';
  if v_n > 0 then
    perform private.push_ping();
  end if;
  return v_done;
end;
$$;
revoke all on function private.race_tick() from public, anon, authenticated;

select cron.schedule('yaris-tick', '* * * * *', 'select private.race_tick()');

-- Değişiklikler canlı gelsin (sarı billboard, yarış paneli)
alter publication supabase_realtime add table public.races, public.race_entries;
