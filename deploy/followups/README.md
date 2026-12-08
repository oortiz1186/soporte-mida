# Followup worker (not installed)
Apply migrations in this explicit order: create_post_support_followups, followup_feedback, generate_followups, followup_report, followup_worker. Verify against staging first.
Set server-only SUPABASE_SERVICE_ROLE_KEY, FOLLOWUP_ADMIN_USER_IDS and FOLLOWUP_WORKER_SECRET (at least 32 random characters). Keep FOLLOWUP_SEND_ENABLED=false. Never expose these variables to the client.
The worker POST /api/followups/process accepts Authorization: Bearer <secret>. Each call generates missing followups and claims at most one email. Run periodically via a local systemd timer after validation. Store credentials in a root-readable environment file; do not pass them on the command line. Both database enabled and environment flag must be true to send.
Unknown/sending attempts require manual reconciliation, never automatic retries. SMTP acceptance is not delivery confirmation.
Do not install timer or enable sending until security policies, reopening, closure timestamps and integration tests are verified.
