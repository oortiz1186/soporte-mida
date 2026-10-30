-- NO EJECUTAR EN PRODUCCIÓN SIN AUTORIZACIÓN Y BACKUP.
-- Ejecutar DESPUÉS de la migración 001 y de validar 002.
-- Congelar fecha de corte si se requiere reproducibilidad.
begin;
insert into public.ticket_followups
(ticket_id, source_closed_at, due_at, original_advisor_user_id, advisor_user_id, status)
select t.id, t.closed_at, ((t.closed_at at time zone 'America/Mexico_City') + interval '6 months') at time zone 'America/Mexico_City',
       t.user_id::uuid,
       case when coalesce(a.active,false)=true then t.user_id::uuid else null end,
       case when coalesce(a.active,false)=true then 'scheduled' else 'needs_assignment' end
from public.tickets t
left join lateral (
  select bool_or(a.active = true) as active
  from public.advisors a where a.user_id = t.user_id::uuid
) a on true
where t.status_id = 3
  and t.closed_at is not null
  and (((t.closed_at at time zone 'America/Mexico_City') + interval '6 months') at time zone 'America/Mexico_City') > now()
on conflict (ticket_id, source_closed_at) do nothing;
commit;
-- No envía correos. LATERAL agrega asesores duplicados sin multiplicar tickets.
