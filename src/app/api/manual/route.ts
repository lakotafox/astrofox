import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const manualId = req.nextUrl.searchParams.get("id");
  if (!manualId || !/^\d+$/.test(manualId)) {
    return NextResponse.json({ error: "Missing or invalid id" }, { status: 400 });
  }

  const url = `https://dl.vimm.net/download/?manualId=${manualId}&category=pdf&destDPI=300`;

  const upstream = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
      "Referer": "https://vimm.net/",
    },
  });

  if (!upstream.ok || !upstream.body) {
    return NextResponse.json({ error: "Manual not available" }, { status: 502 });
  }

  const contentType = upstream.headers.get("content-type") || "application/pdf";
  const contentDisposition = upstream.headers.get("content-disposition") || `attachment; filename="manual-${manualId}.pdf"`;

  return new NextResponse(upstream.body as ReadableStream, {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": contentDisposition,
      "Cache-Control": "public, max-age=86400",
    },
  });
}
