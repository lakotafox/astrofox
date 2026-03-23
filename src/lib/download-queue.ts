import { downloadAndExtract } from "./retrofox";

export interface QueueItem {
  id: string;
  mediaId: string;
  alt: string;
  gameName: string;
  system: string;
  status: "queued" | "downloading" | "done" | "error";
  romFile?: string;
  error?: string;
  addedAt: number;
}

class DownloadQueue {
  items: QueueItem[] = [];
  private processing = false;
  private delayTimer: ReturnType<typeof setTimeout> | null = null;

  add(mediaId: string, alt: string, gameName: string, system: string): QueueItem {
    // Don't add duplicates
    const existing = this.items.find(
      (i) => i.mediaId === mediaId && i.alt === alt &&
        (i.status === "queued" || i.status === "downloading")
    );
    if (existing) return existing;

    const item: QueueItem = {
      id: crypto.randomUUID(),
      mediaId,
      alt,
      gameName,
      system,
      status: "queued",
      addedAt: Date.now(),
    };
    this.items.push(item);
    this.processNext();
    return item;
  }

  remove(id: string) {
    this.items = this.items.filter(
      (i) => !(i.id === id && (i.status === "queued" || i.status === "done" || i.status === "error"))
    );
  }

  clearDone() {
    this.items = this.items.filter((i) => i.status !== "done" && i.status !== "error");
  }

  /** Is anything currently downloading? */
  isBusy(): boolean {
    return this.items.some((i) => i.status === "downloading");
  }

  getState() {
    return {
      items: this.items,
      busy: this.isBusy(),
    };
  }

  private async processNext() {
    if (this.processing) return;

    const next = this.items.find((i) => i.status === "queued");
    if (!next) return;

    this.processing = true;
    next.status = "downloading";

    try {
      const romFile = await downloadAndExtract(next.mediaId, next.system, next.alt);
      next.status = "done";
      next.romFile = romFile;
    } catch (err) {
      next.status = "error";
      next.error = err instanceof Error ? err.message : String(err);
    }

    this.processing = false;

    // 15 second delay before next download
    const hasMore = this.items.some((i) => i.status === "queued");
    if (hasMore) {
      if (this.delayTimer) clearTimeout(this.delayTimer);
      this.delayTimer = setTimeout(() => {
        this.delayTimer = null;
        this.processNext();
      }, 15000);
    }
  }
}

// Survive HMR in dev mode
const g = globalThis as unknown as { __downloadQueue?: DownloadQueue };
export const downloadQueue = (g.__downloadQueue ??= new DownloadQueue());
