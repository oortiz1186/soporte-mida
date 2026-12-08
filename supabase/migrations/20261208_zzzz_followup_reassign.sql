begin;
create table public.followup_reassignments(id uuid primary key default gen_random_uuid(),followup_id uuid not null references public.followups(id),previous_advisor uuid not null references public.advisors(id),new_advisor uuid not null references public.advisors(id),actor uuid not null,reason text not null,created_at timestamptz not null default now());
alter table public.followup_reassignments enable row level security;
revoke all on public.followup_reassignments from public,anon,authenticated;
grant select,insert on public.followup_reassignments to service_role;
create function public.reassign_followup(p_id uuid,p_advisor uuid,p_actor uuid,p_reason text) returns void language plpgsql security invoker set search_path=public,pg_temp as $$
declare f public.followups%rowtype;
begin
select * into strict f from public.followups where id=p_id for update;
if f.status not in ('pending','rescheduled') or f.advisor_id=p_advisor or length(trim(coalesce(p_reason,''))) not between 1 and 1000 then raise exception 'Reasignación inválida'; end if;
if not exists(select 1 from public.advisors where id=p_advisor and active and user_id is not null and nullif(trim(email),'') is not null) then raise exception 'Asesor inválido'; end if;
if exists(select 1 from public.followup_email_logs where followup_id=p_id and status in ('sending','unknown')) then raise exception 'Envío pendiente de conciliación'; end if;
insert into public.followup_reassignments(followup_id,previous_advisor,new_advisor,actor,reason) values(p_id,f.advisor_id,p_advisor,p_actor,trim(p_reason));
update public.followups set advisor_id=p_advisor where id=p_id;
end $$;
revoke all on function public.reassign_followup(uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.reassign_followup(uuid,uuid,uuid,text) to service_role;
commit;
