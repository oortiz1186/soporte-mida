begin;
-- Apply after verifying all existing advisor creation and synchronization paths use service_role.
revoke insert,update,delete on public.advisors from public,anon,authenticated;
commit;
