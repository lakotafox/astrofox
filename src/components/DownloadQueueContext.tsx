"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { QueueItem } from "@/lib/download-queue";

interface QueueState {
  items: QueueItem[];
  busy: boolean;
}

interface QueueContextValue {
  queue: QueueItem[];
  busy: boolean;
  addToQueue: (mediaId: string, alt: string, gameName: string, system: string) => Promise<void>;
  removeFromQueue: (id: string) => Promise<void>;
  clearDone: () => Promise<void>;
}

const QueueContext = createContext<QueueContextValue | null>(null);

export function useDownloadQueue() {
  const ctx = useContext(QueueContext);
  if (!ctx) throw new Error("useDownloadQueue must be used within DownloadQueueProvider");
  return ctx;
}

export function DownloadQueueProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<QueueState>({ items: [], busy: false });

  // Poll queue state every 2 seconds
  useEffect(() => {
    let active = true;
    async function poll() {
      try {
        const res = await fetch("/api/queue");
        if (res.ok && active) {
          setState(await res.json());
        }
      } catch {}
      if (active) setTimeout(poll, 2000);
    }
    poll();
    return () => { active = false; };
  }, []);

  const addToQueue = useCallback(async (mediaId: string, alt: string, gameName: string, system: string) => {
    const res = await fetch("/api/queue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mediaId, alt, gameName, system }),
    });
    if (res.ok) setState(await res.json());
  }, []);

  const removeFromQueue = useCallback(async (id: string) => {
    const res = await fetch("/api/queue", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "cancel" }),
    });
    if (res.ok) setState(await res.json());
  }, []);

  const clearDone = useCallback(async () => {
    const res = await fetch("/api/queue", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "clear-done" }),
    });
    if (res.ok) setState(await res.json());
  }, []);

  return (
    <QueueContext.Provider value={{ queue: state.items, busy: state.busy, addToQueue, removeFromQueue, clearDone }}>
      {children}
    </QueueContext.Provider>
  );
}
