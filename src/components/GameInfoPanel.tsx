"use client";

import { useState } from "react";
import { ManualViewer } from "@/components/ManualViewer";

interface GameInfoPanelProps {
  system: string;
  region: string;
  size: string;
  version: string;
  serial?: string;
  crc?: string;
  md5?: string;
  sha1?: string;
  manualId?: number;
  gameName?: string;
  mediaId?: number;
}

export function GameInfoPanel({
  system,
  region,
  size,
  version,
  serial,
  crc,
  md5,
  sha1,
  manualId,
  gameName,
  mediaId,
}: GameInfoPanelProps) {
  const [showMore, setShowMore] = useState(false);

  return (
    <div className="nes-container is-dark is-rounded mb-8">
      <div className="relative">
        {/* More info button — top right corner */}
        <button
          className="absolute right-0 top-0 text-[7px] text-gray-500 hover:text-nes-blue"
          onClick={() => setShowMore(!showMore)}
          style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
        >
          {showMore ? "- less" : "+ more info"}
        </button>

        {/* Main info */}
        <div className="flex flex-wrap justify-center gap-6 text-center">
          <div>
            <p className="text-[8px] text-gray-500">System</p>
            <p className="text-[10px] text-nes-white">{system}</p>
          </div>
          <div>
            <p className="text-[8px] text-gray-500">Region</p>
            <p className="text-[10px] text-nes-white">{region}</p>
          </div>
          <div>
            <p className="text-[8px] text-gray-500">Size</p>
            <p className="text-[10px] text-nes-white">{size}</p>
          </div>
        </div>

        {/* Manual button */}
        {manualId && gameName && (
          <div className="mt-4 flex justify-center">
            <ManualViewer manualId={manualId} gameName={gameName} />
          </div>
        )}

        {/* Expanded details */}
        {showMore && (
          <div className="mt-4 border-t border-gray-700 pt-4">
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <tbody>
                {[
                  ["Version", version],
                  ["Serial", serial],
                  ["CRC", crc],
                  ["MD5", md5],
                  ["SHA1", sha1],
                ].map(
                  ([label, value]) =>
                    value && (
                      <tr key={label}>
                        <td className="text-[8px] text-gray-500 pr-3 py-1" style={{ whiteSpace: "nowrap" }}>
                          {label}
                        </td>
                        <td className="text-[8px] text-gray-400 py-1 break-all">
                          {value}
                        </td>
                      </tr>
                    )
                )}
              </tbody>
            </table>

            {/* Raw download link */}
            {mediaId && (
              <div className="mt-4 pt-3 border-t border-gray-700 text-center">
                <a
                  href={`/api/download?mediaId=${mediaId}`}
                  className="text-[8px] text-gray-500 hover:text-nes-blue"
                >
                  Download raw file to Downloads folder
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
