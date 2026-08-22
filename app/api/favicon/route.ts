import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

function isAllowedFaviconUrl(candidate: URL, requestOrigin: string) {
  const supabaseOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL
    ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin
    : null;

  if (candidate.origin === requestOrigin) {
    return !candidate.pathname.startsWith("/api/");
  }

  return Boolean(supabaseOrigin && candidate.origin === supabaseOrigin);
}

export async function GET(request: Request) {
  try {
    const origin = new URL(request.url).origin;

    const { data } = await supabase
      .from("system_settings")
      .select("favicon_url")
      .limit(1)
      .maybeSingle();

    const configured = data?.favicon_url || "/icon.svg";
    const finalUrl = new URL(configured, origin);

    if (!isAllowedFaviconUrl(finalUrl, origin)) {
      return NextResponse.redirect(new URL("/icon.svg", origin));
    }

    const response = await fetch(finalUrl, {
      cache: "no-store",
      redirect: "manual",
    });

    if (!response.ok) {
      return NextResponse.redirect(new URL("/icon.svg", origin));
    }

    const contentType = response.headers.get("content-type") || "image/svg+xml";
    if (!contentType.toLowerCase().startsWith("image/")) {
      return NextResponse.redirect(new URL("/icon.svg", origin));
    }

    const contentLength = Number(response.headers.get("content-length") || 0);
    if (contentLength > 2 * 1024 * 1024) {
      return NextResponse.redirect(new URL("/icon.svg", origin));
    }

    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > 2 * 1024 * 1024) {
      return NextResponse.redirect(new URL("/icon.svg", origin));
    }

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Error loading favicon:", error);

    return NextResponse.redirect(new URL("/icon.svg", request.url));
  }
}
