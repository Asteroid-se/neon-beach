-- Aşama 5B ince ayar: drift puanı 2.5 katına çıktı, sunucu oran sınırı 300 → 750 aura/sn.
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
