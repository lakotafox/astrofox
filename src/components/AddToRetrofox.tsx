"use client";

import { useState } from "react";
import { CoverEditor } from "./CoverEditor";

interface AddToRetrofoxProps {
  mediaId: number;
  system: string;
  gameName: string;
  formats: { value: string; label: string }[];
}

type Status = "idle" | "adding" | "cover" | "done" | "error";

export function AddToRetrofox({
  mediaId,
  system,
  gameName,
  formats,
}: AddToRetrofoxProps) {
  const [status, setStatus] = useState<Status>("idle");
  const [selectedFormat, setSelectedFormat] = useState(formats[0]?.value ?? "0");
  const [romFile, setRomFile] = useState("");
  const [error, setError] = useState("");

  async function handleAdd() {
    setStatus("adding");
    setError("");

    try {
      const res = await fetch("/api/add-to-retrofox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaId,
          alt: selectedFormat,
          system,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Download failed");
        setStatus("error");
        return;
      }

      setRomFile(data.romFile);
      setStatus("cover");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed");
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div className="nes-container is-dark is-rounded mb-8 text-center">
        <p className="text-[10px] text-nes-green">
          Added to RetroFox!
        </p>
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
            <p className="mb-2 text-[8px] text-gray-500">Format for RetroFox</p>
            <div className="flex flex-wrap justify-center gap-2">
              {formats.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setSelectedFormat(f.value)}
                  className={`nes-btn ${
                    selectedFormat === f.value ? "is-success" : ""
                  }`}
                  style={{ fontSize: "8px", padding: "4px 10px" }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Main button */}
        {status === "idle" && (
          <button
            onClick={handleAdd}
            className="nes-btn is-primary"
            style={{ fontSize: "11px", padding: "10px 28px" }}
          >
            ADD TO RETROFOX
          </button>
        )}

        {/* Loading state */}
        {status === "adding" && (
          <div>
            <p className="text-[10px] text-nes-yellow">
              Adding to RetroFox...
            </p>
            <p className="mt-2 text-[8px] text-gray-500">
              Downloading and setting up {gameName}
            </p>
          </div>
        )}

        {/* Error state */}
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

      {/* Cover editor modal */}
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
