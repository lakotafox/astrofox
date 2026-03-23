import { NextRequest, NextResponse } from "next/server";

const FETCH_HEADERS = {
  Referer: "https://vimm.net/",
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
};

function fetchOpts(): RequestInit {
  return {
    headers: FETCH_HEADERS,
    redirect: "follow",
    // 10 minute timeout — large ISOs can be slow from Vimm
    signal: AbortSignal.timeout(10 * 60 * 1000),
    // @ts-expect-error -- Bun-specific TLS option, Vimm's cert is intermittently invalid
    tls: { rejectUnauthorized: false },
  };
}

// Vimm uses multiple download servers — try them in order
const DL_SERVERS = ["dl2.vimm.net", "dl3.vimm.net"];

async function cancelExistingDownload(): Promise<void> {
  // Cancel on all servers
  await Promise.allSettled(
    DL_SERVERS.map((s) =>
      fetch(`https://${s}/download/cancel.php`, fetchOpts()).catch(() => {})
    )
  );
}

// Allow large files and long-running streams
export const maxDuration = 600; // 10 minutes
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const mediaId = request.nextUrl.searchParams.get("mediaId");

  if (!mediaId || !/^\d+$/.test(mediaId)) {
    return NextResponse.json({ error: "Invalid mediaId" }, { status: 400 });
  }

  const alt = request.nextUrl.searchParams.get("alt");
  let params = `?mediaId=${mediaId}`;
  if (alt && /^[0-2]$/.test(alt)) {
    params += `&alt=${alt}`;
  }

  try {
    let res: Response | null = null;

    // Try each download server until one works
    for (const server of DL_SERVERS) {
      const url = `https://${server}/${params}`;
      res = await fetch(url, fetchOpts());

      // If rate limited, cancel and retry on same server
      if (res.status === 429) {
        await cancelExistingDownload();
        await new Promise((r) => setTimeout(r, 1500));
        res = await fetch(url, fetchOpts());
      }

      // If this server has the file, use it
      if (res.ok) break;
    }

    if (!res || !res.ok) {
      const status = res?.status || 502;
      const msg = status === 404
        ? "This game is not currently available for download."
        : status === 429
        ? "Download server is busy — please wait a moment and try again."
        : `Download server returned ${status}`;
      return NextResponse.json({ error: msg }, { status });
    }

    const contentDisposition =
      res.headers.get("content-disposition") || "attachment";
    const contentType =
      res.headers.get("content-type") || "application/octet-stream";
    const contentLength = res.headers.get("content-length");

    const headers: Record<string, string> = {
      "Content-Type": contentType,
      "Content-Disposition": contentDisposition,
    };
    if (contentLength) {
      headers["Content-Length"] = contentLength;
    }

    if (!res.body) {
      return NextResponse.json({ error: "Empty response from download server" }, { status: 502 });
    }

    // Pipe chunks through immediately — don't let Next.js buffer the whole body
    const upstream = res.body;
    const stream = new ReadableStream({
      async start(controller) {
        const reader = upstream.getReader();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            controller.enqueue(value);
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(stream, { headers });
  } catch {
    return NextResponse.json(
      { error: "Failed to connect to download server" },
      { status: 502 }
    );
  }
}
