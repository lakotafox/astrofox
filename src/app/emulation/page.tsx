"use client";

import { useState, useEffect, useRef } from "react";

export default function EmulationPage() {
  const [biosExpanded, setBiosExpanded] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const hasScrolled = useRef(false);

  useEffect(() => {
    if (hasScrolled.current) return;
    const hash = window.location.hash.replace("#", "");
    if (!hash) return;

    // Small delay to let the page render
    const timer = setTimeout(() => {
      const el = document.getElementById(hash);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        setHighlightId(hash);
        hasScrolled.current = true;
        // Remove highlight after animation
        setTimeout(() => setHighlightId(null), 2000);
      }
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="mb-2 text-center text-sm text-nes-yellow sm:text-base">
        Emulation Setup
      </h1>
      <p className="mb-8 text-center text-[10px] text-gray-400">
        3 steps. That&apos;s it.
      </p>

      {/* Step 1: RetroFox */}
      <Step num={1} title="Download RetroFox">
        <p className="mb-3 text-[10px] text-gray-400">
          The 3D game launcher. This is what organizes and launches your games.
        </p>
        <button
          className="nes-btn is-disabled"
          style={{ fontSize: "10px" }}
          disabled
        >
          Download RetroFox (Coming Soon)
        </button>
        <p className="mt-2 text-[8px] text-gray-500">
          RetroFox download is not available yet. For now, run it from source.
        </p>
      </Step>

      {/* Step 2: Emulators */}
      <Step num={2} title="Get Your Emulators">
        <p className="mb-4 text-[10px] text-gray-400">
          Each console needs its own emulator. Click to download the one(s) you need.
        </p>
        <div className="space-y-2">
          <EmuRow
            id="pcsx2"
            name="PCSX2"
            consoles="PS2"
            url="https://pcsx2.net/downloads/"
            note="Needs BIOS (see step 3)"
            highlight={highlightId === "pcsx2"}
          />
          <EmuRow
            id="dolphin"
            name="Dolphin"
            consoles="GameCube & Wii"
            url="https://dolphin-emu.org/download/"
            note="Ready to go, no BIOS needed"
            highlight={highlightId === "dolphin"}
          />
          <EmuRow
            id="retroarch"
            name="RetroArch"
            consoles="PS1, N64, Dreamcast, Game Boy, NDS, SNES, NES, Atari 2600"
            url="https://www.retroarch.com/index.php?page=platforms"
            note="Multi-system, install cores after setup"
            highlight={highlightId === "retroarch"}
          />
          <EmuRow
            id="ryujinx"
            name="Ryujinx"
            consoles="Switch"
            url="https://github.com/Ryubing/Ryubing/releases"
            note="Needs firmware + keys"
            highlight={highlightId === "ryujinx"}
          />
          <EmuRow
            id="rpcs3"
            name="RPCS3"
            consoles="PS3"
            url="https://rpcs3.net/download"
            note="Needs PS3 firmware. Heavy on hardware."
            highlight={highlightId === "rpcs3"}
          />
          <EmuRow
            id="lime3ds"
            name="Lime3DS"
            consoles="3DS"
            url="https://github.com/Lime3DS/Lime3DS/releases"
            note="Fork of Citra. Needs system files for some games."
            highlight={highlightId === "lime3ds"}
          />
          <EmuRow
            id="xemu"
            name="xemu"
            consoles="Xbox"
            url="https://xemu.app/"
            note="Needs Xbox BIOS + HDD image"
            highlight={highlightId === "xemu"}
          />
          <EmuRow
            id="xenia"
            name="Xenia"
            consoles="Xbox 360"
            url="https://xenia.jp/"
            note="Windows only — no macOS/Linux build"
            highlight={highlightId === "xenia"}
          />
        </div>
      </Step>

      {/* Step 3: BIOS */}
      <Step num={3} title="BIOS Files (if needed)">
        <p className="mb-2 text-[10px] text-gray-400">
          Only some emulators need these. If yours is listed below, download the
          recommended file and put it where it says.
        </p>
        <p className="mb-4 text-[9px] text-nes-green">
          Dolphin &amp; most RetroArch cores don&apos;t need BIOS — skip this for GameCube, Wii, N64, SNES.
        </p>

        <BiosBlock
          label="PS2"
          expanded={biosExpanded === "ps2"}
          onToggle={() => setBiosExpanded(biosExpanded === "ps2" ? null : "ps2")}
          files={[
            { platform: "ps2", name: "SCPH-39001.bin", tag: "USA — RECOMMENDED" },
          ]}
          path="~/Library/Application Support/PCSX2/bios/"
        />
        <BiosBlock
          label="PS1"
          expanded={biosExpanded === "psx"}
          onToggle={() => setBiosExpanded(biosExpanded === "psx" ? null : "psx")}
          files={[
            { platform: "psx", name: "scph5501.bin", tag: "USA — RECOMMENDED" },
          ]}
          path="RetroArch system folder"
        />
        <BiosBlock
          label="Dreamcast"
          expanded={biosExpanded === "dc"}
          onToggle={() => setBiosExpanded(biosExpanded === "dc" ? null : "dc")}
          files={[
            { platform: "dreamcast", name: "bios_CD_U.bin", tag: "USA — RECOMMENDED" },
          ]}
          path="RetroArch system/dc/"
        />
        <BiosBlock
          label="NDS"
          expanded={biosExpanded === "nds"}
          onToggle={() => setBiosExpanded(biosExpanded === "nds" ? null : "nds")}
          files={[
            { platform: "nds", name: "bios7.bin", tag: "ARM7" },
            { platform: "nds", name: "bios9.bin", tag: "ARM9" },
          ]}
          path="RetroArch system folder"
        />
        <BiosBlock
          label="Game Boy"
          expanded={biosExpanded === "gb"}
          onToggle={() => setBiosExpanded(biosExpanded === "gb" ? null : "gb")}
          files={[
            { platform: "gb", name: "gb_bios.bin", tag: "GB" },
            { platform: "gb", name: "gbc_bios.bin", tag: "GBC" },
            { platform: "gb", name: "gba_bios.bin", tag: "GBA" },
          ]}
          path="RetroArch system folder"
        />
      </Step>

      {/* Done */}
      <div className="mt-8 text-center">
        <p className="text-[10px] text-nes-green">
          That&apos;s it. Drop your ROMs in ~/ROMs/ and open RetroFox.
        </p>
        <p className="mt-2 text-[8px] text-gray-500">
          Note: RetroFox download is a placeholder for now — emulator downloads are live.
        </p>
      </div>

      {/* Highlight animation styles */}
      <style jsx>{`
        @keyframes anchor-highlight {
          0% { box-shadow: 0 0 0 2px rgba(146, 204, 65, 0.8); }
          50% { box-shadow: 0 0 12px 4px rgba(146, 204, 65, 0.4); }
          100% { box-shadow: 0 0 0 0 rgba(146, 204, 65, 0); }
        }
      `}</style>
    </main>
  );
}

function Step({ num, title, children }: { num: number; title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-nes-green text-[10px] font-bold text-nes-black">
          {num}
        </span>
        <h2 className="text-[12px] uppercase tracking-widest text-nes-white">
          {title}
        </h2>
      </div>
      <div className="nes-container is-dark is-rounded">{children}</div>
    </section>
  );
}

function EmuRow({
  id,
  name,
  consoles,
  url,
  note,
  highlight,
}: {
  id: string;
  name: string;
  consoles: string;
  url: string;
  note: string;
  highlight: boolean;
}) {
  return (
    <div
      id={id}
      className="flex items-center justify-between rounded bg-nes-darker p-3"
      style={
        highlight
          ? { animation: "anchor-highlight 2s ease-out" }
          : undefined
      }
    >
      <div>
        <span className="text-[10px] text-nes-yellow">{name}</span>
        <span className="ml-2 text-[8px] text-gray-500">{consoles}</span>
        <p className="mt-1 text-[8px] text-gray-500">{note}</p>
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="nes-btn is-primary shrink-0"
        style={{ fontSize: "8px", padding: "4px 10px" }}
      >
        Download
      </a>
    </div>
  );
}

interface BiosFileEntry {
  platform: string;
  name: string;
  tag: string;
}

function BiosBlock({
  label,
  expanded,
  onToggle,
  files,
  path,
}: {
  label: string;
  expanded: boolean;
  onToggle: () => void;
  files: BiosFileEntry[];
  path: string;
}) {
  return (
    <div className="mb-2 rounded bg-nes-darker">
      <button
        onClick={onToggle}
        className="flex w-full items-center justify-between p-3 text-left"
      >
        <span className="text-[10px] text-nes-yellow">{label}</span>
        <span className="text-[10px] text-gray-500">{expanded ? "[-]" : "[+]"}</span>
      </button>
      {expanded && (
        <div className="border-t border-gray-800 p-3">
          <div className="mb-2 space-y-2">
            {files.map((f) => (
              <div key={f.name} className="flex items-center justify-between">
                <div>
                  <code className="text-[9px] text-nes-white">{f.name}</code>
                  <span className="ml-2 text-[7px] text-nes-green">{f.tag}</span>
                </div>
                <a
                  href={`/api/bios?platform=${f.platform}&file=${f.name}`}
                  className="nes-btn is-warning shrink-0"
                  style={{ fontSize: "7px", padding: "3px 8px" }}
                >
                  Download
                </a>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[8px] text-gray-500">
            Put it in: <code className="text-nes-green">{path}</code>
          </p>
        </div>
      )}
    </div>
  );
}
