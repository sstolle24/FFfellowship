-- 0035: Steven's quick fixes (Dec 2026).
--   * Key 2 #17 (Night Battle box breathing) and #21 (Give hugs) are ongoing
--     practices, like #2 (pray 30 days): they no longer hold up #20, the AP
--     review. They still need every sign-off.
--   * Any active member can see and offer on AP requests on the Sponsor Board
--     (any brother can be an AP). Sponsor requests stay with AP/sponsors and leaders.
--   * Sign-up asks who referred him (for leaders, and a monthly referral count).

update program_steps ps set helper = coalesce(ps.helper, '{}'::jsonb) || '{"background": true}'::jsonb
  from program_modules pm
 where pm.id = ps.module_id and pm.key = 'key_2' and ps.item_number in (17, 21);

-- Open his AP review (#20) now if only #17 / #21 were holding it.
select count(app.refresh_program(id)) from profiles where status = 'active' and deleted_at is null;

create or replace view sponsor_board as
  select r.id as request_id, r.type, r.status, r.created_at,
         p.first_name, coalesce(r.timezone, p.timezone) as timezone, p.stage,
         case when p.sobriety_start_date is null then null
              else (current_date - p.sobriety_start_date) end as day_count,
         exists (select 1 from match_offers o where o.request_id = r.id and o.offerer_id = auth.uid()
                 and o.status = 'offered') as i_offered
  from match_requests r join profiles p on p.id = r.requester_id
  where r.status in ('open','offered') and r.requester_id <> auth.uid()
    and p.deleted_at is null
    and (app.is_sponsor_role() or (r.type = 'ap' and app.is_active()));

create or replace function public.offer_match(p_request uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare req match_requests; oid uuid;
begin
  select * into req from match_requests where id = p_request;
  if not (app.is_sponsor_role() or (req.type = 'ap' and app.is_active())) then
    perform app.fail('Only AP/sponsors and leaders can offer to sponsor.');
  end if;
  if req.id is null or req.status not in ('open','offered') then perform app.fail('That request is no longer open.'); end if;
  if req.requester_id = auth.uid() then perform app.fail('That''s your own request.'); end if;
  insert into match_offers (request_id, offerer_id) values (p_request, auth.uid())
    on conflict (request_id, offerer_id) do update set status = 'offered', created_at = now()
    returning id into oid;
  update match_requests set status = 'offered' where id = p_request;
  perform app.audit('match_offered', 'match_offers', oid, null);
  return jsonb_build_object('ok', true, 'events', jsonb_build_array(
    jsonb_build_object('type','offer_received','man_id',req.requester_id,'offerer_id',auth.uid(),'kind',req.type)));
end $$;

alter table profiles add column if not exists referred_by text;
