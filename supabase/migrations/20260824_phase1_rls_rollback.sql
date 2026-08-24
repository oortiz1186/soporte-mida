begin;

-- Rollback de 20260824_phase1_rls_hardening.sql
-- Restaura las policies observadas antes del hardening.

-- advisors
drop policy if exists "Active advisors can read advisors" on public.advisors;
drop policy if exists "Admins can insert advisors" on public.advisors;
drop policy if exists "Admins can update advisors" on public.advisors;
drop policy if exists "Admins can delete advisors" on public.advisors;
create policy "Allow authenticated users read advisors" on public.advisors for select to authenticated using (true);
create policy "Allow authenticated users insert advisors" on public.advisors for insert to authenticated with check (true);
create policy "Allow authenticated users update advisors" on public.advisors for update to authenticated using (true) with check (true);
create policy "Allow authenticated users delete advisors" on public.advisors for delete to authenticated using (true);

-- tickets
drop policy if exists "Active advisors can create allowed tickets" on public.tickets;
drop policy if exists "Advisors can read allowed tickets" on public.tickets;
drop policy if exists "Advisors can update allowed tickets" on public.tickets;
create policy "Authenticated users can create tickets" on public.tickets for insert to authenticated with check (true);
create policy "Authenticated users can read tickets" on public.tickets for select to authenticated using (true);
create policy "Authenticated users can update tickets" on public.tickets for update to authenticated using (true) with check (true);

-- ticket_activity
drop policy if exists "Advisors can read allowed ticket activity" on public.ticket_activity;
drop policy if exists "Advisors can insert allowed ticket activity" on public.ticket_activity;
create policy "read ticket activity" on public.ticket_activity for select to authenticated using (true);
create policy "insert ticket activity" on public.ticket_activity for insert to authenticated with check (true);

-- ticket_comments
drop policy if exists "Advisors can read allowed ticket comments" on public.ticket_comments;
drop policy if exists "Advisors can insert allowed ticket comments" on public.ticket_comments;
create policy "Allow authenticated users to read ticket comments" on public.ticket_comments for select to authenticated using (true);
create policy "Allow authenticated users to insert ticket comments" on public.ticket_comments for insert to authenticated with check (true);

-- ticket_attachments
drop policy if exists "Advisors can read allowed ticket attachments" on public.ticket_attachments;
drop policy if exists "Advisors can insert allowed ticket attachments" on public.ticket_attachments;
drop policy if exists "Advisors can delete allowed ticket attachments" on public.ticket_attachments;
create policy "Authenticated users can read ticket attachments" on public.ticket_attachments for select to authenticated using (true);
create policy "Authenticated users can insert ticket attachments" on public.ticket_attachments for insert to authenticated with check (true);
create policy "Authenticated users can delete ticket attachments" on public.ticket_attachments for delete to authenticated using (true);

-- company_contacts_backup
drop policy if exists "Active advisors insert company contacts" on public.company_contacts_backup;
drop policy if exists "Active advisors read company contacts" on public.company_contacts_backup;
drop policy if exists "Active advisors update company contacts" on public.company_contacts_backup;
create policy "Allow authenticated insert company contacts" on public.company_contacts_backup for insert to authenticated with check (true);
create policy "Allow authenticated read company contacts" on public.company_contacts_backup for select to authenticated using (true);
create policy "Allow authenticated update company contacts" on public.company_contacts_backup for update to authenticated using (true) with check (true);

-- contact_companies
drop policy if exists "Active advisors insert contact_companies" on public.contact_companies;
drop policy if exists "Active advisors read contact_companies" on public.contact_companies;
drop policy if exists "Active advisors update contact_companies" on public.contact_companies;
create policy "Allow insert contact_companies" on public.contact_companies for insert to authenticated with check (true);
create policy "Allow read contact_companies" on public.contact_companies for select to authenticated using (true);
create policy "Allow update contact_companies" on public.contact_companies for update to authenticated using (true) with check (true);

-- contacts
drop policy if exists "Active advisors insert contacts" on public.contacts;
drop policy if exists "Active advisors read contacts" on public.contacts;
drop policy if exists "Active advisors update contacts" on public.contacts;
create policy "Allow insert contacts" on public.contacts for insert to authenticated with check (true);
create policy "Allow read contacts" on public.contacts for select to authenticated using (true);
create policy "Allow update contacts" on public.contacts for update to authenticated using (true) with check (true);

