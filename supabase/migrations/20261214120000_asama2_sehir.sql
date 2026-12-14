-- ============================================================
-- AŞAMA 2: Şehir verileri — safehouse, suç/wanted, görevler,
-- billboard, radyo + sadece üyelere açık canlı şehir kanalı
-- ============================================================

-- Türkiye saatine göre bu haftanın pazartesisi (wanted yıldızları haftalık sıfırlanır)
create or replace function private.current_week()
returns date
language sql stable
set search_path = ''
as $$
  select date_trunc('week', (now() at time zone 'Europe/Istanbul'))::date;
$$;
grant execute on function private.current_week() to authenticated, service_role;

-- ---------- Safehouse'lar ----------
create table public.safehouses (
  member_id      uuid primary key references public.profiles (id) on delete cascade,
  plot_index     int unique check (plot_index between 0 and 11),
  building_color text not null default '#ff3cac' check (building_color ~ '^#[0-9a-fA-F]{6}$'),
  sign_text      text not null default '' check (char_length(sign_text) <= 16),
  sign_color     text not null default '#2de2e6' check (sign_color ~ '^#[0-9a-fA-F]{6}$'),
  photo_paths    text[] not null default '{}' check (cardinality(photo_paths) <= 6),
  updated_at     timestamptz not null default now()
);
alter table public.safehouses enable row level security;
revoke all on public.safehouses from anon, authenticated;
grant select on public.safehouses to authenticated;
grant update (building_color, sign_text, sign_color, photo_paths) on public.safehouses to authenticated;

create policy "uyeler safehouse gorur" on public.safehouses
  for select to authenticated using ((select private.is_member()));
create policy "sahibi safehouse duzenler" on public.safehouses
  for update to authenticated
  using (member_id = (select auth.uid()))
  with check (member_id = (select auth.uid()));

-- Yeni üye → boş parsel ata
create or replace function private.assign_safehouse()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_plot int;
begin
  select g into v_plot
    from generate_series(0, 11) g
   where g not in (select plot_index from public.safehouses where plot_index is not null)
   order by g limit 1;
  insert into public.safehouses (member_id, plot_index, building_color, sign_text, sign_color)
  values (new.id, v_plot, new.color, left(upper(new.display_name), 16), '#2de2e6')
  on conflict (member_id) do nothing;
  return new;
end;
$$;
revoke all on function private.assign_safehouse() from public, anon, authenticated;
create trigger profiles_assign_safehouse
  after insert on public.profiles
  for each row execute function private.assign_safehouse();

-- Var olan üyelere de parsel ver
insert into public.safehouses (member_id, plot_index, building_color, sign_text)
select p.id, (row_number() over (order by p.created_at)) - 1, p.color, left(upper(p.display_name), 16)
  from public.profiles p
 where not exists (select 1 from public.safehouses s where s.member_id = p.id)
 limit 12;

-- ---------- Suçlar ve oylar (wanted yıldızları) ----------
create table public.crimes (
  id          uuid primary key default gen_random_uuid(),
  accused     uuid not null references public.profiles (id) on delete cascade,
  proposed_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  description text not null check (char_length(btrim(description)) between 3 and 140),
  stars       int not null check (stars between 1 and 5),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  week_start  date not null default private.current_week(),
  created_at  timestamptz not null default now(),
  check (accused <> proposed_by)
);
create index crimes_week on public.crimes (week_start, status);
create index crimes_accused on public.crimes (accused);
create index crimes_proposed_by on public.crimes (proposed_by);
alter table public.crimes enable row level security;
revoke all on public.crimes from anon, authenticated;
grant select on public.crimes to authenticated;
grant insert (accused, description, stars) on public.crimes to authenticated;
grant delete on public.crimes to authenticated;

create policy "uyeler suclari gorur" on public.crimes
  for select to authenticated using ((select private.is_member()));
create policy "uye suc onerir" on public.crimes
  for insert to authenticated
  with check (
    proposed_by = (select auth.uid())
    and (select private.is_member())
    and accused <> (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = accused)
  );
create policy "oneren bekleyen sucu geri ceker" on public.crimes
  for delete to authenticated
  using ((proposed_by = (select auth.uid()) and status = 'pending') or (select private.is_admin()));

create table public.crime_votes (
  crime_id   uuid not null references public.crimes (id) on delete cascade,
  voter      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  approve    boolean not null,
  created_at timestamptz not null default now(),
  primary key (crime_id, voter)
);
create index crime_votes_voter on public.crime_votes (voter);
alter table public.crime_votes enable row level security;
revoke all on public.crime_votes from anon, authenticated;
grant select on public.crime_votes to authenticated;
grant insert (crime_id, approve) on public.crime_votes to authenticated;

