begin;
alter table public.followup_settings add column historical_cutoff timestamptz not null default now();
create function public.generate_support_followups()
returns integer language plpgsql security invoker set search_path=public,pg_temp as $$
declare s public.followup_settings%rowtype; t record; f uuid; n integer:=0;
begin
 perform pg_advisory_xact_lock(20261208,1);
 select * into strict s from public.followup_settings where id=true;
 for t in
 select x.id,x.company_id,x.contact_id,x.closed_at,x.system_contpaqi,a.id as advisor_id,
 ((x.closed_at at time zone s.timezone)::date + make_interval(months=>s.interval_months))::date as due
 from public.tickets x join public.advisors a on a.user_id=x.user_id
 where x.status_id=3 and x.closed_at is not null and a.active=true
 and nullif(trim(a.email),'') is not null
 and (select count(*) from public.advisors b where b.user_id=x.user_id and b.active=true)=1
 and (s.include_historical or x.closed_at>=s.historical_cutoff)
 and not exists(select 1 from public.followup_tickets ft where ft.ticket_id=x.id and ft.closed_at=x.closed_at)
 order by x.closed_at,x.id
 loop
 f:=null;
 if s.grouping_mode<>'ticket' and t.company_id is not null then
 select z.id into f from public.followups z
 where z.company_id=t.company_id and z.advisor_id=t.advisor_id
 and z.contact_id is not distinct from t.contact_id
 and z.due_on=t.due and z.status='scheduled'
 and (s.grouping_mode='company' or exists(select 1 from public.followup_tickets ft join public.tickets x on x.id=ft.ticket_id where ft.followup_id=z.id and x.system_contpaqi is not distinct from t.system_contpaqi))
 order by z.id limit 1;
 end if;
 if f is null then
 insert into public.followups(advisor_id,company_id,contact_id,due_on) values(t.advisor_id,t.company_id,t.contact_id,t.due) returning id into f;
 end if;
 insert into public.followup_tickets(followup_id,ticket_id,closed_at) values(f,t.id,t.closed_at);
 n:=n+1;
 end loop;
 return n;
end $$;
revoke all on function public.generate_support_followups() from public,anon,authenticated;
grant execute on function public.generate_support_followups() to service_role;
commit;
