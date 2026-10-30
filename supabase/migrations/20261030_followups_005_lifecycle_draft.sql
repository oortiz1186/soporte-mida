-- BORRADOR PARA STAGING. NO EJECUTAR EN PRODUCCION.
-- Requiere 20261029_followups_001_create.sql y pruebas de regresión.
-- Objetivo: sincronizar seguimientos al cerrar/reabrir tickets.
begin;

create or replace function public.followups_preserve_ticket_closure()
returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
  if old.status_id = 3 and new.status_id = 3 then
    new.closed_at := old.closed_at;
  elsif old.status_id is distinct from 3 and new.status_id = 3 then
    -- La fecha la establece el servidor de BD, no el navegador.
    new.closed_at := clock_timestamp();
  elsif old.status_id = 3 and new.status_id is distinct from 3 then
    new.closed_at := null;
  end if;
  return new;
end $$;

create or replace function public.followups_sync_ticket_lifecycle()
returns trigger language plpgsql security definer
set search_path=public,pg_temp as $$
declare
  assigned_active boolean;
begin
  if old.status_id is distinct from 3 and new.status_id = 3 then
    select exists(select 1 from public.advisors a
      where a.user_id=new.user_id and a.active=true)
      into assigned_active;
    insert into public.ticket_followups
      (ticket_id,source_closed_at,due_at,original_advisor_user_id,advisor_user_id,status)
    values (new.id,new.closed_at,((new.closed_at at time zone 'America/Mexico_City') + interval '6 months') at time zone 'America/Mexico_City',
      new.user_id,case when assigned_active then new.user_id else null end,
      case when assigned_active then 'scheduled' else 'needs_assignment' end)
    on conflict (ticket_id,source_closed_at) do nothing;
  elsif old.status_id = 3 and new.status_id is distinct from 3 then
    update public.ticket_followups
       set status='canceled',updated_at=now()
     where ticket_id=new.id
       and source_closed_at=old.closed_at
       and status in ('scheduled','pending','in_progress','needs_assignment');
  end if;
  return null;
end $$;

-- Trigger de normalización: BEFORE UPDATE; no toca inserción de tickets.
create trigger followups_preserve_closed_at
before update of status_id,closed_at on public.tickets
for each row execute function public.followups_preserve_ticket_closure();

create trigger followups_sync_lifecycle
after update of status_id on public.tickets
for each row when (old.status_id is distinct from new.status_id)
execute function public.followups_sync_ticket_lifecycle();

commit;

-- NOTAS:
-- 1) No usar CREATE OR REPLACE TRIGGER sin inspeccionar triggers reales.
-- 2) Un ticket creado directamente como cerrado (INSERT status_id=3) no queda cubierto.
-- 3) Reasignaciones después del cierre requieren regla explícita y auditoría.
-- 4) Seguridad: la función SECURITY DEFINER debe ser propiedad de un rol confiable.
-- 5) No aplicar hasta probar RLS, concurrencia, cierres desde todas las rutas y cron desactivado.
