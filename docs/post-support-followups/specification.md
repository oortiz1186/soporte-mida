# Seguimiento post-soporte MIDA — especificación v1

Estado: DISEÑO, sin activación ni despliegue.

## Objetivo
Un seguimiento por ticket y ciclo de cierre. Avisar al asesor seis meses calendario después del cierre, documentar contactos y resultados, sin alterar el ticket original.

## Fuente de datos confirmada
En TicketDetailModal, status_id=3 es cerrado, closed_at es fecha de cierre y tickets.user_id es el UUID del asesor asignado. advisors.user_id vincula con Supabase Auth. El sistema usa SMTP desde system_settings. Verificar en staging el esquema real, triggers y políticas antes de migrar.

## Reglas
1. Al cerrar ticket: crear seguimiento con source_closed_at y due_at = closed_at + interval '6 months' (calendario, zona America/Mexico_City para presentación). Mantener timestamps timestamptz.
2. Al reabrir: cancelar el ciclo pendiente, conservando su historial. Nuevo cierre crea un nuevo ciclo; no reactivar el anterior.
3. Histórico inicial: solo tickets status_id=3, closed_at no nulo, closed_at+6 meses > instante de corte; excluir ya vencidos y duplicados. No enviar correos durante backfill.
4. Un seguimiento por ticket+ciclo, con constraint unique(ticket_id, source_closed_at). Revisar si existen cierres repetidos con exactamente el mismo timestamp (improbable) antes de activar.
5. Asesor responsable: tickets.user_id al momento del cierre, persistido como UUID. Si no existe o está inactivo, dejar sin asignar y poner en cola de administración, no enviar correo.
6. Al vencer: correo al asesor con folio, cliente, resumen y URL autenticada. El servidor reconstruye los datos desde BD; nunca aceptar destinatario arbitrario del cliente.
7. Sin respuesta: registrar cada intento, permitir reprogramar y conservar historial. Un registro completado no se vuelve a notificar.
8. Estados: scheduled, pending, in_progress, completed, canceled, needs_assignment. No permitir que el cliente modifique estados arbitrariamente.
9. Permisos: admin consulta/gestiona todos; asesor activo solo sus seguimientos y actividades; nunca permitir acceso anónimo. Aplicar RLS y validar en API.
10. Notificaciones: job diario 09:00 America/Mexico_City; claim atómico y clave idempotente por seguimiento/tipo/ventana; reintentos con backoff, límite y log. No prometer exactly-once SMTP: un timeout tras entrega puede duplicar; registrar Message-ID y conciliar.
11. Envíos desactivados por defecto; variable FOLLOWUPS_SEND_ENABLED=false y modo dry-run. No conectar scheduler hasta aprobar pruebas.
12. Seguimientos por ticket, no por cliente. Contactos repetidos al mismo cliente se mantienen independientes.
13. Resultado de contacto: working_ok, opportunity, new_issue, no_answer, not_interested, other. contact_method: phone, whatsapp, email, other. Notes obligatorias al completar. Si hay oportunidad o nuevo problema, registrar referencia opcional a ticket/oportunidad posterior.
14. Si el asesor cambia, solo admin reasigna y queda auditoría. El seguimiento conserva el snapshot de asesor original.

## UI
Vista Asesor: Programados, Pendientes, En proceso, Completados, Vencidos; búsqueda por folio/cliente; registrar actividad y próximo contacto.
Vista Admin: todo lo anterior + filtro asesor/fecha/resultado, reasignación, indicadores y exportación. Enlace del correo exige login.
No modificar la UI de tickets existentes en esta fase de diseño.

## API propuesta
GET /api/followups?status=&advisor=&from=&to= (paginada)
GET /api/followups/:id
POST /api/followups/:id/activities (validación estricta)
PATCH /api/followups/:id (transiciones y reasignación admin)
POST /api/internal/followups/dispatch (secret de cron + kill switch; jamás público sin autenticación)
Backfill vía SQL revisado y ejecutado manualmente en ventana controlada.

## Despliegue
0. Auditoría esquema, permisos, backups y métricas baseline.
1. Migraciones en entorno staging y rollback probado.
2. API + UI con feature flag desactivado.
3. Dry-run del cron con métricas.
4. Pruebas integrales y autorización de negocio.
5. Backfill sin notificaciones.
6. Activar correos solo con canary controlado y monitoreo.
7. Habilitación gradual, rollback de feature flag inmediato.

## Riesgos abiertos
- Confirmar si existen triggers/otras rutas que actualicen status_id/closed_at; ideal trigger de BD para garantizar todos los cierres.
- Confirmar nombres y tipos reales de columnas y tablas antes de aplicar SQL.
- Confirmar permisos RLS efectivos y seguridad de system_settings; no usar service_role en cliente.
- Decidir hora local de negocio y política de festivos; valor propuesto 09:00.
- Verificar proveedor de cron, retención de notas y política de datos personales.
