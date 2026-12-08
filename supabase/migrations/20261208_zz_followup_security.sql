begin;
-- Preserve public branding reads while excluding the SMTP secret.
revoke select on public.system_settings from public,anon,authenticated;
grant select(id,session_timeout_hours,attachment_limit_mb,hourly_rate,company_name,system_name,support_email,phone_text,whatsapp_number,whatsapp_message,logo_url,favicon_url,email_from,email_from_name,smtp_host,smtp_port,smtp_user,smtp_secure,updated_at) on public.system_settings to anon,authenticated;
revoke update on public.system_settings from public,anon,authenticated;
grant update(session_timeout_hours,attachment_limit_mb,hourly_rate,company_name,system_name,support_email,phone_text,whatsapp_number,whatsapp_message,logo_url,favicon_url,updated_at) on public.system_settings to authenticated;
revoke truncate,trigger,references on public.system_settings,public.advisors,public.tickets from anon,authenticated;
-- Advisor writes must be mediated by a trusted server or an explicitly authorized policy.
-- Existing advisor write policies require separate compatibility review before removal.
commit;
