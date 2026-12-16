-- 친구 랭킹 (누적): 각자 올린 기록(saves.data)의 전체 경험치(xp)로 순위표를 만든다.
-- 월요일마다 0으로 돌아가지 않는다 (2026-12-16 친구 요청으로 주간 → 누적).
-- - 보여 주는 것: 아이디와 전체 경험치뿐 (기록 전체는 보여 주지 않는다)
-- - 랭킹을 끈 사람(settings.leagueOff = true)은 빠진다
-- - 로그인한 사람만 부를 수 있다
-- (예전 앱이 부르는 league_week는 업데이트 전 폰을 위해 그대로 둔다)
create or replace function public.league_total()
returns table (login_id text, xp integer, me boolean)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    split_part(u.email, '@', 1) as login_id,
    least(case when (s.data ->> 'xp') ~ '^[0-9]{1,9}$' then (s.data ->> 'xp')::bigint else 0 end, 100000000)::integer as xp,
    s.user_id = auth.uid() as me
  from public.saves s
  join auth.users u on u.id = s.user_id
  where coalesce(s.data -> 'settings' ->> 'leagueOff', 'false') <> 'true'
  order by xp desc, login_id
  limit 50;
$$;

revoke all on function public.league_total() from public;
revoke all on function public.league_total() from anon;
grant execute on function public.league_total() to authenticated;
