/** FIFO admission control. Waiting requests do not allocate decoded image buffers. */
export class QueueError extends Error {
  constructor(public readonly code: "QUEUE_FULL" | "QUEUE_TIMEOUT" | "QUEUE_ABORTED") {
    super(code);
  }
}

type Release = () => void;
type Waiter = {
  admit: (release: Release) => void;
  fail: (error: QueueError) => void;
};

export class ProcessingQueue {
  private active = 0;
  private readonly pending: Waiter[] = [];

  constructor(
    private readonly concurrency: number,
    private readonly maxPending: number,
    private readonly waitTimeoutMs: number,
  ) {
    if (!Number.isSafeInteger(concurrency) || concurrency < 1 ||
        !Number.isSafeInteger(maxPending) || maxPending < 0 ||
        !Number.isSafeInteger(waitTimeoutMs) || waitTimeoutMs < 1) {
      throw new Error("Invalid processing queue configuration");
    }
  }

  acquire(signal?: AbortSignal): Promise<Release> {
    if (signal?.aborted) return Promise.reject(new QueueError("QUEUE_ABORTED"));
    if (this.active < this.concurrency && this.pending.length === 0) {
      this.active++;
      return Promise.resolve(this.createRelease());
    }
    if (this.pending.length >= this.maxPending) {
      return Promise.reject(new QueueError("QUEUE_FULL"));
    }

    return new Promise<Release>((resolve, reject) => {
      const cleanup = () => {
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
      };
      const remove = () => {
        const index = this.pending.indexOf(waiter);
        if (index >= 0) this.pending.splice(index, 1);
      };
      const waiter: Waiter = {
        admit: (release) => {
          cleanup();
          resolve(release);
        },
        fail: (error) => {
          remove();
          cleanup();
          reject(error);
        },
      };
      const abort = () => waiter.fail(new QueueError("QUEUE_ABORTED"));
      const timer = setTimeout(() => waiter.fail(new QueueError("QUEUE_TIMEOUT")), this.waitTimeoutMs);
      this.pending.push(waiter);
      signal?.addEventListener("abort", abort, { once: true });
      if (signal?.aborted) abort();
    });
  }

  private createRelease(): Release {
    let released = false;
    return () => {
      if (released) return;
      released = true;
      const next = this.pending.shift();
      if (next) {
        // The active slot transfers directly to the next waiting request.
        next.admit(this.createRelease());
      } else {
        this.active--;
      }
    };
  }

  snapshot() {
    return { active: this.active, pending: this.pending.length, concurrency: this.concurrency, maxPending: this.maxPending };
  }
}
