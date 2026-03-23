// Emulator & BIOS data for the /emulation guide page
// Source: retrofox-web/server/routes/emulators.js

export interface EmulatorInfo {
  id: string;
  name: string;
  consoles: string[];
  links: {
    macOS: string;
    windows: string;
    linux: string;
  };
  setupNotes: string;
  biosRequired: boolean;
  icon: "star" | "trophy" | "heart" | "like" | "coin";
}

export interface BiosFile {
  name: string;
  region: string;
  desc: string;
  recommended: boolean;
}

export interface BiosInfo {
  platform: string;
  platformLabel: string;
  files: BiosFile[];
  installPath: string;
  instructions: string;
}

export const emulators: EmulatorInfo[] = [
  {
    id: "pcsx2",
    name: "PCSX2",
    consoles: ["PS2"],
    links: {
      macOS: "https://pcsx2.net/downloads/",
      windows: "https://pcsx2.net/downloads/",
      linux: "https://pcsx2.net/downloads/",
    },
    setupNotes:
      "Requires PS2 BIOS files. Download from the BIOS section below.",
    biosRequired: true,
    icon: "star",
  },
  {
    id: "retroarch",
    name: "RetroArch",
    consoles: ["PSX", "Dreamcast", "Game Boy", "NDS", "N64", "SNES"],
    links: {
      macOS: "https://www.retroarch.com/index.php?page=platforms",
      windows: "https://www.retroarch.com/index.php?page=platforms",
      linux: "https://www.retroarch.com/index.php?page=platforms",
    },
    setupNotes:
      "Multi-system emulator. Install the appropriate cores after setup: Beetle PSX (PSX), Flycast (Dreamcast), mGBA (GB/GBC/GBA), melonDS (NDS), Mupen64Plus (N64), bsnes (SNES).",
    biosRequired: false,
    icon: "trophy",
  },
  {
    id: "dolphin",
    name: "Dolphin",
    consoles: ["GameCube", "Wii"],
    links: {
      macOS: "https://dolphin-emu.org/download/",
      windows: "https://dolphin-emu.org/download/",
      linux: "https://dolphin-emu.org/download/",
    },
    setupNotes: "Works out of the box for GameCube and Wii games. No BIOS needed.",
    biosRequired: false,
    icon: "heart",
  },
  {
    id: "ryujinx",
    name: "Ryujinx / Ryubing",
    consoles: ["Switch"],
    links: {
      macOS: "https://github.com/Ryubing/Ryubing/releases",
      windows: "https://github.com/Ryubing/Ryubing/releases",
      linux: "https://github.com/Ryubing/Ryubing/releases",
    },
    setupNotes:
      "Requires Switch firmware + prod.keys to run games. Advanced setup required.",
    biosRequired: true,
    icon: "like",
  },
];

