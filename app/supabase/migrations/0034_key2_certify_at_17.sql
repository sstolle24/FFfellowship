-- 0034: Key 2 (Detox-21) can be certified at 17 of the 21 signed off (Steven, Dec 2026).
-- Was: all 21 leader-initialed. Now the same 17 that opens Key 3 (0032), still
-- with a leader's confirmation. The other items stay open for him to finish.
-- With Key 2 certified, the certification packet opens once Key 3 is done.

create or replace function public.leader_certify_key2(p_man uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare ev jsonb := '[]'; n int;
begin
  if not app.is_leader() then perform app.fail('Leaders only.'); end if;
  if p_man = auth.uid() then perform app.fail('You cannot certify yourself.'); end if;
  n := app.key2_signed_off(p_man);
  if n < app.key3_opens_at() then
    perform app.fail('Only ' || n || ' of the 21 are signed off; ' || app.key3_opens_at() || ' are needed to certify Key 2.');
  end if;
  if app.award(p_man, 'detox21_certified', auth.uid()) then
    ev := ev || jsonb_build_object('type','milestone','man_id',p_man,'milestone','detox21_certified');
  end if;
  ev := ev || app.refresh_program(p_man);
  return jsonb_build_object('ok', true, 'events', ev);
end $$;
