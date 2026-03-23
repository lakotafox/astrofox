import fs from "fs";
import path from "path";
import os from "os";
import { consoleReadiness, ConsoleReadinessConfig } from "./emulators";
import { ROMS_BASE } from "./retrofox";
import type { LibraryGame } from "@/app/api/library/route";

// --- Cross-platform path helpers ---

const HOME = os.homedir();
const PLATFORM = process.platform; // "darwin" | "win32" | "linux"

/** Known ROM extensions for quick scan */
const ROM_EXTENSIONS = new Set([
  ".iso", ".bin", ".chd", ".cue", ".ciso", ".gcz", ".rvz",
  ".nkit.iso", ".7z", ".z64", ".n64", ".v64", ".sfc", ".smc",
  ".nes", ".gb", ".gbc", ".gba", ".nds", ".dsi", ".xci", ".nsp",
  ".cdi", ".gdi", ".pbp",
]);

/**
 * Windows-specific exe names — some emulators use different exe names than their app name.
 */
const WIN_EXE_NAMES: Record<string, string[]> = {
  PCSX2: ["pcsx2-qt.exe", "pcsx2.exe"],
  Dolphin: ["Dolphin.exe"],
  Ryujinx: ["Ryujinx.exe"],
  RetroArch: ["retroarch.exe"],
  RPCS3: ["rpcs3.exe"],
  "Lime3DS": ["lime3ds-gui.exe", "lime3ds-cli.exe"],
  xemu: ["xemu.exe"],
  Xenia: ["xenia_canary.exe", "xenia.exe"],
};

/**
 * Linux binary names — some emulators have different binary names.
 */
const LINUX_BIN_NAMES: Record<string, string[]> = {
  PCSX2: ["pcsx2-qt", "pcsx2"],
  Dolphin: ["dolphin-emu", "dolphin-emu-nogui"],
  Ryujinx: ["Ryujinx", "ryujinx"],
  RetroArch: ["retroarch"],
  RPCS3: ["rpcs3"],
  "Lime3DS": ["lime3ds", "lime3ds-gui"],
  xemu: ["xemu"],
  Xenia: [], // Windows-only
};

/**
 * Get the install path for a standalone emulator.
 * Returns null if not found.
 */
function findStandaloneEmulator(appName: string): string | null {
  const candidates: string[] = [];

  if (PLATFORM === "darwin") {
    candidates.push(`/Applications/${appName}.app`);
    candidates.push(path.join(HOME, "Applications", `${appName}.app`));
  } else if (PLATFORM === "win32") {
    const programFiles = process.env.ProgramFiles || "C:\\Program Files";
    const programFilesX86 = process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)";
    const localAppData = process.env.LOCALAPPDATA || path.join(HOME, "AppData", "Local");
    const exeNames = WIN_EXE_NAMES[appName] || [`${appName}.exe`];

    for (const exe of exeNames) {
      candidates.push(path.join(programFiles, appName, exe));
      candidates.push(path.join(programFilesX86, appName, exe));
      candidates.push(path.join(localAppData, appName, exe));
      candidates.push(path.join(HOME, "scoop", "apps", appName.toLowerCase(), "current", exe));
    }
    // RetroArch installs to C:\RetroArch-Win64\ by default (not Program Files)
    if (appName === "RetroArch") {
      candidates.push("C:\\RetroArch-Win64\\retroarch.exe");
      candidates.push("C:\\RetroArch\\retroarch.exe");
    }
    // Portable emulators often extracted to C:\Emulators\ or C:\<Name>\
    for (const exe of exeNames) {
      candidates.push(path.join("C:\\Emulators", appName, exe));
      candidates.push(path.join(`C:\\${appName}`, exe));
    }
  } else {
    // Linux: check PATH binaries
    const binNames = LINUX_BIN_NAMES[appName] || [appName.toLowerCase()];
    for (const bin of binNames) {
      candidates.push(`/usr/bin/${bin}`);
      candidates.push(`/usr/local/bin/${bin}`);
      candidates.push(path.join(HOME, ".local", "bin", bin));
    }
    // AppImage in home
    candidates.push(path.join(HOME, "Applications", `${appName}.AppImage`));
    // Flatpak data dir (heuristic — if data exists, flatpak app is installed)
    candidates.push(path.join(HOME, ".var", "app", `net.${appName.toLowerCase()}.${appName}`));
  }

  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) return p;
    } catch {}
  }
  return null;
}

