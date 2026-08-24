import { NextResponse } from "next/server";
import { requireAdvisor } from "@/app/lib/serverAuth";

const allowedEntities = new Set(["company", "contact", "advisor"]);

export async function POST(request: Request) {
  const auth = await requireAdvisor(request);
  if (!auth.ok) return auth.response;

  try {
    const { entity, id } = await request.json();

    if (!entity || !id || !allowedEntities.has(entity)) {
      return NextResponse.json(
        { error: "Entidad o id inválido." },
        { status: 400 },
      );
    }

    const apiUrl = process.env.MIDA_API_URL;

    if (!apiUrl) {
      return NextResponse.json(
        { error: "MIDA_API_URL no está configurada." },
        { status: 500 },
      );
    }

    if (entity === "contact") {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    const headers: Record<string, string> = {};
    const syncSecret = process.env.MIDA_SYNC_SECRET;
    if (syncSecret) {
      headers.Authorization = `Bearer ${syncSecret}`;
    }

    const response = await fetch(
      `${apiUrl.replace(/\/$/, "")}/api/sync/event/${entity}/${encodeURIComponent(String(id))}`,
      {
        method: "POST",
        headers,
        cache: "no-store",
      },
    );

    const text = await response.text();
    let body: unknown = null;

    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = { message: text };
    }

    return NextResponse.json(body, { status: response.status });
  } catch (error) {
    console.error("Error disparando sincronización CONTPAQi:", error);

    return NextResponse.json(
      { error: "No se pudo ejecutar la sincronización con CONTPAQi." },
      { status: 500 },
    );
  }
}
