-- Aşama 7A: Safehouse tasarımcısı — dış görünüş.
-- Tasarım safehouses.design (jsonb, ≤16 KB) alanında. Yazma sadece RPC ile; sunucu her alanı doğrular.
-- Parça listeleri src/config/safehouse.js ile aynı olmalı (birini değiştirirsen ötekini de).
-- Bahçe (7B) ve iç mekân (7C) bu aşamada boş dizi olmak zorunda; o aşamalarda bu fonksiyon genişler.

alter table public.safehouses
  add column design jsonb not null default '{}'::jsonb
  check (jsonb_typeof(design) = 'object' and octet_length(design::text) <= 16384);

-- Bina rengi ve tabela artık sadece RPC ile değişir (tabela küfür filtresinden geçer).
-- Fotoğraflar şimdilik eskisi gibi doğrudan güncellenir (7C'de iç mekâna taşınacak).
revoke update (building_color, sign_text, sign_color) on public.safehouses from authenticated;

-- Eski veriden varsayılan tasarım: bugünkü ev "Art Deco, 2 kat, teras" gibi görünüyordu
create or replace function private.safehouse_default_design(p_color text, p_sign_color text)
returns jsonb
language sql immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'v', 1, 'stil', 'deco', 'kat', 2, 'kaydir', 0, 'cati', 'teras', 'pencere', 'serit',
    'ekler', jsonb_build_array('balkon'),
    'renk', jsonb_build_object('ana', lower(coalesce(p_color, '#ff3cac')), 'ikinci', '#f4f1ea', 'vurgu', lower(coalesce(p_sign_color, '#2de2e6'))),
    'neon', jsonb_build_object('yer', jsonb_build_array('cati'), 'renk', lower(coalesce(p_sign_color, '#2de2e6')), 'efekt', 'sabit'),
    'bahce', '[]'::jsonb, 'ic', '[]'::jsonb);
$$;
revoke all on function private.safehouse_default_design(text, text) from public, anon, authenticated;

update public.safehouses
   set design = private.safehouse_default_design(building_color, sign_color)
 where design = '{}'::jsonb;

-- Yeni üyenin evi de tasarımla başlasın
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
  insert into public.safehouses (member_id, plot_index, building_color, sign_text, sign_color, design)
  values (new.id, v_plot, new.color, left(upper(new.display_name), 16), '#2de2e6',
          private.safehouse_default_design(new.color, '#2de2e6'))
  on conflict (member_id) do nothing;
  return new;
end;
$$;
revoke all on function private.assign_safehouse() from public, anon, authenticated;

-- Bir jsonb dizisi: sadece izinli metinler, tekrar yok, en fazla n eleman
create or replace function private.json_text_set_ok(p jsonb, p_allowed text[], p_max int)
returns boolean
language sql immutable
set search_path = ''
as $$
  select jsonb_typeof(p) = 'array'
     and jsonb_array_length(p) <= p_max
     and not exists (select 1 from jsonb_array_elements(p) e where jsonb_typeof(e) <> 'string')
     and not exists (select 1 from jsonb_array_elements_text(p) t where t <> all (p_allowed))
     and (select count(distinct t) from jsonb_array_elements_text(p) t) = jsonb_array_length(p);
$$;
revoke all on function private.json_text_set_ok(jsonb, text[], int) from public, anon, authenticated;

create or replace function private.json_int_between(p jsonb, p_min int, p_max int)
returns boolean
language sql immutable
set search_path = ''
as $$
  select jsonb_typeof(p) = 'number'
     and (p #>> '{}')::numeric = trunc((p #>> '{}')::numeric)
     and (p #>> '{}')::numeric between p_min and p_max;
$$;
revoke all on function private.json_int_between(jsonb, int, int) from public, anon, authenticated;

create or replace function private.json_hex_ok(p jsonb)
returns boolean
language sql immutable
set search_path = ''
as $$
  select jsonb_typeof(p) = 'string' and (p #>> '{}') ~ '^#[0-9a-fA-F]{6}$';
$$;
revoke all on function private.json_hex_ok(jsonb) from public, anon, authenticated;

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
     -- 7A: bahçe ve iç mekân henüz boş
     or jsonb_typeof(p_design -> 'bahce') <> 'array' or jsonb_array_length(p_design -> 'bahce') <> 0
     or jsonb_typeof(p_design -> 'ic') <> 'array' or jsonb_array_length(p_design -> 'ic') <> 0 then
    return jsonb_build_object('hata', 'ev_gecersiz');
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
    'bahce', '[]'::jsonb,
    'ic', '[]'::jsonb);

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
