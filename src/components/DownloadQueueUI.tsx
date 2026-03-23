"use client";

import { useState } from "react";
import Link from "next/link";
import { useDownloadQueue } from "./DownloadQueueContext";

export function DownloadQueueUI() {
  const { queue, removeFromQueue, clearDone, addToQueue } = useDownloadQueue();
  const [expanded, setExpanded] = useState(false);

  const active = queue.find((i) => i.status === "downloading");
  const queued = queue.filter((i) => i.status === "queued");
  const done = queue.filter((i) => i.status === "done");
  const errors = queue.filter((i) => i.status === "error");

  if (queue.length === 0) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 border-t-4 border-white bg-nes-darker"
      style={{ fontFamily: "'Press Start 2P', cursive" }}
    >
      {/* Collapsed bar */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center justify-between px-4 py-2 text-left"
      >
        <div className="flex items-center gap-3">
          {active ? (
            <>
              <span className="text-[8px] text-nes-green animate-pulse">
                DOWNLOADING
              </span>
              <span className="text-[8px] text-white truncate max-w-[300px]">
                {active.gameName}
              </span>
            </>
          ) : queued.length > 0 ? (
            <span className="text-[8px] text-nes-yellow">
              NEXT DOWNLOAD IN 15s...
            </span>
          ) : (
            <span className="text-[8px] text-gray-400">
              QUEUE COMPLETE
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {queued.length > 0 && (
            <span className="text-[8px] text-gray-400">
              {queued.length} in queue
            </span>
          )}
          {done.length > 0 && (
            <span className="text-[8px] text-nes-green">
              {done.length} done
            </span>
          )}
          <span className="text-[10px] text-gray-500">
            {expanded ? "▼" : "▲"}
          </span>
        </div>
      </button>

      {/* Expanded list */}
      {expanded && (
        <div className="border-t-2 border-gray-700 px-4 pb-3 max-h-[300px] overflow-y-auto">
          {active && (
            <div className="py-2 border-b border-gray-700">
              <span className="text-[8px] text-white">{active.gameName}</span>
              <span className="text-[7px] text-nes-green ml-2">downloading...</span>
              <span className="text-[7px] text-gray-500 ml-2">{active.system}</span>
            </div>
          )}

          {queued.map((item, i) => (
            <div key={item.id} className="flex items-center justify-between py-2 border-b border-gray-800">
              <div>
                <span className="text-[8px] text-gray-400 mr-2">#{i + 1}</span>
                <span className="text-[8px] text-white">{item.gameName}</span>
                <span className="text-[7px] text-gray-500 ml-2">{item.system}</span>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); removeFromQueue(item.id); }}
                className="text-[8px] text-red-400 hover:text-red-300"
              >
                remove
              </button>
            </div>
          ))}

          {done.map((item) => (
            <div key={item.id} className="py-2 border-b border-gray-800 opacity-60">
              <span className="text-[8px] text-nes-green">✓ {item.gameName}</span>
              {item.romFile && (
                <span className="text-[7px] text-gray-500 ml-2">{item.romFile}</span>
              )}
            </div>
          ))}

          {errors.map((item) => (
            <div key={item.id} className="flex items-center justify-between py-2 border-b border-gray-800">
              <div>
                <span className="text-[8px] text-red-400">✕ {item.gameName}</span>
                <span className="text-[7px] text-gray-500 ml-2">{item.error}</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFromQueue(item.id);
                    addToQueue(item.mediaId, item.alt, item.gameName, item.system);
                  }}
                  className="text-[8px] text-nes-yellow hover:text-white"
                >
                  retry
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); removeFromQueue(item.id); }}
                  className="text-[8px] text-red-400 hover:text-red-300"
                >
                  remove
                </button>
              </div>
            </div>
          ))}

          {/* Actions */}
          <div className="mt-3 flex items-center gap-3">
            {done.length > 0 && (
              <>
                <Link
                  href="/library"
                  className="nes-btn is-primary"
                  style={{ fontSize: "8px", padding: "4px 12px" }}
                  onClick={(e) => e.stopPropagation()}
                >
                  Set Up Covers
                </Link>
                <button
                  onClick={(e) => { e.stopPropagation(); clearDone(); }}
                  className="nes-btn"
                  style={{ fontSize: "8px", padding: "4px 12px" }}
                >
                  Clear Finished
                </button>
              </>
            )}
            {errors.length > 0 && done.length === 0 && (
              <button
                onClick={(e) => { e.stopPropagation(); clearDone(); }}
                className="nes-btn"
                style={{ fontSize: "8px", padding: "4px 12px" }}
              >
                Clear Errors
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
