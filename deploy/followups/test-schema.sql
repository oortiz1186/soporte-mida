-- Synthetic schema only. Never run on production.
create role anon; create role authenticated; create role service_role;
create table public.advisors(id uuid primary key,user_id uuid,name text,email text,active boolean,role text);
create table public.ticket_companies(id uuid primary key);
create table public.contacts(id uuid primary key);
create table public.tickets(id uuid primary key,user_id uuid,company_id uuid references public.ticket_companies,contact_id uuid references public.contacts,status_id int,closed_at timestamptz,system_contpaqi text,ticket_number text,company_name text);
create table public.system_settings(id uuid primary key,session_timeout_hours numeric,attachment_limit_mb numeric,hourly_rate numeric,company_name text,system_name text,support_email text,phone_text text,whatsapp_number text,whatsapp_message text,logo_url text,favicon_url text,email_from text,email_from_name text,smtp_host text,smtp_port int,smtp_user text,smtp_password text,smtp_secure boolean,updated_at timestamptz);
grant all on all tables in schema public to anon,authenticated,service_role;
