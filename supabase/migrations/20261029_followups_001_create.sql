-- DISEÑO: ejecutar SOLO en staging tras verificar esquema.
-- Migración aditiva, sin envío de correo, sin triggers ni cambios en tickets existentes.
begin;

create table if not exists public.ticket_followups (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete restrict,
  source_closed_at timestamptz not null,
  due_at timestamptz not null,
  original_advisor_user_id uuid,
  advisor_user_id uuid,
  status text not null default 'scheduled'
    check (status in ('scheduled','pending','in_progress','completed','canceled','needs_assignment')),
  notification_sent_at timestamptz,
  completed_at timestamptz,
  next_contact_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint followup_unique_cycle unique (ticket_id,source_closed_at),
  constraint followup_due_after_close check (due_at >= source_closed_at)
);

create index if not exists idx_followups_due on public.ticket_followups(status,due_at);
create index if not exists idx_followups_advisor on public.ticket_followups(advisor_user_id,status);

create table if not exists public.ticket_followup_activities (
  id uuid primary key default gen_random_uuid(),
  followup_id uuid not null references public.ticket_followups(id) on delete restrict,
  actor_user_id uuid not null,
  contacted_at timestamptz not null default now(),
  contact_method text not null check (contact_method in ('phone','whatsapp','email','other')),
  result text not null check (result in ('working_ok','opportunity','new_issue','no_answer','not_interested','other')),
  notes text not null check (length(trim(notes)) > 0),
  next_contact_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_followup_activities_followup on public.ticket_followup_activities(followup_id,contacted_at desc);

create table if not exists public.followup_notification_logs (
  id uuid primary key default gen_random_uuid(),
  followup_id uuid not null references public.ticket_followups(id) on delete restrict,
  notification_kind text not null,
  delivery_key text not null unique,
  status text not null check (status in ('queued','sending','sent','failed','uncertain')),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  next_attempt_at timestamptz,
  sent_at timestamptz,
  message_id text,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_followup_notifications_retry on public.followup_notification_logs(status,next_attempt_at);

alter table public.ticket_followups enable row level security;
alter table public.ticket_followup_activities enable row level security;
alter table public.followup_notification_logs enable row level security;

-- No policies abiertas. Acceso exclusivamente por API server-side autenticada,
-- con requireAdvisor/requireAdmin y comprobación de ownership.
-- IMPORTANTE: service_role omite RLS; validar ownership en cada handler.
revoke all on public.ticket_followups, public.ticket_followup_activities,
  public.followup_notification_logs from anon, authenticated;
commit;
