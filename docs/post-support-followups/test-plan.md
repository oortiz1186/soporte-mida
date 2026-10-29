# Plan de pruebas — Seguimiento post-soporte MIDA

No ejecutar en producción hasta aprobar release.

## Prerrequisitos
- Staging con esquema y datos anonimizados.
- Verificar tipo de tickets.id, tickets.user_id, advisors.user_id, status_id y closed_at.
- Backup restaurable; pruebas de rollback y permisos.
- Variables FOLLOWUPS_SEND_ENABLED=false y FOLLOWUPS_DRY_RUN=true.
- SMTP de pruebas / buzón sumidero, no destinatarios reales.

## Casos funcionales
T01 Cierre normal -> un seguimiento con due_at +6 meses calendario.
T02 31 agosto -> último día válido de febrero.
T03 Reapertura -> ciclo pendiente cancelado, historial intacto.
T04 Nuevo cierre -> nuevo ciclo, sin duplicados.
T05 Ticket abierto -> no elegible.
T06 Histórico ya vencido -> excluido.
T07 Histórico vigente -> incluido una vez; ejecutar backfill dos veces sin duplicar.
T08 Sin closed_at -> excluido.
T09 Asesor inactivo/inexistente -> needs_assignment; no envío.
T10 Reasignación admin -> auditada; aviso al nuevo responsable.
T11 Asesor registra contacto y resultado -> historial inmutable.
T12 Sin respuesta -> next_contact_at futuro, no completar automáticamente.
T13 Completado -> sin más recordatorios.
T14 Cliente solicita nuevo soporte -> crear ticket nuevo y vincular referencia, original intacto.
T15 Múltiples tickets del mismo cliente -> seguimientos independientes.

## Seguridad
S01 Anónimo -> 401 en API, sin datos.
S02 Asesor A no puede ver/modificar seguimiento de B -> 403/404.
S03 Soporte no puede reasignar ni modificar logs.
S04 Admin puede ver y reasignar; auditoría obligatoria.
S05 Cron sin secreto -> 401; con secreto y feature off -> no envío.
S06 No exponer service_role, SMTP ni secretos en respuestas.
S07 Payload inválido y notas vacías -> 400.
S08 Revisar RLS: sin policies directas; toda operación via API autenticada.

## Scheduler/SMTP
N01 Dry-run -> 0 correos, log de candidatos.
N02 Dos jobs concurrentes -> 1 claim por notification_key.
N03 Reintento SMTP -> no pérdida ni tormenta de reintentos.
N04 Timeout después de envío -> status uncertain y conciliación manual.
N05 Correos con enlaces que exigen login.
N06 Zona horaria y DST; cron 09:00 America/Mexico_City.
N07 Kill switch -> detiene envío inmediatamente.

## Regresión
R01 Alta, edición, cierre, reapertura y consulta de tickets.
R02 Envíos existentes: ticket creado, comentario, cambio de estado y cierre.
R03 Admin y soporte, filtros, adjuntos y exportación.
R04 Sincronización CONTPAQi y configuración SMTP no alteradas.

## Criterios de aceptación
- 100% T01-T15, S01-S08, N01-N07, R01-R04 aprobados.
- 0 correos reales durante QA y backfill.
- 0 cambios en tablas existentes por migración 001.
- Backfill verificado con conteos antes/después y muestreo.
- Release reversible por flags; migración destructiva solo en staging.
