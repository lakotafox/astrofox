"use client";

import { useState } from "react";
import { useDownloadQueue } from "./DownloadQueueContext";
import type { GameMedia, GameFormat } from "@/lib/games";

interface DownloadPanelProps {
  media: GameMedia;
  formats: GameFormat[];
  gameName: string;
  system?: string;
}

export function DownloadPanel({ media, formats, gameName, system }: DownloadPanelProps) {
  const [selectedFormat, setSelectedFormat] = useState(formats[0]?.value ?? "0");
  const [added, setAdded] = useState(false);
  const { queue, addToQueue } = useDownloadQueue();

  const sizeMap: Record<string, string> = {
    "0": media.zippedSize,
    "1": media.altZippedSize,
    "2": media.altZipped2Size,
  };
  const currentSize = sizeMap[selectedFormat] || media.zippedSize;

  // Check if this game is already in the queue
  const alreadyQueued = queue.some(
    (i) => i.mediaId === String(media.mediaId) && (i.status === "queued" || i.status === "downloading")
  );

  async function handleAddToQueue() {
    await addToQueue(String(media.mediaId), selectedFormat, gameName, system ?? "");
    setAdded(true);
    setTimeout(() => setAdded(false), 3000);
  }

  return (
    <div className="nes-container is-dark is-rounded mb-8 text-center">
      {/* Format picker */}
      {formats.length > 1 && (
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
                style={{ fontSize: "9px", padding: "6px 12px" }}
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

      {/* Queue button */}
      {alreadyQueued ? (
        <p className="text-[10px] text-nes-yellow">Already in queue</p>
      ) : added ? (
        <p className="text-[10px] text-nes-green">Added to queue!</p>
      ) : (
        <button
          onClick={handleAddToQueue}
          className="nes-btn is-primary"
          style={{ fontSize: "12px", padding: "12px 32px" }}
        >
          DOWNLOAD {currentSize}
        </button>
      )}

      <p className="mt-3 text-[8px] text-gray-500">
        {media.goodTitle || gameName}
      </p>
    </div>
  );
}
