import { NextRequest, NextResponse } from "next/server";
import { downloadAndExtract } from "@/lib/retrofox";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { mediaId, alt, system } = body as {
    mediaId: number;
    alt?: string;
    system: string;
  };

  if (!mediaId || !system) {
    return NextResponse.json(
      { error: "Missing mediaId or system" },
      { status: 400 }
    );
  }

  try {
    const romFile = await downloadAndExtract(mediaId, system, alt);
    return NextResponse.json({ success: true, romFile });
  } catch (err) {
    return NextResponse.json(
      { error: `Download failed: ${err instanceof Error ? err.message : String(err)}` },
      { status: 500 }
    );
  }
}
