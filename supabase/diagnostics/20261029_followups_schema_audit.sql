-- Diagnóstico de solo lectura. No modifica producción.
-- Ejecutar en Supabase SQL Editor y exportar resultados (sin secretos).
select table_name,column_name,data_type,udt_name,is_nullable
from information_schema.columns
where table_schema='public'
and table_name in ('tickets','advisors','ticket_followups','ticket_followup_activities')
and column_name in ('id','user_id','status_id','closed_at','active','role','ticket_number','created_at')
order by table_name,ordinal_position;

select conrelid::regclass::text as table_name,conname,
       pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid in ('public.tickets'::regclass,'public.advisors'::regclass)
order by table_name,conname;

select event_object_table,trigger_name,action_timing,event_manipulation,
       action_statement
from information_schema.triggers
where event_object_schema='public'
and event_object_table='tickets'
order by trigger_name;

select status_id,count(*) as total,
 count(*) filter (where closed_at is null) as without_closed_at
from public.tickets
group by status_id order by status_id;

select count(*) as eligible_now,
 count(*) filter (where user_id is null) as without_assignee,
 min(closed_at + interval '6 months') as earliest_due,
 max(closed_at + interval '6 months') as latest_due
from public.tickets
where status_id=3 and closed_at is not null
and closed_at + interval '6 months' > now();

select a.user_id,count(*) as duplicates
from public.advisors a
where a.user_id is not null
group by a.user_id having count(*)>1;
