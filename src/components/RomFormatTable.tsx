import { romFolders, romFormats } from "@/lib/emulators";

export function RomFormatTable() {
  const consoles = Object.keys(romFolders);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[8px]">
        <thead>
          <tr className="border-b border-gray-700">
            <th className="pb-2 pr-4 text-left text-nes-blue">Console</th>
            <th className="pb-2 pr-4 text-left text-nes-blue">ROM Folder</th>
            <th className="pb-2 text-left text-nes-blue">Formats</th>
          </tr>
        </thead>
        <tbody>
          {consoles.map((console) => (
            <tr key={console} className="border-b border-gray-800">
              <td className="py-2 pr-4 text-nes-yellow">{console}</td>
              <td className="py-2 pr-4 font-mono text-nes-green">
                {romFolders[console]}
              </td>
              <td className="py-2 text-gray-400">
                {romFormats[console]?.join(", ") || "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
