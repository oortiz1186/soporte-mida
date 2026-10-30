-- STAGING ONLY: requires 001_create.sql. No changes to existing tables.
-- Atomic activity creation and followup state transition.
begin;
create or replace function public.followups_record_activity(
  p_followup_id uuid,
  p_actor_user_id uuid,
  p_contact_method text,
  p_result text,
  p_notes text,
  p_next_contact_at timestamptz default null,
  p_expected_advisor_user_id uuid default null
) returns uuid
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  f public.ticket_followups%rowtype;
  new_activity_id uuid;
begin
  if p_contact_method not in ('phone','whatsapp','email','other')
     or p_result not in ('working_ok','opportunity','new_issue','no_answer','not_interested','other')
     or p_notes is null or length(trim(p_notes))=0 or length(p_notes)>4000 then
    raise exception 'invalid activity payload' using errcode='22023';
  end if;
  if p_result='no_answer' and p_next_contact_at is null then
    raise exception 'next contact required for no answer' using errcode='22023';
  end if;
  if p_next_contact_at is not null and p_next_contact_at<=now() then
    raise exception 'next contact must be in future' using errcode='22023';
  end if;
  select * into f from public.ticket_followups where id=p_followup_id for update;
  if not found then raise exception 'followup not found' using errcode='P0002'; end if;
  if p_expected_advisor_user_id is null or f.advisor_user_id is distinct from p_expected_advisor_user_id or p_actor_user_id is distinct from p_expected_advisor_user_id then
    raise exception 'advisor assignment changed' using errcode='42501';
  end if;
  if f.status in ('completed','canceled','needs_assignment') then
    raise exception 'followup not actionable' using errcode='23514';
  end if;
  insert into public.ticket_followup_activities
    (followup_id,actor_user_id,contact_method,result,notes,next_contact_at)
  values (p_followup_id,p_actor_user_id,p_contact_method,p_result,trim(p_notes),p_next_contact_at)
  returning id into new_activity_id;
  update public.ticket_followups set
    status=case when p_result='no_answer' or p_next_contact_at is not null
      then 'in_progress' else 'completed' end,
    next_contact_at=p_next_contact_at,
    completed_at=case when p_result='no_answer' or p_next_contact_at is not null
      then null else now() end,
    updated_at=now()
  where id=p_followup_id;
  return new_activity_id;
end $$;
revoke all on function public.followups_record_activity(uuid,uuid,text,text,text,timestamptz,uuid) from public,anon,authenticated;
grant execute on function public.followups_record_activity(uuid,uuid,text,text,text,timestamptz,uuid) to service_role;
commit;
