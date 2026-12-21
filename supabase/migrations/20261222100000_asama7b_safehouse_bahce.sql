-- Aşama 7B: safehouse bahçesi.
-- design.bahce = [{t, x, z, r}] (poster ise + foto). Izgara evin yerel koordinatında 1 m'lik hücreler:
--   x ∈ [-10, 10), z ∈ [-4, 16) (+z yola doğru). Obje (x, z) köşesinden başlar, r = 0..3 (90° adım; tek r'de en/boy yer değiştirir).
-- Kurallar: en fazla 24 obje, en fazla 1 poster (sadece kendi safehouse fotoğrafından),
--   ızgaradan taşmaz, evin ayak izine (+ pay) girmez, objeler üst üste binmez.
-- Ölçüler src/config/safehouse.js → GARDEN_ITEMS / GARDEN ile aynı olmalı.

create or replace function private.safehouse_garden(p jsonb, p_stil text, p_photos text[])
returns jsonb
language plpgsql immutable
set search_path = ''
as $$
declare
  e jsonb;
  v_out jsonb := '[]'::jsonb;
  v_t text; v_x int; v_z int; v_r int; v_fw int; v_fd int; v_tmp int;
  v_hw numeric; v_hd numeric;
  v_occ boolean[] := array_fill(false, array[400]);
  v_posters int := 0;
  i int; j int; k int;
begin
  if p is null or jsonb_typeof(p) <> 'array' or jsonb_array_length(p) > 24 then
    return null;
  end if;
  select w, d into v_hw, v_hd from (values
    ('deco', 10, 8), ('motel', 10, 6), ('penthouse', 7, 7),
    ('kulube', 7, 6), ('loft', 9, 8), ('karavan', 8, 3.4)) s(id, w, d)
   where s.id = p_stil;
  if v_hw is null then return null; end if;

  for e in select value from jsonb_array_elements(p) loop
    if jsonb_typeof(e) <> 'object' or jsonb_typeof(e -> 't') <> 'string' then return null; end if;
    v_t := e ->> 't';
    if v_t = 'poster' then
      if (select count(*) from jsonb_object_keys(e)) <> 5
         or exists (select 1 from jsonb_object_keys(e) kk where kk not in ('t', 'x', 'z', 'r', 'foto'))
         or jsonb_typeof(e -> 'foto') <> 'string'
         or not ((e ->> 'foto') = any (coalesce(p_photos, '{}'))) then
        return null;
      end if;
      v_posters := v_posters + 1;
      if v_posters > 1 then return null; end if;
    elsif (select count(*) from jsonb_object_keys(e)) <> 4
       or exists (select 1 from jsonb_object_keys(e) kk where kk not in ('t', 'x', 'z', 'r')) then
      return null;
    end if;
    if not private.json_int_between(e -> 'x', -10, 9)
       or not private.json_int_between(e -> 'z', -4, 15)
       or not private.json_int_between(e -> 'r', 0, 3) then
      return null;
    end if;
    v_x := (e ->> 'x')::int; v_z := (e ->> 'z')::int; v_r := (e ->> 'r')::int;
    select w, d into v_fw, v_fd from (values
      ('palmiye', 1, 1), ('havuz', 4, 3), ('flamingo', 1, 1), ('sezlong', 1, 2), ('cit', 3, 1),
      ('posta', 1, 1), ('park', 3, 5), ('bayrak', 1, 1), ('poster', 4, 1)) f(id, w, d)
     where f.id = v_t;
    if v_fw is null then return null; end if;
    if v_r % 2 = 1 then v_tmp := v_fw; v_fw := v_fd; v_fd := v_tmp; end if;
    -- ızgara içinde mi
    if v_x + v_fw > 10 or v_z + v_fd > 16 then return null; end if;
    -- evin ayak izi + pay (yan 1 m, sağdaki merdiven 1,5 m, ön 2 m: sütun/tente)
    if v_x < v_hw / 2 + 1.5 and v_x + v_fw > -v_hw / 2 - 1 and v_z < v_hd / 2 + 2 then return null; end if;
    -- üst üste binme
    for i in v_x .. v_x + v_fw - 1 loop
      for j in v_z .. v_z + v_fd - 1 loop
        k := (i + 10) * 20 + (j + 4) + 1;
        if v_occ[k] then return null; end if;
        v_occ[k] := true;
      end loop;
    end loop;
    v_out := v_out || jsonb_build_array(
      case when v_t = 'poster'
        then jsonb_build_object('t', v_t, 'x', v_x, 'z', v_z, 'r', v_r, 'foto', e ->> 'foto')
        else jsonb_build_object('t', v_t, 'x', v_x, 'z', v_z, 'r', v_r) end);
  end loop;
  return v_out;
end;
$$;
revoke all on function private.safehouse_garden(jsonb, text, text[]) from public, anon, authenticated;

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
     -- 7B: iç mekân henüz boş (7C'de açılır)
     or jsonb_typeof(p_design -> 'ic') <> 'array' or jsonb_array_length(p_design -> 'ic') <> 0 then
    return jsonb_build_object('hata', 'ev_gecersiz');
  end if;

  -- bahçe: stil doğrulandıktan sonra (evin ayak izi stile bağlı)
  select coalesce(photo_paths, '{}') into v_photos from public.safehouses where member_id = v_me;
  v_b := private.safehouse_garden(p_design -> 'bahce', p_design ->> 'stil', v_photos);
  if v_b is null then
    return jsonb_build_object('hata', 'bahce_gecersiz');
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