create policy "uyeler oylari gorur" on public.crime_votes
  for select to authenticated using ((select private.is_member()));
create policy "uye bekleyen suca oy verir" on public.crime_votes
  for insert to authenticated
  with check (
    voter = (select auth.uid())
    and (select private.is_member())
    and exists (
      select 1 from public.crimes c
       where c.id = crime_id and c.status = 'pending'
         and c.accused <> (select auth.uid())
         and c.week_start = private.current_week()
    )
  );

-- Oy sayımı: sanık hariç herkes oy verebilir; öneren otomatik "evet".
-- Çoğunluk (yarıdan fazla) evet → onaylanır; çoğunluğa ulaşmak imkânsızsa → reddedilir.
create or replace function private.resolve_crime(p_crime uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_accused uuid;
  v_eligible int;
  v_needed int;
  v_yes int;
  v_no int;
begin
  select accused into v_accused from public.crimes where id = p_crime and status = 'pending';
  if v_accused is null then return; end if;
  select count(*) into v_eligible from public.profiles where id <> v_accused;
  v_needed := v_eligible / 2 + 1;
  select count(*) filter (where approve), count(*) filter (where not approve)
    into v_yes, v_no from public.crime_votes where crime_id = p_crime;
  if v_yes >= v_needed then
    update public.crimes set status = 'approved' where id = p_crime;
  elsif v_no > v_eligible - v_needed then
    update public.crimes set status = 'rejected' where id = p_crime;
  end if;
end;
$$;

create or replace function private.crime_after_insert()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.crime_votes (crime_id, voter, approve) values (new.id, new.proposed_by, true);
  return new;
end;
$$;

create or replace function private.vote_after_insert()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  perform private.resolve_crime(new.crime_id);
  return new;
end;
$$;
revoke all on function private.resolve_crime(uuid) from public, anon, authenticated;
revoke all on function private.crime_after_insert() from public, anon, authenticated;
revoke all on function private.vote_after_insert() from public, anon, authenticated;

create trigger crimes_auto_vote after insert on public.crimes
  for each row execute function private.crime_after_insert();
create trigger crime_votes_resolve after insert on public.crime_votes
  for each row execute function private.vote_after_insert();

-- ---------- Görevler (buluşma planları) ----------
create table public.missions (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(btrim(title)) between 1 and 80),
  starts_at  timestamptz not null,
  location   text check (location is null or char_length(location) <= 80),
  place_key  text check (place_key is null or place_key ~ '^[a-z0-9_:-]{1,40}$'),
  created_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index missions_starts on public.missions (starts_at);
create index missions_created_by on public.missions (created_by);
alter table public.missions enable row level security;
revoke all on public.missions from anon, authenticated;
grant select, delete on public.missions to authenticated;
grant insert (title, starts_at, location, place_key) on public.missions to authenticated;

create policy "uyeler gorevleri gorur" on public.missions
  for select to authenticated using ((select private.is_member()));
create policy "uye gorev ekler" on public.missions
  for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.is_member()));
create policy "sahibi ya da yonetici gorevi siler" on public.missions
  for delete to authenticated
  using (created_by = (select auth.uid()) or (select private.is_admin()));

create table public.mission_members (
  mission_id uuid not null references public.missions (id) on delete cascade,
  member_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  joined_at  timestamptz not null default now(),
  primary key (mission_id, member_id)
);
create index mission_members_member on public.mission_members (member_id);
alter table public.mission_members enable row level security;
revoke all on public.mission_members from anon, authenticated;
grant select, delete on public.mission_members to authenticated;
grant insert (mission_id) on public.mission_members to authenticated;

create policy "uyeler katilimcilari gorur" on public.mission_members
  for select to authenticated using ((select private.is_member()));
create policy "uye gorevi kabul eder" on public.mission_members
  for insert to authenticated
  with check (member_id = (select auth.uid()) and (select private.is_member()));
create policy "uye gorevden cekilir" on public.mission_members
  for delete to authenticated using (member_id = (select auth.uid()));

create or replace function private.mission_auto_join()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.mission_members (mission_id, member_id) values (new.id, new.created_by)
  on conflict do nothing;
  return new;
end;
$$;
revoke all on function private.mission_auto_join() from public, anon, authenticated;
create trigger missions_auto_join after insert on public.missions
  for each row execute function private.mission_auto_join();

