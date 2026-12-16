-- ============================================================
-- AŞAMA 4: Push bildirimleri — cihaz abonelikleri, olay ayarları,
-- gönderim kuyruğu ve tetikleyiciler (mesaj, görev, suç, test)
-- Gönderimi Edge Function "push-gonder" yapar; VAPID gizli anahtarı
-- sadece o fonksiyonun gizli ayarlarında durur.
-- ============================================================

create extension if not exists pg_net with schema extensions;

-- ---------- Olay türleri (tek yer: yeni tür eklemek = bu listeye bir kelime) ----------
-- Kullanıcının açıp kapatabildiği türler. 'test' her zaman açık.
create or replace function private.push_toggle_events()
returns text[]
language sql immutable
set search_path = ''
as $$ select array['mesaj', 'gorev', 'suc']::text[]; $$;
revoke all on function private.push_toggle_events() from public, anon;
grant execute on function private.push_toggle_events() to authenticated, service_role;

-- ---------- Cihaz abonelikleri ----------
create table public.push_subscriptions (
  id           uuid primary key default gen_random_uuid(),
  member_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- sadece bilinen push servisleri (fonksiyon rastgele adrese istek atmaya zorlanamasın)
  endpoint     text not null unique check (
    char_length(endpoint) <= 1000
    and endpoint ~ '^https://(fcm\.googleapis\.com|web\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)/'
  ),
  p256dh       text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}={0,2}$'),
  auth         text not null check (auth ~ '^[A-Za-z0-9_-]{16,32}={0,2}$'),
  device_name  text not null check (char_length(btrim(device_name)) between 1 and 40),
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index push_subscriptions_member on public.push_subscriptions (member_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
-- anahtarlar istemciye geri okunmaz; sadece liste için gerekenler
grant select (id, member_id, endpoint, device_name, created_at, last_seen_at) on public.push_subscriptions to authenticated;
grant delete on public.push_subscriptions to authenticated;

create policy "kendi cihazlarini gorur" on public.push_subscriptions
  for select to authenticated
  using ((select private.is_member()) and member_id = (select auth.uid()));
create policy "kendi cihazini siler" on public.push_subscriptions
  for delete to authenticated
  using ((select private.is_member()) and member_id = (select auth.uid()));

-- Abone ol / yenile. Aynı cihaz adresi varsa bu üyeye geçer (aynı tarayıcıda başka hesapla giriş).
-- Üye başına en fazla 5 cihaz: fazlası en eski görülenden silinir.
create or replace function private.push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_device text)
returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null or not private.is_member() then
    return 'yetkisiz';
  end if;
  insert into public.push_subscriptions (member_id, endpoint, p256dh, auth, device_name)
  values (v_me, p_endpoint, p_p256dh, p_auth, left(btrim(coalesce(nullif(btrim(p_device), ''), 'Cihaz')), 40))
  on conflict (endpoint) do update
     set member_id = excluded.member_id, p256dh = excluded.p256dh, auth = excluded.auth,
         device_name = excluded.device_name, last_seen_at = now();
  delete from public.push_subscriptions
   where id in (select id from public.push_subscriptions where member_id = v_me
                 order by last_seen_at desc offset 5);
  return 'ok';
exception when check_violation then
  return 'gecersiz';
end;
$$;
revoke all on function private.push_subscribe(text, text, text, text) from public, anon;
grant execute on function private.push_subscribe(text, text, text, text) to authenticated;

create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_device text)
returns text
language sql security invoker
set search_path = ''
as $$ select private.push_subscribe(p_endpoint, p_p256dh, p_auth, p_device); $$;
revoke all on function public.push_subscribe(text, text, text, text) from public, anon;
grant execute on function public.push_subscribe(text, text, text, text) to authenticated;

-- ---------- Olay ayarları ----------
create table public.push_prefs (
  member_id uuid not null references public.profiles (id) on delete cascade,
  event     text not null check (event ~ '^[a-z_]{1,24}$'),
  enabled   boolean not null,
  primary key (member_id, event)
);
alter table public.push_prefs enable row level security;
revoke all on public.push_prefs from anon, authenticated;
grant select on public.push_prefs to authenticated;

create policy "kendi bildirim ayarini gorur" on public.push_prefs
  for select to authenticated
  using ((select private.is_member()) and member_id = (select auth.uid()));

create or replace function private.push_set_pref(p_event text, p_enabled boolean)
returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null or not private.is_member() then
    return 'yetkisiz';
  end if;
  if p_event is null or p_enabled is null or not (p_event = any (private.push_toggle_events())) then
    return 'gecersiz';
  end if;
  insert into public.push_prefs (member_id, event, enabled) values (v_me, p_event, p_enabled)
  on conflict (member_id, event) do update set enabled = excluded.enabled;
  return 'ok';
