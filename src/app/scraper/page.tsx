"use client";

import { useState, useEffect } from "react";

interface SystemStatus {
  system: string;
  currentSection: string;
  currentItem: number;
  sectionTotal: number;
  completedSections: number;
  totalSections: number;
  okCount: number;
  skipCount: number;
  errorCount: number;
  totalInFile: number;
  isDone: boolean;
  isRunning: boolean;
  lastLine: string;
}

function StatusBadge({ status }: { status: SystemStatus }) {
  if (status.isDone) return <span className="nes-badge"><span className="is-success">DONE</span></span>;
  if (status.isRunning) return <span className="nes-badge"><span className="is-primary">RUNNING</span></span>;
  if (status.totalInFile > 0) return <span className="nes-badge"><span className="is-warning">READY</span></span>;
  return <span className="nes-badge"><span className="is-error">PENDING</span></span>;
}

function SystemCard({ status }: { status: SystemStatus }) {
  const sectionPct = status.sectionTotal > 0 ? Math.round((status.currentItem / status.sectionTotal) * 100) : 0;
  const overallPct = status.isDone ? 100 : Math.round((status.completedSections / status.totalSections) * 100);

  return (
    <div className="nes-container is-dark is-rounded mb-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[12px] text-nes-yellow">{status.system}</h2>
        <StatusBadge status={status} />
      </div>

      {(status.isRunning || status.isDone) && (
        <>
          <div className="mb-2">
            <p className="text-[8px] text-gray-400 mb-1">
              Overall — Section {status.currentSection} ({status.completedSections}/{status.totalSections})
            </p>
            <progress className="nes-progress is-primary" value={overallPct} max={100} style={{ height: 20 }} />
          </div>

          {status.isRunning && (
            <div className="mb-2">
              <p className="text-[8px] text-gray-400 mb-1">
                Section {status.currentSection} — {status.currentItem}/{status.sectionTotal}
              </p>
              <progress className="nes-progress is-success" value={sectionPct} max={100} style={{ height: 16 }} />
            </div>
          )}

          <div className="grid grid-cols-4 gap-2 text-center text-[8px] mt-3">
            <div>
              <p className="text-gray-400">New</p>
              <p className="text-nes-green">{status.okCount}</p>
            </div>
            <div>
              <p className="text-gray-400">Skipped</p>
              <p className="text-nes-yellow">{status.skipCount}</p>
            </div>
            <div>
              <p className="text-gray-400">Errors</p>
              <p className="text-red-400">{status.errorCount}</p>
            </div>
            <div>
              <p className="text-gray-400">Total DB</p>
              <p className="text-white">{status.totalInFile}</p>
            </div>
          </div>

          {status.lastLine && (
            <p className="mt-2 text-[7px] text-gray-500 break-all">{status.lastLine}</p>
          )}
        </>
      )}

      {!status.isRunning && !status.isDone && status.totalInFile > 0 && (
        <p className="text-[9px] text-gray-400">{status.totalInFile} games in database</p>
      )}
    </div>
  );
}

export default function ScraperPage() {
  const [systems, setSystems] = useState<SystemStatus[]>([]);

  useEffect(() => {
    const poll = () =>
      fetch("/api/scraper-status")
        .then((r) => r.json())
        .then(setSystems)
        .catch(() => {});
    poll();
    const id = setInterval(poll, 2000);
    return () => clearInterval(id);
  }, []);

  const running = systems.filter((s) => s.isRunning);
  const done = systems.filter((s) => s.isDone);
  const totalGames = systems.reduce((sum, s) => sum + s.totalInFile, 0);

  return (
    <div className="pixel-stars min-h-screen">
      <section className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="mb-2 text-center text-sm text-nes-yellow">Scraper Dashboard</h1>
        <p className="mb-6 text-center text-[9px] text-gray-400">
          {running.length} running / {done.length} done / {totalGames} total games
        </p>

        {systems.map((s) => (
          <SystemCard key={s.system} status={s} />
        ))}
      </section>
    </div>
  );
}
