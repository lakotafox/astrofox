import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs";

const BIOS_DIR = path.join(process.cwd(), "bios");

export async function GET(req: NextRequest) {
  const platform = req.nextUrl.searchParams.get("platform");
  const file = req.nextUrl.searchParams.get("file");

  if (!platform || !file) {
    return NextResponse.json({ error: "Missing platform or file" }, { status: 400 });
  }

  // Sanitize to prevent path traversal
  const safePlatform = path.basename(platform);
  const safeFile = path.basename(file);
  const filePath = path.join(BIOS_DIR, safePlatform, safeFile);

  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const data = fs.readFileSync(filePath);
  return new NextResponse(data, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${safeFile}"`,
    },
  });
}