-- ticket_companies
drop policy if exists "Active advisors insert ticket_companies" on public.ticket_companies;
drop policy if exists "Active advisors read ticket_companies" on public.ticket_companies;
drop policy if exists "Admins update ticket_companies" on public.ticket_companies;
create policy "Allow authenticated insert ticket_companies" on public.ticket_companies for insert to authenticated with check (true);
create policy "Allow authenticated read ticket_companies" on public.ticket_companies for select to authenticated using (true);
create policy "Allow admin update ticket_companies" on public.ticket_companies for update to authenticated using ((exists (select 1 from public.advisors where advisors.user_id = auth.uid() and advisors.role = 'admin' and advisors.active = true))) with check (true);

-- ticket_contact_channels
drop policy if exists "Active advisors insert ticket_contact_channels" on public.ticket_contact_channels;
drop policy if exists "Active advisors read ticket_contact_channels" on public.ticket_contact_channels;
drop policy if exists "Admins update ticket_contact_channels" on public.ticket_contact_channels;
create policy "Allow authenticated insert ticket_contact_channels" on public.ticket_contact_channels for insert to authenticated with check (true);
create policy "Allow authenticated read ticket_contact_channels" on public.ticket_contact_channels for select to authenticated using (true);
create policy "Allow admin update ticket_contact_channels" on public.ticket_contact_channels for update to authenticated using ((exists (select 1 from public.advisors where advisors.user_id = auth.uid() and advisors.role = 'admin' and advisors.active = true))) with check (true);

-- ticket_systems
drop policy if exists "Active advisors insert ticket_systems" on public.ticket_systems;
drop policy if exists "Active advisors read ticket_systems" on public.ticket_systems;
drop policy if exists "Admins update ticket_systems" on public.ticket_systems;
create policy "Allow authenticated insert ticket_systems" on public.ticket_systems for insert to authenticated with check (true);
create policy "Allow authenticated read ticket_systems" on public.ticket_systems for select to authenticated using (true);
create policy "Allow admin update ticket_systems" on public.ticket_systems for update to authenticated using ((exists (select 1 from public.advisors where advisors.user_id = auth.uid() and advisors.role = 'admin' and advisors.active = true))) with check (true);

-- system_settings
drop policy if exists "Active advisors read system settings" on public.system_settings;
drop policy if exists "Admins update system settings" on public.system_settings;
create policy "Read system settings" on public.system_settings for select to authenticated using (true);
create policy "Admin update system settings" on public.system_settings for update to authenticated using ((exists (select 1 from public.advisors where advisors.user_id = auth.uid() and advisors.role = 'admin' and advisors.active = true))) with check (true);

-- storage branding
drop policy if exists "Admins delete branding" on storage.objects;
drop policy if exists "Admins update branding" on storage.objects;
drop policy if exists "Admins upload branding" on storage.objects;
create policy "Allow authenticated delete branding" on storage.objects for delete to authenticated using (bucket_id = 'branding');
create policy "Allow authenticated update branding" on storage.objects for update to authenticated using (bucket_id = 'branding') with check (bucket_id = 'branding');
create policy "Allow authenticated upload branding" on storage.objects for insert to authenticated with check (bucket_id = 'branding');

-- storage ticket-files
drop policy if exists "Advisors read allowed ticket files" on storage.objects;
drop policy if exists "Advisors upload allowed ticket files" on storage.objects;
drop policy if exists "Advisors delete allowed ticket files" on storage.objects;
create policy "Authenticated users can read ticket files" on storage.objects for select to authenticated using (bucket_id = 'ticket-files');
create policy "Authenticated users can upload ticket files" on storage.objects for insert to authenticated with check (bucket_id = 'ticket-files');
create policy "Authenticated users can delete ticket files" on storage.objects for delete to authenticated using (bucket_id = 'ticket-files');

-- Helpers creados por la migración.
drop function if exists public.can_create_ticket_for(text);
drop function if exists public.can_access_ticket(text);
drop function if exists public.is_active_admin();
drop function if exists public.is_active_advisor();

commit;
