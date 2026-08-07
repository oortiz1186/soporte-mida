import { NextResponse } from "next/server";

const allowedEntities = new Set(["company", "contact", "advisor"]);

export async function POST(request: Request) {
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

    // Al crear contactos, la relación con la empresa se guarda justo después.
    // Damos un margen pequeño para que la API pueda resolver esa relación.
    if (entity === "contact") {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    const response = await fetch(
      `${apiUrl.replace(/\/$/, "")}/api/sync/event/${entity}/${id}`,
      {
        method: "POST",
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
