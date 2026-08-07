export type ContpaqiSyncEntity = "company" | "contact" | "advisor";

export async function syncContpaqiEntity(
  entity: ContpaqiSyncEntity,
  id: string,
): Promise<void> {
  const apiUrl = process.env.MIDA_API_URL;

  if (!apiUrl || !id) return;

  try {
    const response = await fetch(
      `${apiUrl.replace(/\/$/, "")}/api/sync/event/${entity}/${id}`,
      {
        method: "POST",
        cache: "no-store",
      },
    );

    if (!response.ok) {
      console.error(
        `Sincronización CONTPAQi ${entity}/${id} respondió ${response.status}:`,
        await response.text(),
      );
    }
  } catch (error) {
    // El guardado en Soporte MIDA no debe fallar si CONTPAQi está temporalmente fuera.
    console.error(`No se pudo sincronizar ${entity} ${id}:`, error);
  }
}
