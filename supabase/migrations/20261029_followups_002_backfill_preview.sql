-- SOLO LECTURA. Ejecutar para validar elegibilidad antes del backfill.
-- Ajustar tipos si tickets.id o tickets.user_id no son UUID.
with eligible as (
 select t.id,t.ticket_number,t.user_id,t.closed_at,
        t.closed_at + interval '6 months' as due_at
 from public.tickets t
 where t.status_id = 3
   and t.closed_at is not null
   and t.closed_at + interval '6 months' > now()
)
select count(*) as eligible_tickets,
       count(*) filter (where user_id is null) as without_advisor,
       min(due_at) as first_due,
       max(due_at) as last_due
from eligible;

-- Previsualización de 100 registros; no inserta.
select t.id,t.ticket_number,t.user_id,t.closed_at,
       t.closed_at + interval '6 months' as due_at
from public.tickets t
where t.status_id=3 and t.closed_at is not null
  and t.closed_at + interval '6 months' > now()
order by due_at asc
limit 100;