end;
$$;
revoke all on function private.push_set_pref(text, boolean) from public, anon;
grant execute on function private.push_set_pref(text, boolean) to authenticated;

create or replace function public.push_set_pref(p_event text, p_enabled boolean)
returns text
language sql security invoker
set search_path = ''
as $$ select private.push_set_pref(p_event, p_enabled); $$;
revoke all on function public.push_set_pref(text, boolean) from public, anon;
grant execute on function public.push_set_pref(text, boolean) to authenticated;

-- ---------- Gönderim kuyruğu (sadece sunucu) ----------
create table private.push_outbox (
  id         bigint generated always as identity primary key,
  member_id  uuid not null references public.profiles (id) on delete cascade,
  event      text not null check (event ~ '^[a-z_]{1,24}$'),
  data       jsonb not null default '{}'::jsonb check (pg_column_size(data) <= 2048),
  tag        text check (tag is null or char_length(tag) <= 100),
  url        text check (url is null or (char_length(url) <= 200 and url like '/%')),
  status     text not null default 'bekliyor' check (status in ('bekliyor', 'gonderiliyor', 'gonderildi', 'hata')),
  attempts   int not null default 0,
  created_at timestamptz not null default now(),
  claimed_at timestamptz
);
create index push_outbox_status on private.push_outbox (status, created_at);
create index push_outbox_member_tag on private.push_outbox (member_id, tag, created_at);
alter table private.push_outbox enable row level security;
revoke all on private.push_outbox from public, anon, authenticated;

-- Gönderici fonksiyonu dürt. Gövdede bilgi yok: fonksiyon kuyruğu kendisi okur.
create or replace function private.push_ping()
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  perform net.http_post(
    url := 'https://cifqkfomcfkzqfnfhvcf.supabase.co/functions/v1/push-gonder',
    body := '{}'::jsonb,
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 8000
  );
end;
$$;
revoke all on function private.push_ping() from public, anon, authenticated;

-- Kuyruğa ekle. Cihazı olmayan, o olayı kapatan ya da yakın zamanda aynı etiketten
-- bildirim almış üyeye eklenmez. Eklenen satır sayısını döner.
create or replace function private.push_enqueue(
  p_member uuid, p_event text, p_data jsonb, p_tag text, p_url text, p_throttle interval default null)
returns int
language plpgsql security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.push_subscriptions where member_id = p_member) then
    return 0;
  end if;
  if exists (select 1 from public.push_prefs where member_id = p_member and event = p_event and not enabled) then
    return 0;
  end if;
  if p_throttle is not null and p_tag is not null and exists (
       select 1 from private.push_outbox
        where member_id = p_member and tag = p_tag and created_at > now() - p_throttle) then
    return 0;
  end if;
  insert into private.push_outbox (member_id, event, data, tag, url)
  values (p_member, p_event, coalesce(p_data, '{}'::jsonb), p_tag, p_url);
  return 1;
end;
$$;
revoke all on function private.push_enqueue(uuid, text, jsonb, text, text, interval) from public, anon, authenticated;

-- ---------- Tetikleyiciler ----------
-- Yeni mesaj: grup → gönderen hariç herkes; birebir → sadece alıcı. Sohbet başına 20 sn'de en fazla 1.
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
  if new.deleted_at is not null then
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
revoke all on function private.push_on_message() from public, anon, authenticated;
create trigger messages_push after insert on public.messages
  for each row execute function private.push_on_message();

-- Yeni görev: oluşturan hariç herkes.
create or replace function private.push_on_mission()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_name text;
  v_n    int := 0;
  v_id   uuid;
begin
  select display_name into v_name from public.profiles where id = new.created_by;
  for v_id in select id from public.profiles where id <> new.created_by loop
    v_n := v_n + private.push_enqueue(v_id, 'gorev',
      jsonb_build_object('isim', coalesce(v_name, '?'), 'baslik', left(new.title, 80), 'zaman', new.starts_at),
      'gorev:' || new.id::text, '/?ac=gorevler');
  end loop;
  if v_n > 0 then
    perform private.push_ping();
  end if;
  return null;
end;
$$;
revoke all on function private.push_on_mission() from public, anon, authenticated;
create trigger missions_push after insert on public.missions
  for each row execute function private.push_on_mission();

-- Hakkında suç önerildi: sadece suçlanan. Öneren gizli kalır.
create or replace function private.push_on_crime()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if private.push_enqueue(new.accused, 'suc',
       jsonb_build_object('aciklama', left(new.description, 80), 'yildiz', new.stars),
       'suc:' || new.id::text, '/?ac=suclar') > 0 then
    perform private.push_ping();
  end if;
  return null;
