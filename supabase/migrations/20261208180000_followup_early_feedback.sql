begin;
-- Atomic feedback; callable only by the trusted backend.
create or replace function public.record_followup_feedback(p_user uuid,p_followup uuid,p_channel text,p_outcome text,p_notes text,p_next date)
returns void language plpgsql security invoker set search_path=public,pg_temp as $$
declare a uuid; f public.followups%rowtype;
begin
 select id into strict a from public.advisors where user_id=p_user and active=true;
 select * into strict f from public.followups where id=p_followup and advisor_id=a for update;
 if f.status not in ('scheduled','pending','rescheduled') then raise exception 'Seguimiento no disponible'; end if;
 if exists(select 1 from public.followup_email_logs where followup_id=f.id and status in ('sending','unknown')) then raise exception 'Envío en proceso o pendiente de conciliación'; end if;
 if p_notes is null or length(trim(p_notes))=0 or length(p_notes)>5000 then raise exception 'Comentarios inválidos'; end if;
 if p_outcome in ('no_answer','contact_again') and (p_next is null or p_next <= (now() at time zone 'America/Mexico_City')::date) then raise exception 'Fecha futura requerida'; end if;
 insert into public.followup_contacts(followup_id,advisor_id,channel,outcome,notes) values(p_followup,a,p_channel,p_outcome,p_notes);
 update public.followups set status=case when p_outcome in ('no_answer','contact_again') then 'rescheduled' else 'completed' end,
 next_contact_on=case when p_outcome in ('no_answer','contact_again') then p_next else null end,
 completed_at=case when p_outcome in ('no_answer','contact_again') then null else now() end where id=p_followup;
end $$;
revoke all on function public.record_followup_feedback(uuid,uuid,text,text,text,date) from public,anon,authenticated;
grant execute on function public.record_followup_feedback(uuid,uuid,text,text,text,date) to service_role;
commit;