/**
 * Get the RetroArch cores directory per platform.
 * On Windows, checks both installed (%APPDATA%) and portable (next to exe) locations.
 */
function getRetroArchCoresDir(): string {
  if (PLATFORM === "darwin") {
    return path.join(HOME, "Library", "Application Support", "RetroArch", "cores");
  } else if (PLATFORM === "win32") {
    // RetroArch on Windows is always self-contained — cores are next to retroarch.exe
    // Default installer path since v1.9.1 is C:\RetroArch-Win64\ (NOT Program Files!)
    const portableCandidates = [
      "C:\\RetroArch-Win64\\cores",
      "C:\\RetroArch\\cores",
      path.join(process.env.ProgramFiles || "C:\\Program Files", "RetroArch", "cores"),
      path.join(process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", "RetroArch", "cores"),
      path.join(HOME, "scoop", "apps", "retroarch", "current", "cores"),
    ];
    for (const dir of portableCandidates) {
      try { if (fs.existsSync(dir)) return dir; } catch {}
    }
    // Last resort fallback
    return "C:\\RetroArch-Win64\\cores";
  } else {
    return path.join(HOME, ".config", "retroarch", "cores");
  }
}

/**
 * Get the RetroArch system (BIOS) directory per platform.
 * On Windows, checks both portable (next to exe) and installed (%APPDATA%) locations.
 */
function getRetroArchSystemDir(): string {
  if (PLATFORM === "darwin") {
    return path.join(HOME, "Library", "Application Support", "RetroArch", "system");
  } else if (PLATFORM === "win32") {
    // Same as cores — RetroArch system dir is always next to the exe
    const portableCandidates = [
      "C:\\RetroArch-Win64\\system",
      "C:\\RetroArch\\system",
      path.join(process.env.ProgramFiles || "C:\\Program Files", "RetroArch", "system"),
      path.join(process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", "RetroArch", "system"),
      path.join(HOME, "scoop", "apps", "retroarch", "current", "system"),
    ];
    for (const dir of portableCandidates) {
      try { if (fs.existsSync(dir)) return dir; } catch {}
    }
    return "C:\\RetroArch-Win64\\system";
  } else {
    return path.join(HOME, ".config", "retroarch", "system");
  }
}

/**
 * Get the PCSX2 BIOS directory per platform.
 * PCSX2 Qt on Windows uses %USERPROFILE%\Documents\PCSX2\bios (old)
 * or %APPDATA%\PCSX2\bios (newer Qt builds). Check both.
 */
function getPCSX2BiosDir(): string {
  if (PLATFORM === "darwin") {
    return path.join(HOME, "Library", "Application Support", "PCSX2", "bios");
  } else if (PLATFORM === "win32") {
    // Newer PCSX2 Qt stores in %APPDATA%
    const appDataBios = path.join(
      process.env.APPDATA || path.join(HOME, "AppData", "Roaming"),
      "PCSX2", "bios"
    );
    try { if (fs.existsSync(appDataBios)) return appDataBios; } catch {}
    // Older PCSX2 stores in Documents
    return path.join(HOME, "Documents", "PCSX2", "bios");
  } else {
    return path.join(HOME, ".config", "PCSX2", "bios");
  }
}

/**
 * Get the core library extension for the current platform.
 */
function getCoreExtension(): string {
  if (PLATFORM === "darwin") return ".dylib";
  if (PLATFORM === "win32") return ".dll";
  return ".so";
}

/**
 * Check if a RetroArch core is installed.
 */
function hasRetroArchCore(coreName: string): boolean {
  const coresDir = getRetroArchCoresDir();
  const ext = getCoreExtension();
  const fullPath = path.join(coresDir, `${coreName}_libretro${ext}`);
  try {
    return fs.existsSync(fullPath);
  } catch {
    return false;
  }
}

/**
 * Check if RetroArch itself is installed.
 */
function hasRetroArch(): boolean {
  return findStandaloneEmulator("RetroArch") !== null;
}

/**
 * Check BIOS files for a console config.
 */
function checkBios(config: ConsoleReadinessConfig): boolean {
  if (!config.bios.required || !config.bios.checks?.length) return true;

  for (const check of config.bios.checks) {
    const baseDir = check.base === "pcsx2" ? getPCSX2BiosDir() : getRetroArchSystemDir();
    const fullPath = path.join(baseDir, check.file);
    try {
      if (!fs.existsSync(fullPath)) return false;
    } catch {
      return false;
    }
  }
  return true;
}

/**
 * Count ROM files in a folder.
 */
function countRoms(slug: string): number {
  const dir = path.join(ROMS_BASE, slug);
  try {
    if (!fs.existsSync(dir)) return 0;
    return fs.readdirSync(dir).filter((f) => {
      const ext = path.extname(f).toLowerCase();
      const isNkit = f.toLowerCase().endsWith(".nkit.iso");
      return isNkit || ROM_EXTENSIONS.has(ext);
    }).length;
  } catch {
    return 0;
  }
}

// --- Public API ---

export interface ConsoleStatus {
  id: string;
  displayName: string;
  hasEmulator: boolean;
  hasCore: boolean;
  hasBios: boolean;
  hasRoms: boolean;
  romCount: number;
  ready: boolean;
  missing: string[];
  emulationAnchor: string;
  platformNote?: string;
  games: LibraryGame[];
}

export function getConsoleStatuses(gamesBySlug: Record<string, LibraryGame[]>): ConsoleStatus[] {
  const retroArchInstalled = hasRetroArch();

  return consoleReadiness.map((config) => {
    const games = gamesBySlug[config.id] || [];
    const romCount = games.length || countRoms(config.id);
    const missing: string[] = [];

    // Emulator check
    let hasEmulator = false;
    if (config.emulatorType === "standalone") {
      hasEmulator = !!findStandaloneEmulator(config.standaloneApp!);
      if (!hasEmulator) {
        missing.push(`Emulator (${config.standaloneApp})`);
      }
    } else {
      hasEmulator = retroArchInstalled;
      if (!hasEmulator) {
        missing.push("RetroArch");
      }
    }

    // Core check (RetroArch consoles only)
    let hasCore = true;
    if (config.emulatorType === "retroarch" && config.retroarchCore) {
      hasCore = hasRetroArchCore(config.retroarchCore);
      if (!hasCore) {
        missing.push(`RetroArch core (${config.retroarchCore})`);
      }
    }

    // BIOS check
    const hasBios = checkBios(config);
    if (!hasBios) {
      const biosNames = config.bios.checks?.map((c) => c.file).join(", ") || "BIOS";
      missing.push(`BIOS (${biosNames})`);
    }

    // ROMs check
    const hasRoms = romCount > 0;
    if (!hasRoms) {
      missing.push("ROMs");
    }

    // Platform note
    if (config.platformNote) {
      const isWindows = PLATFORM === "win32";
      if (config.platformNote === "Windows only" && !isWindows) {
        if (!missing.includes(`Emulator (${config.standaloneApp})`)) {
          missing.push(`${config.standaloneApp} (${config.platformNote})`);
        }
      }
    }

    const ready = hasEmulator && hasCore && hasBios && hasRoms;

    return {
      id: config.id,
      displayName: config.displayName,
      hasEmulator,
      hasCore,
      hasBios,
      hasRoms,
      romCount,
      ready,
      missing,
      emulationAnchor: config.emulationAnchor,
      platformNote: config.platformNote,
      games,
    };
  });
}
