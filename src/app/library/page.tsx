"use client";

import { useState, useEffect } from "react";
import { CoverEditor } from "@/components/CoverEditor";

interface LibraryGame {
  file: string;
  name: string;
  system: string;
  systemSlug: string;
  hasCover: boolean;
  coverSource: "manifest" | "legacy" | null;
  coverFile: string | null;
  sizeMB: number;
}

interface ConsoleStatus {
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

export default function LibraryPage() {
  const [games, setGames] = useState<LibraryGame[]>([]);
  const [consoles, setConsoles] = useState<ConsoleStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [coverTarget, setCoverTarget] = useState<LibraryGame | null>(null);
  const [expandedConsole, setExpandedConsole] = useState<string | null>(null);

  function refreshGames() {
    fetch("/api/library")
      .then((r) => r.json())
      .then((data) => {
        setGames(data.games);
        setConsoles(data.consoles || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  useEffect(() => {
    refreshGames();
  }, []);

  const readyConsoles = consoles.filter((c) => c.ready);
  const notReadyConsoles = consoles.filter((c) => !c.ready);
  const totalGames = games.length;
  const withCover = games.filter((g) => g.hasCover).length;
  const needsCover = games.filter((g) => !g.hasCover);

  function handleCoverSaved() {
    setCoverTarget(null);
    refreshGames();
  }

  async function handleDeleteCover(game: LibraryGame) {
    if (game.coverSource === "legacy") return;
    const res = await fetch("/api/library", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ systemSlug: game.systemSlug, file: game.file }),
    });
    if (res.ok) refreshGames();
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="mb-2 text-center text-sm text-nes-yellow">
        My Collection
      </h1>
      <p className="mb-6 text-center text-[9px] text-gray-400">
        {totalGames} games across {readyConsoles.length} ready consoles &mdash; {withCover} with covers
      </p>

      {loading ? (
        <p className="text-center text-[10px] text-gray-500">
          Scanning ROMs &amp; checking emulators...
        </p>
      ) : (
        <>
          {/* Needs Cover Setup */}
          {needsCover.length > 0 && (
            <section className="mb-10">
              <h2 className="mb-4 text-[12px] uppercase tracking-widest text-nes-yellow">
                Needs Cover ({needsCover.length})
              </h2>
              <p className="mb-3 text-[8px] text-gray-500">
                These games are downloaded but need cover art before they show up in RetroFox.
              </p>
              <div className="space-y-1">
                {needsCover.map((game) => (
                  <div
                    key={`${game.systemSlug}-${game.file}`}
                    className="nes-container is-dark is-rounded flex items-center justify-between"
                    style={{ padding: "8px 14px" }}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[9px] text-nes-white">
                        {game.name}
                      </p>
                      <span className="text-[7px] text-gray-500">
                        {game.system} &middot; {game.sizeMB} MB
                      </span>
                    </div>
                    <button
                      onClick={() => setCoverTarget(game)}
                      className="nes-btn is-warning shrink-0"
                      style={{ fontSize: "8px", padding: "5px 12px" }}
                    >
                      Add Cover
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Ready to Play */}
          {readyConsoles.length > 0 && (
            <section className="mb-10">
              <h2 className="mb-4 text-[12px] uppercase tracking-widest text-nes-green">
                Ready to Play
              </h2>
              <div className="space-y-3">
                {readyConsoles.map((con) => (
                  <ConsoleCard
                    key={con.id}
                    console={con}
                    expanded={expandedConsole === con.id}
                    onToggle={() =>
                      setExpandedConsole(expandedConsole === con.id ? null : con.id)
                    }
                    onAddCover={setCoverTarget}
                    onDeleteCover={handleDeleteCover}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Not Yet Set Up */}
          {notReadyConsoles.length > 0 && (
            <section>
              <h2 className="mb-4 text-[12px] uppercase tracking-widest text-gray-500">
                Not Yet Set Up
              </h2>
              <div className="space-y-2">
                {notReadyConsoles.map((con) => (
                  <div
                    key={con.id}
                    className="nes-container is-dark is-rounded flex items-center justify-between"
                    style={{ padding: "10px 14px" }}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] text-gray-400">
                        {con.displayName}
                        {con.platformNote && (
                          <span className="ml-2 text-[8px] text-nes-yellow">
                            ({con.platformNote})
                          </span>
                        )}
                      </p>
                      <p className="mt-1 text-[8px] text-gray-600">
                        Missing: {con.missing.join(", ")}
                      </p>
                    </div>
                    <a
                      href={`/emulation#${con.emulationAnchor}`}
                      className="nes-btn shrink-0"
                      style={{ fontSize: "7px", padding: "4px 10px" }}
                    >
                      Set Up
                    </a>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Empty state */}
          {readyConsoles.length === 0 && notReadyConsoles.length === 0 && (
            <div className="nes-container is-dark is-rounded text-center">
              <p className="text-[10px] text-gray-400">
                No consoles detected. Check your ~/ROMs/ folder structure.
              </p>
            </div>
          )}
        </>
      )}

      {/* Cover editor modal */}
      {coverTarget && (
        <CoverEditor
          system={coverTarget.system}
          romFile={coverTarget.file}
          gameName={coverTarget.name}
          onSave={handleCoverSaved}
          onSkip={() => setCoverTarget(null)}
          onCancel={() => setCoverTarget(null)}
        />
      )}
    </main>
  );
}

function ConsoleCard({
  console: con,
  expanded,
  onToggle,
  onAddCover,
  onDeleteCover,
}: {
  console: ConsoleStatus;
  expanded: boolean;
  onToggle: () => void;
  onAddCover: (game: LibraryGame) => void;
  onDeleteCover: (game: LibraryGame) => void;
}) {
  return (
    <div className="nes-container is-dark is-rounded" style={{ padding: 0 }}>
      {/* Header */}
      <button
        onClick={onToggle}
        className="flex w-full items-center justify-between p-3 text-left"
      >
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-nes-white">{con.displayName}</span>
          <span className="text-[8px] text-gray-500">
            {con.romCount} game{con.romCount !== 1 ? "s" : ""}
          </span>
          <span className="rounded bg-nes-green px-2 py-0.5 text-[7px] font-bold text-nes-black">
            READY
          </span>
        </div>
        <span className="text-[10px] text-gray-500">
          {expanded ? "[-]" : "[+]"}
        </span>
      </button>

      {/* Expanded game list */}
      {expanded && con.games.length > 0 && (
        <div className="border-t border-gray-800">
          {con.games.map((game) => (
            <div
              key={`${game.systemSlug}-${game.file}`}
              className="flex items-center justify-between border-b border-gray-800/50 px-4 py-2 last:border-0"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-[9px] text-nes-white">
                  {game.name}
                </p>
                <div className="mt-0.5 flex items-center gap-3">
                  <span className="text-[7px] text-gray-500">
                    {game.sizeMB} MB
                  </span>
                  {game.hasCover ? (
                    <span className="text-[7px] text-nes-green">
                      {game.coverSource === "legacy"
                        ? "RetroFox cover"
                        : "Cover added"}
                    </span>
                  ) : (
                    <span className="text-[7px] text-gray-600">No cover</span>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  onClick={() => onAddCover(game)}
                  className={`nes-btn ${game.hasCover ? "" : "is-warning"}`}
                  style={{ fontSize: "7px", padding: "3px 8px" }}
                >
                  {game.hasCover ? "Change Cover" : "Add Cover"}
                </button>
                {game.hasCover && game.coverSource === "manifest" && (
                  <button
                    onClick={() => onDeleteCover(game)}
                    className="nes-btn is-error"
                    style={{ fontSize: "7px", padding: "3px 8px" }}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
