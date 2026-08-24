-- Ejecutar DESPUÉS de 20260824_phase1_rls_hardening.sql.
-- Solo lectura: no modifica datos ni policies.

select
  schemaname,
  tablename,
  policyname,
  roles,
  cmd,
  qual as using_expression,
  with_check
from pg_policies
where schemaname in ('public', 'storage')
  and tablename in (
    'advisors',
    'tickets',
    'ticket_activity',
    'ticket_comments',
    'ticket_attachments',
    'company_contacts_backup',
    'contact_companies',
    'contacts',
    'ticket_companies',
    'ticket_contact_channels',
    'ticket_systems',
    'system_settings',
    'objects'
  )
order by schemaname, tablename, policyname;

-- Comprobar que las funciones auxiliares existen y no son ejecutables por anon/public.
select
  n.nspname as schema_name,
  p.proname as function_name,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_can_execute,
  has_function_privilege('anon', p.oid, 'EXECUTE') as anon_can_execute,
  has_function_privilege('public', p.oid, 'EXECUTE') as public_can_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'is_active_advisor',
    'is_active_admin',
    'can_access_ticket',
    'can_create_ticket_for'
  )
order by p.proname;
