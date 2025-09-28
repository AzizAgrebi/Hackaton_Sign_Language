import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const endpoint = process.env.NEXT_PUBLIC_LOVABLE_ENDPOINT; // public URL from Lovable “Publish”
    if (!endpoint) {
      return NextResponse.json({ error: "Missing NEXT_PUBLIC_LOVABLE_ENDPOINT" }, { status: 500 });
    }

    // Pass-through body as JSON. If your Lovable endpoint expects multipart,
    // we’ll handle that from the client (see page.tsx below).
    const contentType = req.headers.get("content-type") || "application/json";
    const body = contentType.includes("application/json") ? await req.text() : await req.blob();

    const resp = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": contentType },
      body: contentType.includes("application/json") ? (body as string) : (body as Blob),
    });

    const text = await resp.text();
    return new NextResponse(text, {
      status: resp.status,
      headers: { "Content-Type": resp.headers.get("Content-Type") ?? "application/json" },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Proxy error" }, { status: 502 });
  }
}
