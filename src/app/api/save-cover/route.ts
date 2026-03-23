import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import {
  COVERS_DIR,
  SYSTEM_SLUG_MAP,
  readManifest,
  writeManifest,
  sanitizeCoverFilename,
} from "@/lib/retrofox";

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const image = formData.get("image") as File | null;
  const system = formData.get("system") as string | null;
  const romFile = formData.get("romFile") as string | null;
  const gameName = formData.get("gameName") as string | null;
  const coverType = (formData.get("coverType") as string) || "wrap";

  if (!image || !system || !romFile || !gameName) {
    return NextResponse.json(
      { error: "Missing image, system, romFile, or gameName" },
      { status: 400 }
    );
  }

  const slug = SYSTEM_SLUG_MAP[system];
  if (!slug) {
    return NextResponse.json(
      { error: `Unknown system: ${system}` },
      { status: 400 }
    );
  }

  // Ensure covers directory exists
  fs.mkdirSync(COVERS_DIR, { recursive: true });

  // Save the cover image
  const coverFilename = sanitizeCoverFilename(gameName, system);
  const coverPath = path.join(COVERS_DIR, coverFilename);

  const arrayBuffer = await image.arrayBuffer();
  fs.writeFileSync(coverPath, Buffer.from(arrayBuffer));

  // Update manifest
  const manifest = readManifest();
  if (!manifest.entries[slug]) {
    manifest.entries[slug] = {};
  }
  manifest.entries[slug][romFile] = {
    type: coverType as "wrap" | "front",
    file: coverFilename,
  };
  writeManifest(manifest);

  return NextResponse.json({ success: true, coverFile: coverFilename });
}
