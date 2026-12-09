BEGIN;

-- Initial notifications are only eligible on their scheduled local date.
-- Preserve existing reminder eligibility and function privileges.
DO $$
DECLARE
    definicion text;
    condicion_anterior text :=
        'and coalesce(z.next_contact_on,z.due_on)<=local_now::date';
    condicion_nueva text :=
        'and (
            (z.status = ''scheduled''
                and z.due_on = local_now::date)
            or
            (z.status in (''pending'', ''rescheduled'')
                and coalesce(z.next_contact_on,z.due_on)
                    <= local_now::date)
        )';
BEGIN
    SELECT pg_get_functiondef(
        'public.claim_followup_email()'::regprocedure
    ) INTO definicion;

    IF strpos(definicion, condicion_nueva) > 0 THEN
        RETURN;
    END IF;

    IF strpos(definicion, condicion_anterior) = 0 THEN
        RAISE EXCEPTION 'Unexpected claim_followup_email definition';
    END IF;

    EXECUTE replace(definicion, condicion_anterior, condicion_nueva);
END $$;

COMMIT;
