-- SOLO para staging o antes de tener datos reales. Destructivo.
-- Para rollback de producción, preferir desactivar feature flags y conservar datos.
begin;
drop table if exists public.followup_notification_logs;
drop table if exists public.ticket_followup_activities;
drop table if exists public.ticket_followups;
commit;
