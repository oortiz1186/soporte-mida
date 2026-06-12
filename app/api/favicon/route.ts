import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

export async function GET(request: Request) {
  try {
    const origin = new URL(request.url).origin;

    const { data } = await supabase
      .from("system_settings")
      .select("favicon_url")
      .limit(1)
      .maybeSingle();

    const faviconUrl = data?.favicon_url || `${origin}/icon.svg`;

    const finalUrl = faviconUrl.startsWith("/")
      ? `${origin}${faviconUrl}`
      : faviconUrl;

    const response = await fetch(finalUrl, {
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.redirect(`${origin}/icon.svg`);
    }

    const contentType = response.headers.get("content-type") || "image/svg+xml";

    const buffer = await response.arrayBuffer();

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("Error loading favicon:", error);

    return NextResponse.redirect(new URL("/icon.svg", request.url));
  }
}
