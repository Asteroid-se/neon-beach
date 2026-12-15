-- ============================================================
-- AŞAMA 3: Çağrı cihazı — grup + birebir mesajlar, tepkiler,
-- okundu bilgisi, fotoğraf deposu, "yazıyor..." kanalları
-- ============================================================

-- ---------- Mesajlar ----------
create table public.messages (
  id          uuid primary key default gen_random_uuid(),
  -- sistem mesajlarında gönderen yok; üye silinirse mesajları da gider
  sender      uuid default auth.uid() references public.profiles (id) on delete cascade,
  -- boş = grup frekansı, dolu = birebir
  recipient   uuid references public.profiles (id) on delete cascade,
  kind        text not null default 'user' check (kind in ('user', 'system')),
  body        text check (body is null or char_length(btrim(body)) between 1 and 1000),
  image_path  text check (image_path is null or char_length(image_path) <= 200),
  reply_to    uuid references public.messages (id) on delete set null,
  -- sistem mesajları (yarış sonucu, gazete...) için ayrılmış alanlar
  system_type text check (system_type is null or system_type ~ '^[a-z_]{1,32}$'),
  system_data jsonb check (system_data is null or pg_column_size(system_data) <= 4096),
  thread_key  text generated always as (
    case when recipient is null then 'grup'
         else 'dm:' || least(sender, recipient)::text || ':' || greatest(sender, recipient)::text end
  ) stored,
  created_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  check (kind = 'system' or sender is not null),
  check (kind = 'user' or (recipient is null and sender is null)),
  check (recipient is null or recipient <> sender),
  check (deleted_at is not null or body is not null or image_path is not null)
);
create index messages_thread_time on public.messages (thread_key, created_at desc);
create index messages_sender_time on public.messages (sender, created_at desc);
create index messages_recipient on public.messages (recipient);
create index messages_reply_to on public.messages (reply_to);
create index messages_image on public.messages (image_path) where image_path is not null;

alter table public.messages enable row level security;
revoke all on public.messages from anon, authenticated;
grant select on public.messages to authenticated;
grant insert (recipient, body, image_path, reply_to) on public.messages to authenticated;

create policy "uye kendi sohbetlerini gorur" on public.messages
  for select to authenticated
  using (
    (select private.is_member())
    and (recipient is null or sender = (select auth.uid()) or recipient = (select auth.uid()))
  );

create policy "uye kendi adina mesaj yazar" on public.messages
  for insert to authenticated
  with check (
    sender = (select auth.uid())
    and kind = 'user'
    and system_type is null and system_data is null and deleted_at is null
    and (select private.is_member())
    and (recipient is null or exists (select 1 from public.profiles p where p.id = recipient))
    and (image_path is null or image_path like (select auth.uid())::text || '/%')
  );

-- Gönderim öncesi: hız sınırı + yanıtlanan mesaj aynı sohbette ve görünür olmalı.
-- (Çağıranın yetkisiyle çalışır: başkasının birebir mesajını göremez, dolayısıyla yanıtlayamaz.)
create or replace function private.message_before_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_key text;
  v_recent int;
begin
  if new.kind = 'system' then
    return new;
  end if;
  select count(*) into v_recent
    from public.messages
   where sender = new.sender and created_at > now() - interval '1 minute';
  if v_recent >= 30 then
    raise exception 'cok_hizli' using errcode = 'P0001';
  end if;
  if new.reply_to is not null then
    v_key := case when new.recipient is null then 'grup'
                  else 'dm:' || least(new.sender, new.recipient)::text || ':' || greatest(new.sender, new.recipient)::text end;
    if not exists (select 1 from public.messages m where m.id = new.reply_to and m.thread_key = v_key) then
      raise exception 'yanit_gecersiz' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.message_before_insert() from public, anon;
create trigger messages_before_insert before insert on public.messages
  for each row execute function private.message_before_insert();

-- Kendi mesajını sil: yazı ve foto temizlenir, "imha edildi" izi kalır.
-- Dönen değer: eski foto yolu (istemci depodan siler).
create or replace function private.delete_message(p_id uuid)
returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  v_old text;
begin
  select image_path into v_old from public.messages
   where id = p_id and sender = (select auth.uid()) and kind = 'user' and deleted_at is null
   for update;
  if not found then
    return 'bulunamadi';
  end if;
  update public.messages set body = null, image_path = null, deleted_at = now() where id = p_id;
  delete from public.message_reactions where message_id = p_id;
  return coalesce(v_old, '');
end;
$$;
revoke all on function private.delete_message(uuid) from public, anon;
grant execute on function private.delete_message(uuid) to authenticated;

create or replace function public.delete_message(p_id uuid)
returns text
language sql security invoker
set search_path = ''
as $$ select private.delete_message(p_id); $$;
revoke all on function public.delete_message(uuid) from public, anon;
grant execute on function public.delete_message(uuid) to authenticated;

-- Sistem mesajı: sadece sunucu (diğer private fonksiyonlar / Edge Function) yazar.
create or replace function private.post_system_message(p_type text, p_body text, p_data jsonb default null)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.messages (sender, recipient, kind, body, system_type, system_data)
  values (null, null, 'system', p_body, p_type, p_data)
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function private.post_system_message(text, text, jsonb) from public, anon, authenticated;
grant execute on function private.post_system_message(text, text, jsonb) to service_role;

