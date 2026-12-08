begin;
create table public.followup_email_reconciliations(id uuid primary key default gen_random_uuid(),log_id uuid not null references public.followup_email_logs(id),actor uuid not null,decision text not null check(decision in ('sent','failed')),reason text not null,created_at timestamptz not null default now());
alter table public.followup_email_reconciliations enable row level security;
revoke all on public.followup_email_reconciliations from public,anon,authenticated;
grant select,insert on public.followup_email_reconciliations to service_role;
create function public.reconcile_followup_email(p_id uuid,p_actor uuid,p_decision text,p_reason text) returns void language plpgsql security invoker set search_path=public,pg_temp as $$
declare e public.followup_email_logs%rowtype;
begin
select * into strict e from public.followup_email_logs where id=p_id for update;
if (e.status<>'unknown' and not(e.status='sending' and e.created_at<now()-interval '15 minutes')) or p_decision not in ('sent','failed') or length(trim(coalesce(p_reason,''))) not between 1 and 1000 then raise exception 'Conciliación inválida'; end if;
insert into public.followup_email_reconciliations(log_id,actor,decision,reason) values(p_id,p_actor,p_decision,trim(p_reason));
update public.followup_email_logs set status=p_decision,error_message='Conciliado manualmente',sent_at=case when p_decision='sent' then now() else null end where id=p_id;
if p_decision='sent' and e.kind='initial' then update public.followups set status='pending' where id=e.followup_id and status='scheduled'; end if;
end $$;
revoke all on function public.reconcile_followup_email(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.reconcile_followup_email(uuid,uuid,text,text) to service_role;
commit;
