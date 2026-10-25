/**
 * Concurrency limiter that ensures at most `concurrency` asynchronous
 * tasks are active at any given moment.
 */
export class ConcurrencyLimiter {
  private activeCount = 0;
  private queue: Array<() => void> = [];
  private readonly maxConcurrency: number;

  constructor(maxConcurrency = 4) {
    this.maxConcurrency = maxConcurrency;
  }

  async run<T>(fn: () => Promise<T>): Promise<T> {
    if (this.activeCount >= this.maxConcurrency) {
      await new Promise<void>((resolve) => this.queue.push(resolve));
    }

    this.activeCount++;
    try {
      return await fn();
    } finally {
      this.activeCount--;
      if (this.queue.length > 0) {
        const next = this.queue.shift();
        if (next) next();
      }
    }
  }

  get active(): number {
    return this.activeCount;
  }

  get waiting(): number {
    return this.queue.length;
  }
}

// Global shared limiter for TinyFish calls (max 4 parallel)
export const tinyFishLimiter = new ConcurrencyLimiter(4);
