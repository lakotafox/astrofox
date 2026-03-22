"use client";

import { useState } from "react";

interface BiosFile {
  name: string;
  region: string;
  desc: string;
  recommended: boolean;
}

interface BiosSectionProps {
  platform: string;
  platformLabel: string;
  files: BiosFile[];
  installPath: string;
  instructions: string;
}

export function BiosSection({
  platformLabel,
  files,
  installPath,
  instructions,
}: BiosSectionProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="nes-container is-dark is-rounded mb-4">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center justify-between text-left"
      >
        <span className="text-[10px] text-nes-yellow">{platformLabel}</span>
        <span className="text-[10px] text-gray-400">
          {expanded ? "[-]" : "[+]"}
        </span>
      </button>

      {expanded && (
        <div className="mt-3">
          <p className="mb-3 text-[9px] leading-relaxed text-gray-400">
            {instructions}
          </p>

          <div className="mb-3 overflow-x-auto">
            <table className="w-full text-[8px]">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="pb-2 pr-4 text-left text-nes-blue">File</th>
                  <th className="pb-2 pr-4 text-left text-nes-blue">Region</th>
                  <th className="pb-2 pr-4 text-left text-nes-blue">Description</th>
                  <th className="pb-2 text-left text-nes-blue"></th>
                </tr>
              </thead>
              <tbody>
                {files.map((file) => (
                  <tr key={file.name} className="border-b border-gray-800">
                    <td className="py-2 pr-4 font-mono text-nes-white">
                      {file.name}
                    </td>
                    <td className="py-2 pr-4 text-gray-400">
                      {file.region || "—"}
                    </td>
                    <td className="py-2 pr-4 text-gray-400">{file.desc}</td>
                    <td className="py-2">
                      {file.recommended && (
                        <span className="text-[7px] text-nes-green">
                          RECOMMENDED
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded bg-nes-darker p-2">
            <p className="text-[8px] text-gray-500">
              Install path:{" "}
              <code className="text-nes-green">{installPath}</code>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
