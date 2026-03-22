import { NextRequest, NextResponse } from "next/server";
import { downloadQueue } from "@/lib/download-queue";

export const dynamic = "force-dynamic";

// GET — poll queue state
export async function GET() {
  return NextResponse.json(downloadQueue.getState());
}

// POST — add item to queue
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { mediaId, alt, gameName, system } = body;

  if (!mediaId || !gameName || !system) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const item = downloadQueue.add(
    String(mediaId),
    String(alt ?? "0"),
    gameName,
    system
  );

  return NextResponse.json({ added: item, ...downloadQueue.getState() });
}

// PATCH — cancel or clear
export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const { id, action } = body;

  switch (action) {
    case "cancel":
      if (id) downloadQueue.remove(id);
      break;
    case "clear-done":
      downloadQueue.clearDone();
      break;
  }

  return NextResponse.json(downloadQueue.getState());
}