-- ---------- Billboard'lar ----------
create table public.billboards (
  id          uuid primary key default gen_random_uuid(),
  image_path  text not null unique check (char_length(image_path) <= 200),
  caption     text check (caption is null or char_length(caption) <= 60),
  uploaded_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now()
);
create index billboards_uploaded_by on public.billboards (uploaded_by);
alter table public.billboards enable row level security;
revoke all on public.billboards from anon, authenticated;
grant select, delete on public.billboards to authenticated;
grant insert (image_path, caption) on public.billboards to authenticated;

create policy "uyeler billboard gorur" on public.billboards
  for select to authenticated using ((select private.is_member()));
create policy "uye billboard ekler" on public.billboards
  for insert to authenticated
  with check (
    uploaded_by = (select auth.uid()) and (select private.is_member())
    and image_path like ((select auth.uid())::text || '/%')
  );
create policy "sahibi ya da yonetici billboard siler" on public.billboards
  for delete to authenticated
  using (uploaded_by = (select auth.uid()) or (select private.is_admin()));

-- ---------- Radyo istasyonları ----------
create table public.radio_stations (
  member_id  uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 32),
  url        text not null check (
               char_length(url) <= 300
               and url ~* '^https://([a-z0-9-]+\.)*(spotify\.com|youtube\.com|youtu\.be)(/|$)'
             ),
  dj_lines   text[] not null default '{}' check (cardinality(dj_lines) <= 8),
  updated_at timestamptz not null default now()
);
alter table public.radio_stations enable row level security;
revoke all on public.radio_stations from anon, authenticated;
grant select, delete on public.radio_stations to authenticated;
grant insert (name, url, dj_lines) on public.radio_stations to authenticated;
grant update (name, url, dj_lines) on public.radio_stations to authenticated;

create policy "uyeler radyolari gorur" on public.radio_stations
  for select to authenticated using ((select private.is_member()));
create policy "uye kendi istasyonunu ekler" on public.radio_stations
  for insert to authenticated
  with check (member_id = (select auth.uid()) and (select private.is_member()));
create policy "uye kendi istasyonunu duzenler" on public.radio_stations
  for update to authenticated
  using (member_id = (select auth.uid())) with check (member_id = (select auth.uid()));
create policy "uye kendi istasyonunu siler" on public.radio_stations
  for delete to authenticated using (member_id = (select auth.uid()));

-- DJ satırı uzunluğu sınırı (dizi elemanları için CHECK yazılamadığından tetikleyici)
create or replace function private.check_dj_lines()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from unnest(new.dj_lines) l where char_length(l) > 120 or char_length(btrim(l)) = 0) then
    raise exception 'dj_satiri_gecersiz' using errcode = 'P0001';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger radio_dj_lines before insert or update on public.radio_stations
  for each row execute function private.check_dj_lines();

-- ---------- Storage: safehouse ve billboard bucket'ları (private) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('safehouse', 'safehouse', false, 3145728, array['image/webp', 'image/jpeg', 'image/png']),
  ('billboard', 'billboard', false, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "safehouse okuma" on storage.objects
  for select to authenticated using (bucket_id = 'safehouse' and (select private.is_member()));
create policy "safehouse yukleme" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'safehouse' and (select private.is_member())
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "safehouse silme" on storage.objects
  for delete to authenticated
  using (bucket_id = 'safehouse' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "billboard okuma" on storage.objects
  for select to authenticated using (bucket_id = 'billboard' and (select private.is_member()));
create policy "billboard yukleme" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'billboard' and (select private.is_member())
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "billboard silme" on storage.objects
  for delete to authenticated
  using (bucket_id = 'billboard'
         and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_admin())));

-- ---------- Canlı şehir kanalı: sadece üyeler (private channel) ----------
create policy "uyeler sehir kanalini dinler" on realtime.messages
  for select to authenticated
  using ((select realtime.topic()) = 'sehir:canli' and (select private.is_member())
         and realtime.messages.extension in ('broadcast', 'presence'));
create policy "uyeler sehir kanalina yazar" on realtime.messages
  for insert to authenticated
  with check ((select realtime.topic()) = 'sehir:canli' and (select private.is_member())
              and realtime.messages.extension in ('broadcast', 'presence'));

-- Tablo değişiklikleri canlı gelsin (RLS'e uyar: sadece üyeler alır)
alter publication supabase_realtime add table
  public.profiles, public.safehouses, public.crimes, public.crime_votes,
  public.missions, public.mission_members, public.billboards, public.radio_stations;
