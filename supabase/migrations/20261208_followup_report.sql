begin;
create function public.followup_report() returns jsonb language sql stable security invoker set search_path=public,pg_temp as $$
select jsonb_build_object(
 'statuses',coalesce((select jsonb_object_agg(status,n) from (select status,count(*) n from public.followups group by status) q),'{}'::jsonb),
 'outcomes',coalesce((select jsonb_object_agg(outcome,n) from (select outcome,count(*) n from public.followup_contacts group by outcome) q),'{}'::jsonb),
 'advisors',coalesce((select jsonb_agg(to_jsonb(q)) from (select a.id,a.name,count(f.id) total,count(f.id) filter(where f.status='completed') completed,count(f.id) filter(where f.status in ('scheduled','pending','rescheduled') and coalesce(f.next_contact_on,f.due_on)<(now() at time zone 'America/Mexico_City')::date) overdue from public.advisors a left join public.followups f on f.advisor_id=a.id group by a.id,a.name order by a.name) q),'[]'::jsonb)
);
$$;
revoke all on function public.followup_report() from public,anon,authenticated;
grant execute on function public.followup_report() to service_role;
commit;
