-- Güvenlik denetimi düzeltmesi: SECURITY DEFINER (yetkili) fonksiyonlar API'ye
-- kapalı "private" şemasına taşınır. "public" şemasında sadece SECURITY INVOKER
-- (çağıranın yetkisiyle çalışan) ince kapılar kalır. Yetki kontrolleri
-- (is_admin vb.) private fonksiyonların içinde aynen duruyor.

alter function public.claim_invite(text)              set schema private;
alter function public.create_invite(text)             set schema private;
alter function public.list_invites()                  set schema private;
alter function public.revoke_invite(uuid)             set schema private;
alter function public.admin_set_role(uuid, text)     set schema private;
alter function public.admin_remove_member(uuid)      set schema private;

create function public.claim_invite(p_token text)
returns text language sql security invoker set search_path = ''
as $$ select private.claim_invite(p_token); $$;

create function public.create_invite(p_name text)
returns text language sql security invoker set search_path = ''
as $$ select private.create_invite(p_name); $$;

create function public.list_invites()
returns table (id uuid, name text, created_at timestamptz, expires_at timestamptz)
language sql security invoker set search_path = ''
as $$ select * from private.list_invites(); $$;

create function public.revoke_invite(p_id uuid)
returns void language sql security invoker set search_path = ''
as $$ select private.revoke_invite(p_id); $$;

create function public.admin_set_role(p_user uuid, p_role text)
returns void language sql security invoker set search_path = ''
as $$ select private.admin_set_role(p_user, p_role); $$;

create function public.admin_remove_member(p_user uuid)
returns void language sql security invoker set search_path = ''
as $$ select private.admin_remove_member(p_user); $$;

revoke all on function public.claim_invite(text)          from public, anon;
revoke all on function public.create_invite(text)         from public, anon;
revoke all on function public.list_invites()              from public, anon;
revoke all on function public.revoke_invite(uuid)         from public, anon;
revoke all on function public.admin_set_role(uuid, text)  from public, anon;
revoke all on function public.admin_remove_member(uuid)   from public, anon;
grant execute on function public.claim_invite(text)          to authenticated;
grant execute on function public.create_invite(text)         to authenticated;
grant execute on function public.list_invites()              to authenticated;
grant execute on function public.revoke_invite(uuid)         to authenticated;
grant execute on function public.admin_set_role(uuid, text)  to authenticated;
grant execute on function public.admin_remove_member(uuid)   to authenticated;

-- Davet tablosundaki yabancı anahtarlar için indeksler
create index if not exists invites_created_by on private.invites (created_by);
create index if not exists invites_used_by on private.invites (used_by);
