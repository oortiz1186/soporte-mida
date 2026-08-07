import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const syncEntities: Record<string, "company" | "contact" | "advisor"> = {
  ticket_companies: "company",
  contacts: "contact",
  advisors: "advisor",
};

const nativeFetch = globalThis.fetch.bind(globalThis);

async function triggerContpaqiSync(table: string, ids: string[]) {
  if (typeof window === "undefined") return;

  const entity = syncEntities[table];
  if (!entity || ids.length === 0) return;

  const uniqueIds = [...new Set(ids.filter(Boolean))];

  for (const id of uniqueIds) {
    // La sincronización no bloquea el guardado del usuario. Si CONTPAQi no está
    // disponible, el cambio en Supabase se conserva y el error queda registrado.
    void nativeFetch("/api/contpaqi-sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity, id }),
    }).catch((error) => {
      console.error(`No se pudo sincronizar ${entity} ${id}:`, error);
    });
  }
}

async function supabaseFetch(input: RequestInfo | URL, init?: RequestInit) {
  const request = new Request(input, init);
  const method = request.method.toUpperCase();
  const url = new URL(request.url);
  const match = url.pathname.match(
    /\/rest\/v1\/(ticket_companies|contacts|advisors)\/?$/,
  );

  if (!match || (method !== "POST" && method !== "PATCH")) {
    return nativeFetch(request);
  }

  const table = match[1];
  const headers = new Headers(request.headers);
  const prefer = headers.get("Prefer") || "";

  // Necesitamos que PostgREST devuelva el id afectado para sincronizar
  // únicamente ese registro. Esto no agrega una segunda consulta a Supabase.
  if (!prefer.includes("return=representation")) {
    headers.set(
      "Prefer",
      prefer ? `${prefer},return=representation` : "return=representation",
    );
  }

  const response = await nativeFetch(new Request(request, { headers }));

  if (response.ok && typeof window !== "undefined") {
    const cloned = response.clone();

    void cloned
      .json()
      .then((payload) => {
        const rows = Array.isArray(payload) ? payload : payload ? [payload] : [];
        const ids = rows
          .map((row) => (row && typeof row === "object" ? row.id : null))
          .filter((id): id is string => typeof id === "string");

        return triggerContpaqiSync(table, ids);
      })
      .catch(() => {
        // Algunas operaciones no devuelven JSON. El guardado original sigue válido.
      });
  }

  return response;
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  global: {
    fetch: supabaseFetch,
  },
});
