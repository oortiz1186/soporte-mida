#!/usr/bin/env bash
# Generate an ordered review bundle; does not connect to any database.
set -euo pipefail
cd "$(dirname "$0")/../.."
files=(
20261208_create_post_support_followups.sql
20261208_followup_feedback.sql
20261208_generate_followups.sql
20261208_followup_report.sql
20261208_followup_worker.sql
20261208_zz_followup_security.sql
20261208_zzz_advisor_security.sql
20261208_zzzz_followup_reassign.sql
20261208_zzzzz_followup_reconcile.sql
)
for f in "${files[@]}"; do test -s "supabase/migrations/$f"; done
printf '%s\n' '-- REVIEW ONLY: requires backup and compatibility validation.' 'begin;'
for f in "${files[@]}"; do
 printf '\n-- %s\n' "$f"
 sed -E '/^[[:space:]]*(begin|commit);[[:space:]]*$/Id' "supabase/migrations/$f"
done
printf '\ncommit;\n'