export const biosData: BiosInfo[] = [
  {
    platform: "ps2",
    platformLabel: "PlayStation 2",
    files: [
      {
        name: "SCPH-10000.bin",
        region: "Japan",
        desc: "PS2 v1.0 (Japan launch)",
        recommended: false,
      },
      {
        name: "SCPH-30004R.bin",
        region: "Europe",
        desc: "PS2 Fat (PAL)",
        recommended: false,
      },
      {
        name: "SCPH-39001.bin",
        region: "USA",
        desc: "PS2 Fat (USA)",
        recommended: true,
      },
      {
        name: "SCPH-70004.BIN",
        region: "Europe",
        desc: "PS2 Slim (PAL)",
        recommended: false,
      },
    ],
    installPath: "~/Library/Application Support/PCSX2/bios/ (Mac) or Documents/PCSX2/bios/ (Windows)",
    instructions:
      "You only need ONE file — pick the one matching your game region (USA recommended).",
  },
  {
    platform: "psx",
    platformLabel: "PlayStation 1",
    files: [
      {
        name: "scph5500.bin",
        region: "Japan",
        desc: "PS1 (Japan)",
        recommended: false,
      },
      {
        name: "scph5501.bin",
        region: "USA",
        desc: "PS1 (USA)",
        recommended: true,
      },
      {
        name: "scph5502.bin",
        region: "Europe",
        desc: "PS1 (Europe)",
        recommended: false,
      },
    ],
    installPath: "RetroArch system folder",
    instructions:
      "You only need ONE file — pick USA for US games.",
  },
  {
    platform: "gb",
    platformLabel: "Game Boy",
    files: [
      {
        name: "gb_bios.bin",
        region: "",
        desc: "Game Boy",
        recommended: false,
      },
      {
        name: "gbc_bios.bin",
        region: "",
        desc: "Game Boy Color",
        recommended: false,
      },
      {
        name: "gba_bios.bin",
        region: "",
        desc: "Game Boy Advance",
        recommended: false,
      },
      {
        name: "sgb_bios.bin",
        region: "",
        desc: "Super Game Boy",
        recommended: false,
      },
    ],
    installPath: "RetroArch system folder",
    instructions:
      "All 4 files needed for their respective systems. Optional but recommended for accuracy.",
  },
  {
    platform: "nds",
    platformLabel: "Nintendo DS",
    files: [
      {
        name: "bios7.bin",
        region: "",
        desc: "NDS ARM7",
        recommended: false,
      },
      {
        name: "bios9.bin",
        region: "",
        desc: "NDS ARM9",
        recommended: false,
      },
      {
        name: "dsi_bios7.bin",
        region: "",
        desc: "DSi ARM7",
        recommended: false,
      },
      {
        name: "dsi_bios9.bin",
        region: "",
        desc: "DSi ARM9",
        recommended: false,
      },
    ],
    installPath: "RetroArch system folder",
    instructions: "Both bios7 + bios9 needed for NDS games.",
  },
  {
    platform: "dreamcast",
    platformLabel: "Dreamcast",
    files: [
      {
        name: "bios_CD_U.bin",
        region: "USA",
        desc: "Dreamcast (USA)",
        recommended: true,
      },
      {
        name: "bios_CD_E.bin",
        region: "Europe",
        desc: "Dreamcast (Europe)",
        recommended: false,
      },
      {
        name: "bios_CD_J.bin",
        region: "Japan",
        desc: "Dreamcast (Japan)",
        recommended: false,
      },
    ],
    installPath: "RetroArch system/dc folder",
    instructions:
      "You only need ONE — pick your region.",
  },
];

// Console → Emulator quick reference
export const consoleEmulatorMap: Record<string, string> = {
  "PS2": "PCSX2",
  "PSX": "RetroArch (Beetle PSX)",
  "GameCube": "Dolphin",
  "Wii": "Dolphin",
  "N64": "RetroArch (Mupen64Plus)",
  "Dreamcast": "RetroArch (Flycast)",
  "GB/GBC/GBA": "RetroArch (mGBA)",
  "NDS": "RetroArch (melonDS)",
  "Switch": "Ryujinx / Ryubing",
  "SNES": "RetroArch (bsnes)",
};

// ROM folder structure expected by RetroFox
export const romFolders: Record<string, string> = {
  "PS2": "~/ROMs/ps2/",
  "PSX": "~/ROMs/psx/",
  "GameCube": "~/ROMs/gc/",
  "Wii": "~/ROMs/wii/",
  "N64": "~/ROMs/n64/",
  "Dreamcast": "~/ROMs/dreamcast/",
  "GB/GBC/GBA": "~/ROMs/gb/",
  "NDS": "~/ROMs/nds/",
  "Switch": "~/ROMs/switch/",
  "SNES": "~/ROMs/snes/",
};

// Per-console readiness detection config
export type EmulatorType = "standalone" | "retroarch";

export interface ConsoleReadinessConfig {
  id: string;                  // ROM folder slug: "ps2", "gc", etc.
  displayName: string;
  emulatorType: EmulatorType;
  // Standalone: app name to check (e.g. "PCSX2")
  // RetroArch: always checks RetroArch itself
  standaloneApp?: string;
  // RetroArch core filename without _libretro.dylib/.so/.dll
  retroarchCore?: string;
  // BIOS check config
  bios: {
    required: boolean;
    // Paths relative to known base dirs, checked per-platform
    checks?: { base: "pcsx2" | "retroarch"; file: string }[];
  };
  emulationAnchor: string;     // Section ID on /emulation page
  platformNote?: string;       // e.g. "Windows only"
}

