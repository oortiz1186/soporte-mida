begin;

-- Helpers centralizados. SECURITY DEFINER evita recursión de RLS al consultar advisors/tickets.
create or replace function public.is_active_advisor()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.advisors a
    where a.user_id = auth.uid()
      and a.active = true
  );
$$;

create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.advisors a
    where a.user_id = auth.uid()
      and a.active = true
      and a.role = 'admin'
  );
$$;

create or replace function public.can_access_ticket(p_ticket_id text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.tickets t
    where t.id::text = p_ticket_id
      and (
        public.is_active_admin()
        or (
          public.is_active_advisor()
          and t.user_id = auth.uid()
        )
      )
  );
$$;

create or replace function public.can_create_ticket_for(p_user_id text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    public.is_active_admin()
    or (
      public.is_active_advisor()
      and p_user_id is not null
      and p_user_id = auth.uid()::text
    );
$$;

revoke all on function public.is_active_advisor() from public;
revoke all on function public.is_active_admin() from public;
revoke all on function public.can_access_ticket(text) from public;
revoke all on function public.can_create_ticket_for(text) from public;
grant execute on function public.is_active_advisor() to authenticated;
grant execute on function public.is_active_admin() to authenticated;
grant execute on function public.can_access_ticket(text) to authenticated;
grant execute on function public.can_create_ticket_for(text) to authenticated;

-- advisors: lectura para asesores activos; escrituras solo admin.
drop policy if exists "Allow authenticated users delete advisors" on public.advisors;
drop policy if exists "Allow authenticated users insert advisors" on public.advisors;
drop policy if exists "Allow authenticated users read advisors" on public.advisors;
drop policy if exists "Allow authenticated users update advisors" on public.advisors;

create policy "Active advisors can read advisors"
on public.advisors for select to authenticated
using (public.is_active_advisor());

create policy "Admins can insert advisors"
on public.advisors for insert to authenticated
with check (public.is_active_admin());

create policy "Admins can update advisors"
on public.advisors for update to authenticated
using (public.is_active_admin())
with check (public.is_active_admin());

create policy "Admins can delete advisors"
on public.advisors for delete to authenticated
using (public.is_active_admin());

-- tickets: admin ve todo; soporte solo lo asignado a su auth.uid().
drop policy if exists "Authenticated users can create tickets" on public.tickets;
drop policy if exists "Authenticated users can read tickets" on public.tickets;
drop policy if exists "Authenticated users can update tickets" on public.tickets;

create policy "Active advisors can create allowed tickets"
on public.tickets for insert to authenticated
with check (public.can_create_ticket_for(user_id::text));

create policy "Advisors can read allowed tickets"
on public.tickets for select to authenticated
using (public.can_access_ticket(id::text));

create policy "Advisors can update allowed tickets"
on public.tickets for update to authenticated
using (public.can_access_ticket(id::text))
with check (public.can_access_ticket(id::text));

-- Actividad, comentarios y metadatos de adjuntos heredan permiso del ticket padre.
drop policy if exists "insert ticket activity" on public.ticket_activity;
drop policy if exists "read ticket activity" on public.ticket_activity;
create policy "Advisors can read allowed ticket activity"
on public.ticket_activity for select to authenticated
using (public.can_access_ticket(ticket_id::text));
create policy "Advisors can insert allowed ticket activity"
on public.ticket_activity for insert to authenticated
with check (public.can_access_ticket(ticket_id::text));

drop policy if exists "Allow authenticated users to insert ticket comments" on public.ticket_comments;
drop policy if exists "Allow authenticated users to read ticket comments" on public.ticket_comments;
create policy "Advisors can read allowed ticket comments"
on public.ticket_comments for select to authenticated
using (public.can_access_ticket(ticket_id::text));
create policy "Advisors can insert allowed ticket comments"
on public.ticket_comments for insert to authenticated
with check (public.can_access_ticket(ticket_id::text));

drop policy if exists "Authenticated users can delete ticket attachments" on public.ticket_attachments;
drop policy if exists "Authenticated users can insert ticket attachments" on public.ticket_attachments;
drop policy if exists "Authenticated users can read ticket attachments" on public.ticket_attachments;
create policy "Advisors can read allowed ticket attachments"
on public.ticket_attachments for select to authenticated
using (public.can_access_ticket(ticket_id::text));
create policy "Advisors can insert allowed ticket attachments"
on public.ticket_attachments for insert to authenticated
with check (public.can_access_ticket(ticket_id::text));
create policy "Advisors can delete allowed ticket attachments"
on public.ticket_attachments for delete to authenticated
using (public.can_access_ticket(ticket_id::text));

-- Catálogos operativos: se conserva la funcionalidad actual, pero se bloquean cuentas inactivas.
drop policy if exists "Allow authenticated insert company contacts" on public.company_contacts_backup;
drop policy if exists "Allow authenticated read company contacts" on public.company_contacts_backup;
drop policy if exists "Allow authenticated update company contacts" on public.company_contacts_backup;
create policy "Active advisors insert company contacts" on public.company_contacts_backup for insert to authenticated with check (public.is_active_advisor());
create policy "Active advisors read company contacts" on public.company_contacts_backup for select to authenticated using (public.is_active_advisor());
create policy "Active advisors update company contacts" on public.company_contacts_backup for update to authenticated using (public.is_active_advisor()) with check (public.is_active_advisor());

drop policy if exists "Allow insert contact_companies" on public.contact_companies;
drop policy if exists "Allow read contact_companies" on public.contact_companies;
drop policy if exists "Allow update contact_companies" on public.contact_companies;
create policy "Active advisors insert contact_companies" on public.contact_companies for insert to authenticated with check (public.is_active_advisor());
create policy "Active advisors read contact_companies" on public.contact_companies for select to authenticated using (public.is_active_advisor());
create policy "Active advisors update contact_companies" on public.contact_companies for update to authenticated using (public.is_active_advisor()) with check (public.is_active_advisor());

drop policy if exists "Allow insert contacts" on public.contacts;
drop policy if exists "Allow read contacts" on public.contacts;
drop policy if exists "Allow update contacts" on public.contacts;
create policy "Active advisors insert contacts" on public.contacts for insert to authenticated with check (public.is_active_advisor());
create policy "Active advisors read contacts" on public.contacts for select to authenticated using (public.is_active_advisor());
create policy "Active advisors update contacts" on public.contacts for update to authenticated using (public.is_active_advisor()) with check (public.is_active_advisor());

-- Catálogos de tickets: lectura/alta para asesores activos; actualización solo admin.
drop policy if exists "Allow authenticated insert ticket_companies" on public.ticket_companies;
drop policy if exists "Allow authenticated read ticket_companies" on public.ticket_companies;
drop policy if exists "Allow admin update ticket_companies" on public.ticket_companies;
create policy "Active advisors insert ticket_companies" on public.ticket_companies for insert to authenticated with check (public.is_active_advisor());
create policy "Active advisors read ticket_companies" on public.ticket_companies for select to authenticated using (public.is_active_advisor());
create policy "Admins update ticket_companies" on public.ticket_companies for update to authenticated using (public.is_active_admin()) with check (public.is_active_admin());

drop policy if exists "Allow authenticated insert ticket_contact_channels" on public.ticket_contact_channels;
drop policy if exists "Allow authenticated read ticket_contact_channels" on public.ticket_contact_channels;
drop policy if exists "Allow admin update ticket_contact_channels" on public.ticket_contact_channels;
create policy "Active advisors insert ticket_contact_channels" on public.ticket_contact_channels for insert to authenticated with check (public.is_active_advisor());
create policy "Active advisors read ticket_contact_channels" on public.ticket_contact_channels for select to authenticated using (public.is_active_advisor());
create policy "Admins update ticket_contact_channels" on public.ticket_contact_channels for update to authenticated using (public.is_active_admin()) with check (public.is_active_admin());

drop policy if exists "Allow authenticated insert ticket_systems" on public.ticket_systems;
drop policy if exists "Allow authenticated read ticket_systems" on public.ticket_systems;
drop policy if exists "Allow admin update ticket_systems" on public.ticket_systems;
create policy "Active advisors insert ticket_systems" on public.ticket_systems for insert to authenticated with check (public.is_active_advisor());
create policy "Active advisors read ticket_systems" on public.ticket_systems for select to authenticated using (public.is_active_advisor());
create policy "Admins update ticket_systems" on public.ticket_systems for update to authenticated using (public.is_active_admin()) with check (public.is_active_admin());

-- system_settings: conserva SELECT para compatibilidad de la UI actual; limita a asesores activos.
-- IMPORTANTE: esta fase NO revoca SELECT de smtp_password porque la UI actual todavía solicita esa columna.
-- Los endpoints server-side ya conservan el secreto sin depender del valor enviado por el navegador.
-- En fase 2 se elimina smtp_password del SELECT del componente y luego se revoca esa columna a authenticated.
drop policy if exists "Read system settings" on public.system_settings;
drop policy if exists "Admin update system settings" on public.system_settings;
create policy "Active advisors read system settings"
on public.system_settings for select to authenticated
using (public.is_active_advisor());
create policy "Admins update system settings"
on public.system_settings for update to authenticated
using (public.is_active_admin())
with check (public.is_active_admin());

-- Storage: branding sigue siendo público de lectura, pero solo admin escribe.
drop policy if exists "Allow authenticated delete branding" on storage.objects;
drop policy if exists "Allow authenticated update branding" on storage.objects;
drop policy if exists "Allow authenticated upload branding" on storage.objects;
create policy "Admins delete branding"
on storage.objects for delete to authenticated
using (bucket_id = 'branding' and public.is_active_admin());
create policy "Admins update branding"
on storage.objects for update to authenticated
using (bucket_id = 'branding' and public.is_active_admin())
with check (bucket_id = 'branding' and public.is_active_admin());
create policy "Admins upload branding"
on storage.objects for insert to authenticated
with check (bucket_id = 'branding' and public.is_active_admin());

-- ticket-files: el primer segmento del objeto es el ticketId según la app.
drop policy if exists "Authenticated users can delete ticket files" on storage.objects;
drop policy if exists "Authenticated users can read ticket files" on storage.objects;
drop policy if exists "Authenticated users can upload ticket files" on storage.objects;
create policy "Advisors read allowed ticket files"
on storage.objects for select to authenticated
using (
  bucket_id = 'ticket-files'
  and public.can_access_ticket(split_part(name, '/', 1))
);
create policy "Advisors upload allowed ticket files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'ticket-files'
  and public.can_access_ticket(split_part(name, '/', 1))
);
create policy "Advisors delete allowed ticket files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'ticket-files'
  and public.can_access_ticket(split_part(name, '/', 1))
);

commit;
