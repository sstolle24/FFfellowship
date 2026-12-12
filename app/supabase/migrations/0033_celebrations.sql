-- 0033: Milestone celebrations (Dec 2026).
-- When a man hits a milestone (a sobriety key tag, finishing his 90 in 90, a
-- program milestone) the site shows him an animated pop-up once. This column
-- remembers which ones he has already seen, so it shows once on any device.
-- Emails to his leaders and the admins are sent by the app (daily job).

alter table profiles add column if not exists celebrated text[] not null default '{}';

create or replace function public.mark_celebrated(p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then perform app.fail('Sign in first.'); end if;
  if coalesce(trim(p_key), '') = '' then perform app.fail('Nothing to mark.'); end if;
  -- Keep the newest 200 keys.
  update profiles set celebrated = (
    select coalesce(array_agg(k order by n desc), '{}') from (
      select k, n from unnest(array_remove(celebrated, left(p_key, 120)) || left(p_key, 120)) with ordinality as u(k, n)
       order by n desc limit 200) x)
   where id = auth.uid();
  return jsonb_build_object('ok', true, 'events', '[]'::jsonb);
end $$;

revoke all on function public.mark_celebrated(text) from public, anon;
grant execute on function public.mark_celebrated(text) to authenticated;