export const consoleReadiness: ConsoleReadinessConfig[] = [
  {
    id: "ps2",
    displayName: "PlayStation 2",
    emulatorType: "standalone",
    standaloneApp: "PCSX2",
    bios: {
      required: true,
      checks: [{ base: "pcsx2", file: "SCPH-39001.bin" }],
    },
    emulationAnchor: "pcsx2",
  },
  {
    id: "psx",
    displayName: "PlayStation 1",
    emulatorType: "retroarch",
    retroarchCore: "mednafen_psx",
    bios: {
      required: true,
      checks: [{ base: "retroarch", file: "scph5501.bin" }],
    },
    emulationAnchor: "retroarch",
  },
  {
    id: "ps3",
    displayName: "PlayStation 3",
    emulatorType: "standalone",
    standaloneApp: "RPCS3",
    bios: { required: false },
    emulationAnchor: "rpcs3",
  },
  {
    id: "gc",
    displayName: "GameCube",
    emulatorType: "standalone",
    standaloneApp: "Dolphin",
    bios: { required: false },
    emulationAnchor: "dolphin",
  },
  {
    id: "wii",
    displayName: "Nintendo Wii",
    emulatorType: "standalone",
    standaloneApp: "Dolphin",
    bios: { required: false },
    emulationAnchor: "dolphin",
  },
  {
    id: "switch",
    displayName: "Nintendo Switch",
    emulatorType: "standalone",
    standaloneApp: "Ryujinx",
    bios: { required: false }, // keys/firmware checked separately
    emulationAnchor: "ryujinx",
  },
  {
    id: "n64",
    displayName: "Nintendo 64",
    emulatorType: "retroarch",
    retroarchCore: "mupen64plus_next",
    bios: { required: false },
    emulationAnchor: "retroarch",
  },
  {
    id: "nds",
    displayName: "Nintendo DS",
    emulatorType: "retroarch",
    retroarchCore: "melondsds",
    bios: {
      required: true,
      checks: [
        { base: "retroarch", file: "bios7.bin" },
        { base: "retroarch", file: "bios9.bin" },
      ],
    },
    emulationAnchor: "retroarch",
  },
  {
    id: "3ds",
    displayName: "Nintendo 3DS",
    emulatorType: "standalone",
    standaloneApp: "Lime3DS",
    bios: { required: false },
    emulationAnchor: "lime3ds",
  },
  {
    id: "gb",
    displayName: "Game Boy",
    emulatorType: "retroarch",
    retroarchCore: "gambatte",
    bios: { required: false },
    emulationAnchor: "retroarch",
  },
  {
    id: "gbc",
    displayName: "Game Boy Color",
    emulatorType: "retroarch",
    retroarchCore: "gambatte",
    bios: { required: false },
    emulationAnchor: "retroarch",
  },
  {
    id: "gba",
    displayName: "Game Boy Advance",
    emulatorType: "retroarch",
    retroarchCore: "mgba",
    bios: { required: false },
    emulationAnchor: "retroarch",
  },
  {
    id: "nes",
    displayName: "NES",
    emulatorType: "retroarch",
    retroarchCore: "mesen",
    bios: { required: false },
    emulationAnchor: "retroarch",
  },
  {
    id: "snes",
    displayName: "SNES",
    emulatorType: "retroarch",
    retroarchCore: "snes9x",
    bios: { required: false },
    emulationAnchor: "retroarch",
  },
  {
    id: "dreamcast",
    displayName: "Dreamcast",
    emulatorType: "retroarch",
    retroarchCore: "flycast",
    bios: {
      required: true,
      checks: [{ base: "retroarch", file: "dc/bios_CD_U.bin" }],
    },
    emulationAnchor: "retroarch",
  },
  {
    id: "atari2600",
    displayName: "Atari 2600",
    emulatorType: "retroarch",
    retroarchCore: "stella",
    bios: { required: false },
    emulationAnchor: "retroarch",
  },
  {
    id: "xbox",
    displayName: "Xbox",
    emulatorType: "standalone",
    standaloneApp: "xemu",
    bios: { required: false },
    emulationAnchor: "xemu",
  },
  {
    id: "xbox360",
    displayName: "Xbox 360",
    emulatorType: "standalone",
    standaloneApp: "Xenia",
    bios: { required: false },
    emulationAnchor: "xenia",
    platformNote: "Windows only",
  },
];

// Supported ROM formats per console
export const romFormats: Record<string, string[]> = {
  "PS2": [".iso", ".bin", ".chd"],
  "PSX": [".bin", ".cue", ".iso", ".chd"],
  "GameCube": [".iso", ".gcz", ".rvz", ".nkit.iso", ".ciso"],
  "Wii": [".iso", ".gcz", ".rvz", ".nkit.iso", ".ciso"],
  "N64": [".n64", ".z64", ".v64"],
  "Dreamcast": [".cdi", ".gdi", ".chd"],
  "GB/GBC/GBA": [".gb", ".gbc", ".gba"],
  "NDS": [".nds", ".dsi"],
  "Switch": [".xci", ".nsp"],
  "SNES": [".sfc", ".smc"],
};
