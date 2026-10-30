# Revisión de compatibilidad — 30 octubre 2026

## Alcance
Revisión estática de archivos en feature/post-support-followups-design. **No se ejecutó npm build, SQL, pruebas de integración ni despliegue.** No asumir que el código compila o que el esquema está aplicado.

## Verificado en código
- 001 crea ticket_followups, ticket_followup_activities y followup_notification_logs; sus columnas principales coinciden con las usadas por las APIs y la RPC 006.
- Estados de seguimiento: scheduled, pending, in_progress, completed, canceled, needs_assignment.
- Resultados de contacto: working_ok, opportunity, new_issue, no_answer, not_interested, other.
- Las rutas autentican con requireAdvisor; los asesores no administradores filtran por advisor_user_id.
- El formulario se oculta si NEXT_PUBLIC_FOLLOWUPS_WRITE_UI_ENABLED no es true; la API no escribe si FOLLOWUPS_WRITE_ENABLED no es true.
- Corrección adicional: la API rechaza needs_assignment, igual que la RPC.
- El menú se oculta si NEXT_PUBLIC_FOLLOWUPS_UI_ENABLED no es true.

## Bloqueantes antes de ejecutar migraciones
1. **Zona horaria**: 003 y 005 calculan due_at con timestamptz + interval '6 months', que puede depender del TimeZone de la sesión y reglas DST. Definir una sola función de fecha calendario en America/Mexico_City y usarla en backfill y trigger. Validar fin de mes (31/08 -> febrero).
2. **Integridad de cierre**: 005 solo atiende UPDATE, no INSERT de tickets cerrados; revisar rutas reales de creación y si hay cierre directo. Conservar semántica de end_time/duration.
3. **Control transaccional de autorización**: la API valida ownership antes de llamar RPC 006, pero la RPC no verifica advisor_user_id. Si se reasigna un seguimiento entre ambas operaciones, el asesor anterior podría registrar una actividad. Incluir p_expected_advisor_user_id y validarlo dentro del SELECT ... FOR UPDATE; opcionalmente validar actor en advisors.
4. **Unicidad de asesores**: comprobar si advisors.user_id es único antes de aplicar backfill 003; JOIN puede duplicar filas.
5. **Rol service_role y SECURITY DEFINER**: verificar owner, grants, search_path, exposición RPC y políticas reales en staging. Nunca permitir que el navegador invoque RPC directamente.
6. **Estado de actividades**: definir si resultados working_ok/opportunity/new_issue deben cerrar el seguimiento o permitir recontacto. Confirmar reglas de negocio antes de activar.
7. **Cron/SMTP**: todavía no implementados; no habilitar envíos.
8. **Pruebas**: sin acceso a ejecución de CI/local desde esta revisión, compilación y test de integración quedan sin verificar.

## Orden de validación propuesto
1. Verificar esquema real y migraciones en staging; no ejecutar en producción.
2. Corregir 003, 005 y 006 según bloqueantes.
3. Ejecutar migraciones en staging con datos ficticios; probar cierre, edición, reapertura, recierre, reasignación, simultaneidad, sin asesor y fechas límite.
4. Ejecutar npm ci, npm run build y lint/typecheck según package.json; registrar resultados.
5. Probar API con token admin, asesor asignado, asesor ajeno, token inválido y bandera desactivada.
6. Solo después, diseñar cron dry-run y envío con idempotencia.

## Estado
**No apto para despliegue ni migración productiva** hasta resolver bloqueantes y ejecutar pruebas.
