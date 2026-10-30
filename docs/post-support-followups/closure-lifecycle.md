# Ciclo de cierre — validación del 30/10/2026

## Evidencia del usuario (Supabase producción, solo lectura)
information_schema.triggers para public.tickets devolvió:
- trigger_generate_ticket_number — BEFORE INSERT — EXECUTE FUNCTION generate_ticket_number()
No se reportaron triggers UPDATE en esa consulta. No se ha aplicado SQL.

## Hallazgo en código
app/components/TicketDetailModal.tsx:
- guardar edición asigna closed_at = new Date().toISOString() si statusId === 3, incluso si ya estaba cerrado;
- cerrar ticket explícitamente asigna closed_at = now.toISOString().
Esto puede alterar la fecha de cierre al editar.

## Regla de implementación
- Transición OLD.status_id != 3 -> NEW.status_id = 3: fijar closed_at (preferiblemente desde BD), crear ciclo.
- OLD.status_id = 3 -> NEW.status_id = 3: preservar OLD.closed_at, incluso si un cliente intenta modificarla. Evaluar migración para reparar históricos solo si existe fuente auditable.
- OLD.status_id = 3 -> NEW.status_id != 3: limpiar closed_at según compatibilidad existente, cancelar followup activo; no borrar historial.
- Un segundo cierre genera otro ciclo con nueva source_closed_at.
- Trigger BEFORE UPDATE de normalización de closed_at y AFTER UPDATE de sincronización de seguimiento; asegurar que no se ejecuten sobre backfill ni al crear tickets nuevos sin cierre.
- El BEFORE UPDATE debe considerar explícitamente transiciones y evitar reescribir un closed_at histórico al editar.
- No crear triggers hasta validar en staging, probar cierre/reapertura, y auditar otras rutas que escriben tickets.
- Verificar si closed_at ya se reescribió en históricos; no inferir la fecha verdadera.
- SQL de seguimiento ya creado sigue en borrador y no está aplicado.

## Pruebas obligatorias
1. Editar notas de ticket cerrado conserva closed_at exactamente.
2. Cerrar ticket abierto genera un followup.
3. Reabrir cancela solo el ciclo pendiente.
4. Recerrar crea otro ciclo sin duplicados.
5. Dos updates concurrentes no duplican.
6. Un usuario sin permiso no puede crear followups para tickets ajenos.
7. Backfill de 138 tickets elegibles (conteo observado, sujeto a cambio) no envía correos.
