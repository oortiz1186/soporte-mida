begin;
-- Claim one notification atomically; ambiguous SMTP attempts are never retried automatically.
create function public.claim_followup_email() returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare s public.followup_settings%rowtype; f record; k text; l uuid; local_now timestamp; payload jsonb;
begin
 perform pg_advisory_xact_lock(20261208,2);
 select * into strict s from public.followup_settings where id=true;
 local_now:=now() at time zone s.timezone;
 if not s.enabled or local_now::time<s.send_time then return null; end if;
 for f in select z.*,a.name,a.email from public.followups z join public.advisors a on a.id=z.advisor_id
 where a.active and nullif(trim(a.email),'') is not null and z.status in ('scheduled','pending','rescheduled')
 and coalesce(z.next_contact_on,z.due_on)<=local_now::date
 and exists(select 1 from public.followup_tickets ft where ft.followup_id=z.id)
 and not exists(select 1 from public.followup_tickets ft join public.tickets t on t.id=ft.ticket_id where ft.followup_id=z.id and (t.status_id is distinct from 3 or t.closed_at is distinct from ft.closed_at or t.user_id is distinct from a.user_id))
 and (select count(*) from public.followup_email_logs e join public.followups q on q.id=e.followup_id where q.advisor_id=z.advisor_id and e.kind<>'test' and (e.created_at at time zone s.timezone)::date=local_now::date)<s.daily_advisor_limit
 order by coalesce(z.next_contact_on,z.due_on),z.id for update of z skip locked
 loop
 k:=case when f.status='scheduled' then 'initial' else 'reminder' end;
 if k='reminder' and exists(select 1 from public.followup_email_logs e where e.followup_id=f.id and e.status in ('sending','unknown','failed')) then continue; end if;
 if k='reminder' and exists(select 1 from public.followup_email_logs e where e.followup_id=f.id and e.created_at>now()-make_interval(days=>s.reminder_days)) then continue; end if;
 l:=null;
 insert into public.followup_email_logs(followup_id,recipient,subject,kind,status,dedup_key)
 values(f.id,f.email,'Pendiente de preparación',k,'sending',f.id::text||':'||k||case when k='initial' then '' else ':'||local_now::date::text end)
 on conflict(dedup_key) do nothing returning id into l;
 if l is null then continue; end if;
 select jsonb_build_object('logId',l,'followupId',f.id,'kind',k,'email',f.email,'advisor',f.name,'dueOn',coalesce(f.next_contact_on,f.due_on),'tickets',jsonb_agg(jsonb_build_object('ticket',t.ticket_number,'company',t.company_name,'product',t.system_contpaqi,'closedOn',ft.closed_at) order by ft.closed_at)) into payload
 from public.followup_tickets ft join public.tickets t on t.id=ft.ticket_id where ft.followup_id=f.id;
 return payload;
 end loop;
 return null;
end $$;
create function public.finish_followup_email(p_log uuid,p_sent boolean,p_subject text) returns void language plpgsql security invoker set search_path=public,pg_temp as $$
declare e public.followup_email_logs%rowtype;
begin
 select * into strict e from public.followup_email_logs where id=p_log and status='sending' for update;
 update public.followup_email_logs set subject=p_subject,status=case when p_sent then 'sent' else 'unknown' end,sent_at=case when p_sent then now() else null end,error_message=case when p_sent then null else 'Aceptación SMTP no confirmada' end where id=p_log;
 if p_sent and e.kind='initial' then update public.followups set status='pending' where id=e.followup_id and status='scheduled'; end if;
end $$;
revoke all on function public.claim_followup_email() from public,anon,authenticated;
revoke all on function public.finish_followup_email(uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.claim_followup_email() to service_role;
grant execute on function public.finish_followup_email(uuid,boolean,text) to service_role;
commit;