-- ---------- Tepkiler ----------
create table public.message_reactions (
  message_id uuid not null references public.messages (id) on delete cascade,
  member_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  emoji      text not null check (emoji in ('😂', '🔥', '💀', '🫡', '❤️', '👀')),
  created_at timestamptz not null default now(),
  primary key (message_id, member_id, emoji)
);
create index message_reactions_member on public.message_reactions (member_id);
alter table public.message_reactions enable row level security;
revoke all on public.message_reactions from anon, authenticated;
grant select, delete on public.message_reactions to authenticated;
grant insert (message_id, emoji) on public.message_reactions to authenticated;

create policy "gorebildigin mesajin tepkilerini gorursun" on public.message_reactions
  for select to authenticated
  using ((select private.is_member()) and exists (select 1 from public.messages m where m.id = message_id));
create policy "uye tepki verir" on public.message_reactions
  for insert to authenticated
  with check (
    member_id = (select auth.uid())
    and (select private.is_member())
    and exists (select 1 from public.messages m where m.id = message_id and m.deleted_at is null)
  );
create policy "uye kendi tepkisini geri alir" on public.message_reactions
  for delete to authenticated
  using (member_id = (select auth.uid()));

-- ---------- Okundu bilgisi ----------
create table public.chat_reads (
  member_id    uuid not null references public.profiles (id) on delete cascade,
  thread_key   text not null check (thread_key ~ '^(grup|dm:[0-9a-f-]{36}:[0-9a-f-]{36})$'),
  last_read_at timestamptz not null default now(),
  primary key (member_id, thread_key)
);
alter table public.chat_reads enable row level security;
revoke all on public.chat_reads from anon, authenticated;
grant select on public.chat_reads to authenticated;

create policy "dahil oldugun sohbetin okunma bilgisi" on public.chat_reads
  for select to authenticated
  using (
    (select private.is_member())
    and (thread_key = 'grup' or position((select auth.uid())::text in thread_key) > 0)
  );

-- Okundu işaretle: zamanı sunucu koyar; sadece dahil olduğun sohbet.
create or replace function private.mark_read(p_thread text)
returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_other text;
begin
  if not private.is_member() then
    return 'yetkisiz';
  end if;
  if p_thread is null or p_thread !~ '^(grup|dm:[0-9a-f-]{36}:[0-9a-f-]{36})$' then
    return 'gecersiz';
  end if;
  if p_thread <> 'grup' then
    if position(v_me::text in p_thread) = 0 then
      return 'gecersiz';
    end if;
    v_other := replace(replace(substr(p_thread, 4), v_me::text, ''), ':', '');
    if not exists (select 1 from public.profiles p where p.id::text = v_other) then
      return 'gecersiz';
    end if;
  end if;
  insert into public.chat_reads (member_id, thread_key, last_read_at)
  values (v_me, p_thread, now())
  on conflict (member_id, thread_key) do update set last_read_at = excluded.last_read_at;
  return 'ok';
end;
$$;
revoke all on function private.mark_read(text) from public, anon;
grant execute on function private.mark_read(text) to authenticated;

create or replace function public.mark_read(p_thread text)
returns text
language sql security invoker
set search_path = ''
as $$ select private.mark_read(p_thread); $$;
revoke all on function public.mark_read(text) from public, anon;
grant execute on function public.mark_read(text) to authenticated;

-- Sohbet başına okunmamış sayısı ve son mesaj zamanı (RLS ile: sadece görebildiklerin)
create or replace function public.chat_unread()
returns table (thread_key text, unread int, last_at timestamptz)
language sql stable security invoker
set search_path = ''
as $$
  select m.thread_key,
         (count(*) filter (
            where m.sender is distinct from (select auth.uid())
              and m.deleted_at is null
              and m.created_at > coalesce(r.last_read_at, '-infinity'::timestamptz)
         ))::int,
         max(m.created_at)
    from public.messages m
    left join public.chat_reads r on r.thread_key = m.thread_key and r.member_id = (select auth.uid())
   group by m.thread_key;
$$;
revoke all on function public.chat_unread() from public, anon;
grant execute on function public.chat_unread() to authenticated;

-- ---------- Fotoğraf deposu ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat', 'chat', false, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

-- Okuma: kendi yüklediğin ya da görebildiğin bir mesajda geçen foto (birebir fotolar diğerlerine kapalı)
create policy "chat okuma" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat' and (select private.is_member())
    and (
      (storage.foldername(objects.name))[1] = (select auth.uid())::text
      or exists (select 1 from public.messages m where m.image_path = objects.name)
    )
  );
create policy "chat yukleme" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'chat' and (select private.is_member())
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "chat silme" on storage.objects
  for delete to authenticated
  using (bucket_id = 'chat' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------- "Yazıyor..." kanalları (sadece broadcast) ----------
-- sohbet:grup → tüm üyeler; sohbet:dm:<a>:<b> → sadece o iki kişi
create policy "uyeler sohbet kanallarini dinler" on realtime.messages
  for select to authenticated
  using (
    (select private.is_member())
    and realtime.messages.extension = 'broadcast'
    and (
      (select realtime.topic()) = 'sohbet:grup'
      or ((select realtime.topic()) like 'sohbet:dm:%'
          and position((select auth.uid())::text in (select realtime.topic())) > 0)
    )
  );
create policy "uyeler sohbet kanallarina yazar" on realtime.messages
  for insert to authenticated
  with check (
    (select private.is_member())
    and realtime.messages.extension = 'broadcast'
    and (
      (select realtime.topic()) = 'sohbet:grup'
      or ((select realtime.topic()) like 'sohbet:dm:%'
          and position((select auth.uid())::text in (select realtime.topic())) > 0)
    )
  );

alter publication supabase_realtime add table public.messages, public.message_reactions, public.chat_reads;
