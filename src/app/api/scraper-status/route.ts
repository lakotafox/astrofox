import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import os from "os";
import path from "path";

const SECTIONS = ["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")];
const SYSTEMS = ["NES", "Xbox", "Xbox360", "GBA", "PS2", "PS1", "PS3", "Wii", "GB", "GBC", "DS", "3DS", "SNES", "GameCube", "N64", "Atari2600", "Atari5200", "Atari7800", "Jaguar", "JaguarCD", "SMS", "TG16", "Genesis", "TGCD", "CDi", "SegaCD", "32X", "Saturn", "Dreamcast", "WiiWare", "Lynx", "GG", "VB", "PSP"];

function parseLog(system: string) {
  const logFile = path.join(os.tmpdir(), `astrofox-${system.toLowerCase()}-scrape.log`);
  const dataFile = `data/${system.toLowerCase()}.json`;

  try {
    const log = fs.readFileSync(logFile, "utf-8");
    const lines = log.split("\n");

    const okCount = lines.filter((l) => l.endsWith("— OK")).length;
    const skipCount = lines.filter((l) => l.includes("— SKIP")).length;
    const errorCount = lines.filter((l) => l.includes("— ERROR")).length;

    const sectionMatches = lines.filter((l) => l.startsWith("--- Section"));
    const currentSection = sectionMatches.length > 0
      ? sectionMatches[sectionMatches.length - 1].match(/--- Section (.+) ---/)?.[1] || "?"
      : "?";

    const savedMatches = lines.filter((l) => l.includes("Saved progress:"));
    const completedSections = savedMatches.length;

    const progressLines = lines.filter((l) => l.match(/\[\d+\/\d+\]/));
    const lastProgress = progressLines.length > 0 ? progressLines[progressLines.length - 1] : "";
    const itemMatch = lastProgress.match(/\[(\d+)\/(\d+)\]/);
    const currentItem = itemMatch ? parseInt(itemMatch[1]) : 0;
    const sectionTotal = itemMatch ? parseInt(itemMatch[2]) : 0;

    let totalInFile = 0;
    try {
      const data = JSON.parse(fs.readFileSync(dataFile, "utf-8"));
      totalInFile = data.length;
    } catch {}

    const isDone = log.includes("Done!");

    let isRunning = false;
    try {
      const stat = fs.statSync(logFile);
      isRunning = !isDone && Date.now() - stat.mtimeMs < 10000;
    } catch {}

    return {
      system,
      currentSection,
      currentItem,
      sectionTotal,
      completedSections,
      totalSections: SECTIONS.length,
      okCount,
      skipCount,
      errorCount,
      totalInFile,
      isDone,
      isRunning,
      lastLine: lastProgress.trim(),
    };
  } catch {
    // Check if data file exists even without a log
    let totalInFile = 0;
    try {
      const data = JSON.parse(fs.readFileSync(dataFile, "utf-8"));
      totalInFile = data.length;
    } catch {}

    return {
      system,
      currentSection: "—",
      currentItem: 0,
      sectionTotal: 0,
      completedSections: 0,
      totalSections: SECTIONS.length,
      okCount: 0,
      skipCount: 0,
      errorCount: 0,
      totalInFile,
      isDone: false,
      isRunning: false,
      lastLine: "",
    };
  }
}

export async function GET(request: NextRequest) {
  const system = request.nextUrl.searchParams.get("system");

  if (system) {
    return NextResponse.json(parseLog(system));
  }

  // Return all systems
  const results = SYSTEMS.map(parseLog);
  return NextResponse.json(results);
}
