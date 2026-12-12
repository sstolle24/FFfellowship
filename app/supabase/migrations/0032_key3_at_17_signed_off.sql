-- 0032: Key 3 opens at 17 of the 21 signed off (Steven, Dec 2026).
-- Was (0016): his own part of 16 of the 21. Now 17 of the 21 Key 2 items must
-- be fully signed off (done for their gate: his AP's and a leader's initials
-- where the item needs them). Key 2 still has to be fully signed off and
-- certified before the certification packet, as before.
-- Men already in Key 3 keep it open: once a man reaches the Key 3 stage the
-- key stays open, so nobody's Key 3 work is locked by this change.

create or replace function app.key3_opens_at() returns int
language sql immutable as $$ select 17 $$;

-- Key 2 items fully signed off (done for their gate).
create or replace function app.key2_signed_off(p_man uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from step_progress sp
    join program_steps ps on ps.id = sp.step_id
    join program_modules pm on pm.id = ps.module_id and pm.key = 'key_2'
   where sp.man_id = p_man and app.step_done(sp.status, ps.gate_type)
$$;

create or replace function app.key3_open(p_man uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select app.module_done(p_man, 'key_2')
      or (app.module_done(p_man, 'key_1') and app.key2_signed_off(p_man) >= app.key3_opens_at())
      -- Already in Key 3 (or past it): stays open.
      or exists (select 1 from profiles where id = p_man
                  and stage in ('key_3', 'certification_review', 'certified', 'ministry_eligible'))
$$;

-- Same as 0016 apart from the Key 3 message.
create or replace function app.lock_reason(p_sp uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare r record; b record; todo text;
begin
  select * into r from app.load_sp(p_sp);
  if (r.sp).status <> 'locked' then return null; end if;
  if r.mkey in ('key_3_part_1', 'key_3_part_2') and not app.key3_open((r.sp).man_id) then
    return 'Get ' || app.key3_opens_at() || ' of the 21 Key 2 items signed off first ('
           || app.key2_signed_off((r.sp).man_id) || ' signed off so far).';
  end if;
  if not app.module_open((r.sp).man_id, r.mkey) then
    return 'Finish ' || app.prev_key_label(r.mkey) || ' first.';
  end if;
  if (r.ps).helper->>'type' = 'worksheet' and not app.videos_done((r.sp).man_id, (r.ps).module_id) then
    return app.videos_first((r.ps).module_id);
  end if;
  if app.opens_together(r.mkey) then
    select string_agg('#' || ps.item_number, ', ' order by ps.order_no) into todo
      from program_steps ps
      join step_progress sp on sp.step_id = ps.id and sp.man_id = (r.sp).man_id
     where ps.module_id = (r.ps).module_id and ps.id <> (r.ps).id
       and app.blocks_next(sp.status, ps.helper);
    if todo is not null then return 'Finish your part of ' || todo || ' first.'; end if;
    return 'This item is locked.';
  end if;
  select ps.item_number, ps.title into b
    from program_steps ps
    left join step_progress sp on sp.step_id = ps.id and sp.man_id = (r.sp).man_id
   where ps.module_id = (r.ps).module_id and ps.order_no < (r.ps).order_no
     and app.blocks_next(coalesce(sp.status, 'locked'), ps.helper)
   order by ps.order_no limit 1;
  if b.title is not null then
    return 'Finish ' || coalesce('#' || b.item_number, 'the ' || b.title) || ' first.';
  end if;
  return 'This item is locked.';
end $$;

revoke execute on function app.key3_opens_at(), app.key2_signed_off(uuid), app.key3_open(uuid) from public, anon, authenticated;

select count(app.refresh_program(id)) from profiles where status = 'active' and deleted_at is null;
