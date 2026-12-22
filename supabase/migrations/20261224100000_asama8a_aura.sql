-- AŞAMA 8A: Aura defteri, kazanma, haftalık sıralama.
-- Aura bir defterdir: her kazanç/harcama bir satır, bakiye satırların toplamı.
-- Satırları sadece sunucu fonksiyonları yazar; aynı ödül (sebep + referans + üye) iki kez yazılamaz.

-- ---------- Miktarlar (istemcideki src/config/economy.js ile aynı olmalı) ----------
create table private.aura_rates (
  reason text primary key check (reason ~ '^[a-z_]{2,24}$'),
  amount int not null check (amount between 1 and 100000)
);
alter table private.aura_rates enable row level security;
revoke all on private.aura_rates from public, anon, authenticated;
insert into private.aura_rates (reason, amount) values
  ('yaris_birinci', 300),
  ('yaris_katilim', 50),
  ('drift_birinci', 200),
  ('haftanin_evi', 250),
  ('kovala_yakala', 150),
  ('kovala_kacis', 200),
  ('kaset', 100);

-- ---------- Defter ----------
create table public.aura_events (
  id         bigint generated always as identity primary key,
  member_id  uuid not null references public.profiles (id) on delete cascade,
  amount     int not null check (amount <> 0 and amount between -100000 and 100000),
  reason     text not null check (reason ~ '^[a-z_]{2,24}$'),
  ref        text not null check (char_length(ref) between 1 and 80),
  week_start date not null default private.current_week(),
  created_at timestamptz not null default now(),
  unique (reason, ref, member_id)
);
create index aura_events_member on public.aura_events (member_id, created_at desc);
create index aura_events_week on public.aura_events (week_start, member_id);
alter table public.aura_events enable row level security;
revoke all on public.aura_events from anon, authenticated;
grant select on public.aura_events to authenticated;
create policy "uyeler aura defterini gorur" on public.aura_events
  for select to authenticated using ((select private.is_member()));

-- Bakiye + bu hafta kazanılan (harcama sıralamayı düşürmez). security_invoker: RLS'yi delmez.
create view public.aura_balances with (security_invoker = true) as
select p.id as member_id,
       coalesce(sum(e.amount), 0)::int as balance,
       coalesce(sum(e.amount) filter (where e.amount > 0 and e.week_start = private.current_week()), 0)::int as week_earned
  from public.profiles p
  left join public.aura_events e on e.member_id = p.id
 group by p.id;
revoke all on public.aura_balances from anon, authenticated;
grant select on public.aura_balances to authenticated;

-- Ödül yaz: miktar tablodan; zaten yazılmışsa 0 döner.
create or replace function private.aura_award(p_member uuid, p_reason text, p_ref text, p_week date default null)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_amount int;
  v_n int;
begin
  select amount into v_amount from private.aura_rates where reason = p_reason;
  if v_amount is null or p_member is null then
    return 0;
  end if;
  insert into public.aura_events (member_id, amount, reason, ref, week_start)
  values (p_member, v_amount, p_reason, p_ref, coalesce(p_week, private.current_week()))
  on conflict (reason, ref, member_id) do nothing;
  get diagnostics v_n = row_count;
  return case when v_n > 0 then v_amount else 0 end;
end;
$$;
revoke all on function private.aura_award(uuid, text, text, date) from public, anon, authenticated;

-- ---------- Yarış bitince: birinci + katılım ----------
create or replace function private.race_awards(p_race uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.races;
  v_week date;
  v_id uuid;
begin
  select * into r from public.races where id = p_race and status = 'bitti';
  if not found then
    return;
  end if;
  v_week := date_trunc('week', (coalesce(r.finished_at, r.ends_at) at time zone 'Europe/Istanbul'))::date;
  if r.winner_id is not null then
    perform private.aura_award(r.winner_id, 'yaris_birinci', r.id::text, v_week);
  end if;
  for v_id in select distinct member_id from public.race_laps where race_id = r.id loop
    perform private.aura_award(v_id, 'yaris_katilim', r.id::text, v_week);
  end loop;
end;
$$;
revoke all on function private.race_awards(uuid) from public, anon, authenticated;

-- race_tick: aynı, sadece biten her yarışta race_awards çağrılır
create or replace function private.race_tick()
returns integer
language plpgsql
security definer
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
      perform private.race_awards(r.id);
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

-- ---------- Haftanın drift birincisi (eşitlikte hepsi; kupa rafıyla aynı kural) ----------
create or replace function private.drift_week_award(p_week date)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_n int := 0;
begin
  for v_id in
    select member_id from (
      select member_id, rank() over (order by best desc) rk
        from public.drift_scores where week_start = p_week and best > 0) r
     where r.rk = 1
  loop
    v_n := v_n + private.aura_award(v_id, 'drift_birinci', p_week::text, p_week + 7);
  end loop;
  return v_n;
end;
$$;
revoke all on function private.drift_week_award(date) from public, anon, authenticated;

-- Pazartesi 12:00 TR: Haftanın Evi + drift birincisi tek işte
create or replace function private.monday_tick()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_house jsonb;
begin
  v_house := private.house_of_week_pick();
  return jsonb_build_object('ev', v_house, 'drift', private.drift_week_award(private.current_week() - 7));
end;
$$;
revoke all on function private.monday_tick() from public, anon, authenticated;

-- Haftanın Evi seçimi: aynı, kazanana aura
create or replace function private.house_of_week_pick()
returns jsonb
language plpgsql
security definer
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
  perform private.aura_award(v_win, 'haftanin_evi', v_week::text, v_week + 7);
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

select cron.unschedule('haftanin-evi');
select cron.schedule('pazartesi', '0 9 * * 1', 'select private.monday_tick()');

-- ---------- Geriye dönük: geçmiş başarılar (tek seferlik; aynı referansla bir daha yazılmaz) ----------
do $$
declare
  v_id uuid;
  v_w date;
begin
  for v_id in select id from public.races where status = 'bitti' loop
    perform private.race_awards(v_id);
  end loop;
  for v_w in select distinct week_start from public.drift_scores where week_start < private.current_week() loop
    perform private.drift_week_award(v_w);
  end loop;
  perform private.aura_award(member_id, 'haftanin_evi', week_start::text, week_start + 7) from public.house_of_week;
end;
$$;

-- Canlı: bakiye ve sıralama anında güncellensin
alter publication supabase_realtime add table public.aura_events;
