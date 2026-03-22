"use client";

import { useState } from "react";
import { useDownloadQueue } from "./DownloadQueueContext";
import { CoverEditor } from "./CoverEditor";
import type { GameFormat } from "@/lib/games";

interface AddToLibraryProps {
  mediaId: number;
  system: string;
  gameName: string;
  formats: GameFormat[];
}

type Status = "idle" | "adding" | "cover" | "done" | "error";

export function AddToLibrary({ mediaId, system, gameName, formats }: AddToLibraryProps) {
  const [status, setStatus] = useState<Status>("idle");
  const [selectedFormat, setSelectedFormat] = useState(formats[0]?.value ?? "0");
  const [romFile, setRomFile] = useState("");
  const [error, setError] = useState("");
  const { queue, busy, addToQueue } = useDownloadQueue();

  const inQueue = queue.some(
    (i) =>
      i.mediaId === String(mediaId) &&
      (i.status === "queued" || i.status === "downloading")
  );

  const alreadyDone = queue.some(
    (i) => i.mediaId === String(mediaId) && i.status === "done"
  );

  async function handleAdd() {
    // If something is already downloading, add to queue instead
    if (busy || inQueue) {
      await addToQueue(String(mediaId), selectedFormat, gameName, system);
      return;
    }

    // Nothing downloading — go direct (shows cover editor when done)
    setStatus("adding");
    setError("");

    try {
      const res = await fetch("/api/add-to-retrofox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mediaId, alt: selectedFormat, system }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to add");
        setStatus("error");
        return;
      }

      setRomFile(data.romFile);
      setStatus("cover");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add");
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div className="nes-container is-dark is-rounded mb-8 text-center">
        <p className="text-[10px] text-nes-green">Added to Library!</p>
        <p className="mt-2 text-[8px] text-gray-500">{romFile}</p>
      </div>
    );
  }

  return (
    <>
      <div className="nes-container is-dark is-rounded mb-8 text-center">
        {/* Format picker */}
        {formats.length > 1 && status === "idle" && (
          <div className="mb-4">
            <p className="mb-2 text-[8px] text-gray-500">Choose format</p>
            <div className="flex flex-wrap justify-center gap-2">
              {formats.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setSelectedFormat(f.value)}
                  className={`nes-btn ${
                    selectedFormat === f.value ? "is-success" : ""
                  }`}
                  style={{ fontSize: "8px", padding: "4px 10px" }}
                  title={f.description}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[7px] text-gray-600">
              {formats.find((f) => f.value === selectedFormat)?.description}
            </p>
          </div>
        )}

        {/* Main button */}
        {status === "idle" && (
          inQueue ? (
            <p className="text-[10px] text-nes-yellow">In queue</p>
          ) : alreadyDone ? (
            <p className="text-[10px] text-nes-green">Already added!</p>
          ) : (
            <button
              onClick={handleAdd}
              className="nes-btn is-primary"
              style={{ fontSize: "11px", padding: "10px 28px" }}
            >
              ADD TO LIBRARY
            </button>
          )
        )}

        {/* Loading */}
        {status === "adding" && (
          <div>
            <p className="text-[10px] text-nes-yellow animate-pulse">
              Adding to Library...
            </p>
            <p className="mt-2 text-[8px] text-gray-500">
              Downloading and setting up {gameName}
            </p>
          </div>
        )}

        {/* Error */}
        {status === "error" && (
          <div>
            <p className="mb-2 text-[10px] text-red-400">{error}</p>
            <button
              onClick={handleAdd}
              className="nes-btn is-error"
              style={{ fontSize: "9px", padding: "6px 16px" }}
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Cover editor */}
      {status === "cover" && (
        <CoverEditor
          system={system}
          romFile={romFile}
          gameName={gameName}
          onSave={() => setStatus("done")}
          onSkip={() => setStatus("done")}
          onCancel={() => setStatus("idle")}
        />
      )}
    </>
  );
}
