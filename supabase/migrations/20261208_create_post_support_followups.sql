-- Initial additive schema. Apply only after review and backup.
begin;
create table public.followup_settings (
 id boolean primary key default true check (id),
 enabled boolean not null default false,
 interval_months integer not null default 6 check (interval_months between 1 and 36),
 include_historical boolean not null default true,
 send_time time not null default '09:00',
 timezone text not null default 'America/Mexico_City',
 daily_advisor_limit integer not null default 10 check (daily_advisor_limit between 1 and 100),
 reminder_days integer not null default 7 check (reminder_days between 1 and 90),
 grouping_mode text not null default 'company' check (grouping_mode in ('company','company_product','ticket')),
 updated_at timestamptz not null default now()
);
insert into public.followup_settings default values;
create table public.followups (
 id uuid primary key default gen_random_uuid(),
 advisor_id uuid not null references public.advisors(id),
 company_id uuid references public.ticket_companies(id),
 contact_id uuid references public.contacts(id),
 due_on date not null,
 status text not null default 'scheduled' check (status in ('scheduled','pending','rescheduled','completed','cancelled')),
 next_contact_on date,
 created_at timestamptz not null default now(),
 completed_at timestamptz
);
create table public.followup_tickets (
 followup_id uuid not null references public.followups(id),
 ticket_id uuid not null references public.tickets(id),
 closed_at timestamptz not null,
 primary key (ticket_id, closed_at)
);
create table public.followup_contacts (
 id uuid primary key default gen_random_uuid(),
 followup_id uuid not null references public.followups(id),
 advisor_id uuid not null references public.advisors(id),
 channel text not null check (channel in ('phone','whatsapp','email','other')),
 outcome text not null check (outcome in ('satisfied','needs_support','quote','no_answer','not_interested','contact_again')),
 notes text not null check (length(trim(notes)) > 0),
 created_at timestamptz not null default now()
);
create table public.followup_email_templates (
 template_key text primary key check (template_key in ('initial','reminder')),
 subject text not null,
 body text not null,
 updated_at timestamptz not null default now()
);
insert into public.followup_email_templates values
 ('initial','[MIDA] Seguimiento de soporte pendiente','Hola {{advisor}}, es momento de contactar a {{company}} para conocer su experiencia y detectar nuevas necesidades.',now()),
 ('reminder','[MIDA] Recordatorio de seguimiento','Hola {{advisor}}, tienes un seguimiento pendiente de {{company}}.',now());
create table public.followup_email_logs (
 id uuid primary key default gen_random_uuid(),
 followup_id uuid references public.followups(id),
 recipient text not null,
 subject text not null,
 kind text not null check (kind in ('initial','reminder','test')),
 status text not null default 'queued' check (status in ('queued','sending','sent','failed','unknown')),
 dedup_key text not null unique,
 error_message text,
 created_at timestamptz not null default now(),
 sent_at timestamptz
);
create index followups_due_idx on public.followups(status,due_on,advisor_id);
create index followup_tickets_group_idx on public.followup_tickets(followup_id);
create index followup_contacts_group_idx on public.followup_contacts(followup_id,created_at);
-- Server-only access until authenticated endpoints and role hardening are implemented.
do $$ declare t text; begin
 foreach t in array array['followup_settings','followups','followup_tickets','followup_contacts','followup_email_templates','followup_email_logs'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public, anon, authenticated',t);
 execute format('grant select, insert, update, delete on public.%I to service_role',t);
 end loop;
end $$;
commit;
