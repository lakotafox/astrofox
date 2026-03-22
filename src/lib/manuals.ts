import path from "path";
import fs from "fs";

export interface ManualEntry {
  manualId: number;
  name: string;
  system: string;
}

let cachedManuals: ManualEntry[] | null = null;
let manualsCacheTime = 0;
const MANUALS_CACHE_TTL = 30_000;

export function loadManuals(): ManualEntry[] {
  const now = Date.now();
  if (cachedManuals && now - manualsCacheTime < MANUALS_CACHE_TTL) return cachedManuals;

  const dataDir = path.join(process.cwd(), "data");
  const files = fs.readdirSync(dataDir).filter((f) => f.startsWith("manuals-") && f.endsWith(".json"));
  const all: ManualEntry[] = [];
  for (const file of files) {
    const raw = fs.readFileSync(path.join(dataDir, file), "utf-8");
    const manuals = JSON.parse(raw) as ManualEntry[];
    all.push(...manuals);
  }
  const seen = new Set<number>();
  cachedManuals = all.filter((m) => {
    if (seen.has(m.manualId)) return false;
    seen.add(m.manualId);
    return true;
  });
  manualsCacheTime = now;
  return cachedManuals;
}

export function getManualsBySystem(system: string): ManualEntry[] {
  return loadManuals().filter(
    (m) => m.system.toLowerCase() === system.toLowerCase()
  );
}

export function getManualSystems(): { system: string; count: number }[] {
  const manuals = loadManuals();
  const counts = new Map<string, number>();
  for (const m of manuals) {
    counts.set(m.system, (counts.get(m.system) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([system, count]) => ({ system, count }))
    .sort((a, b) => a.system.localeCompare(b.system));
}