end;
$$;
revoke all on function private.push_on_crime() from public, anon, authenticated;
create trigger crimes_push after insert on public.crimes
  for each row execute function private.push_on_crime();

-- ---------- Test bildirimi (dakikada 1, sadece kendine) ----------
create or replace function private.push_test()
returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null or not private.is_member() then
    return 'yetkisiz';
  end if;
  if not exists (select 1 from public.push_subscriptions where member_id = v_me) then
    return 'cihaz_yok';
  end if;
  if exists (select 1 from private.push_outbox
              where member_id = v_me and event = 'test' and created_at > now() - interval '1 minute') then
    return 'cok_hizli';
  end if;
  perform private.push_enqueue(v_me, 'test', '{}'::jsonb, 'test', '/');
  perform private.push_ping();
  return 'ok';
end;
$$;
revoke all on function private.push_test() from public, anon;
grant execute on function private.push_test() to authenticated;

create or replace function public.push_test()
returns text
language sql security invoker
set search_path = ''
as $$ select private.push_test(); $$;
revoke all on function public.push_test() from public, anon;
grant execute on function public.push_test() to authenticated;

-- ---------- Gönderici fonksiyonun kullandıkları (sadece service_role) ----------
-- Bekleyenleri kilitleyip alır; alıcının cihazları ve okunmamış sayısıyla birlikte döner.
create or replace function private.push_claim(p_limit int default 50)
returns table (id bigint, member_id uuid, event text, data jsonb, tag text, url text, badge int, subs jsonb)
language plpgsql security definer
set search_path = ''
as $$
begin
  -- eski kayıtları temizle, takılı kalanları geri al
  delete from private.push_outbox o where o.created_at < now() - interval '2 days';
  update private.push_outbox o set status = 'bekliyor'
   where o.status = 'gonderiliyor' and o.claimed_at < now() - interval '2 minutes' and o.attempts < 3;
  update private.push_outbox o set status = 'hata'
   where o.status = 'gonderiliyor' and o.claimed_at < now() - interval '2 minutes' and o.attempts >= 3;

  return query
  with picked as (
    select o.id from private.push_outbox o
     where o.status = 'bekliyor'
     order by o.created_at
     limit least(greatest(coalesce(p_limit, 50), 1), 200)
     for update skip locked
  ), upd as (
    update private.push_outbox o
       set status = 'gonderiliyor', claimed_at = now(), attempts = o.attempts + 1
      from picked where o.id = picked.id
    returning o.id, o.member_id, o.event, o.data, o.tag, o.url
  )
  select u.id, u.member_id, u.event, u.data, u.tag, u.url,
         (select count(*)::int
            from public.messages m
            left join public.chat_reads r on r.thread_key = m.thread_key and r.member_id = u.member_id
           where m.deleted_at is null
             and m.sender is distinct from u.member_id
             and (m.recipient is null or m.recipient = u.member_id)
             and m.created_at > coalesce(r.last_read_at, '-infinity'::timestamptz)),
         coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth))
                     from public.push_subscriptions s where s.member_id = u.member_id), '[]'::jsonb)
    from upd u;
end;
$$;
revoke all on function private.push_claim(int) from public, anon, authenticated;
grant execute on function private.push_claim(int) to service_role;

create or replace function public.push_claim(p_limit int default 50)
returns table (id bigint, member_id uuid, event text, data jsonb, tag text, url text, badge int, subs jsonb)
language sql security invoker
set search_path = ''
as $$ select * from private.push_claim(p_limit); $$;
revoke all on function public.push_claim(int) from public, anon, authenticated;
grant execute on function public.push_claim(int) to service_role;

-- Sonuç: gönderilenler, tekrar denenecekler ve artık geçersiz cihazlar (404/410).
create or replace function private.push_finish(p_sent bigint[], p_retry bigint[], p_dead uuid[])
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  update private.push_outbox set status = 'gonderildi' where id = any (coalesce(p_sent, '{}'));
  update private.push_outbox set status = case when attempts >= 3 then 'hata' else 'bekliyor' end
   where id = any (coalesce(p_retry, '{}'));
  delete from public.push_subscriptions where id = any (coalesce(p_dead, '{}'));
end;
$$;
revoke all on function private.push_finish(bigint[], bigint[], uuid[]) from public, anon, authenticated;
grant execute on function private.push_finish(bigint[], bigint[], uuid[]) to service_role;

create or replace function public.push_finish(p_sent bigint[], p_retry bigint[], p_dead uuid[])
returns void
language sql security invoker
set search_path = ''
as $$ select private.push_finish(p_sent, p_retry, p_dead); $$;
revoke all on function public.push_finish(bigint[], bigint[], uuid[]) from public, anon, authenticated;
grant execute on function public.push_finish(bigint[], bigint[], uuid[]) to service_role;
