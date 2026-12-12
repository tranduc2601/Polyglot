import { AppError } from "../../packages/runtime/security.js";
type Job = {
  key: string;
  work: () => Promise<unknown>;
  resolve: (value: unknown) => void;
  reject: (error: unknown) => void;
  signal?: AbortSignal;
  released: boolean;
  releaseSlot: () => void;
  cleanup: () => void;
};
export class FairScheduler {
  private active = 0;
  private pending: Job[] = [];
  private accounts = new Set<string>();
  constructor(
    private concurrency = 2,
    private queueLimit = 16,
  ) {}
  run<T>(
    key: string,
    work: () => Promise<T>,
    options: { signal?: AbortSignal } = {},
  ): Promise<T> {
    if (options.signal?.aborted)
      return Promise.reject(
        new AppError(
          503,
          "HELP_DEADLINE",
          "Trợ giúp hết thời gian xử lý; hãy thử lại.",
        ),
      );
    if (this.accounts.has(key))
      return Promise.reject(
        new AppError(
          429,
          "HELP_PENDING",
          "A request is already pending for this account.",
        ),
      );
    if (this.pending.length >= this.queueLimit)
      return Promise.reject(
        new AppError(429, "HELP_BUSY", "Trợ giúp đang bận. Hãy thử lại sau."),
      );
    this.accounts.add(key);
    return new Promise<T>((resolve, reject) => {
      const job: Job = {
        key,
        work,
        resolve: resolve as (value: unknown) => void,
        reject,
        signal: options.signal,
        released: false,
        releaseSlot: () => {},
        cleanup: () => {},
      };
      const abort = () => {
        const index = this.pending.indexOf(job);
        if (index >= 0) {
          this.pending.splice(index, 1);
          this.accounts.delete(key);
          job.cleanup();
        }
        reject(
          new AppError(
            503,
            "HELP_DEADLINE",
            "Trợ giúp hết thời gian xử lý; hãy thử lại.",
          ),
        );
      };
      job.cleanup = () => options.signal?.removeEventListener("abort", abort);
      options.signal?.addEventListener("abort", abort, { once: true });
      this.pending.push(job);
      this.drain();
    });
  }
  private drain() {
    while (this.active < this.concurrency && this.pending.length) {
      const job = this.pending.shift()!;
      this.active++;
      job.releaseSlot = () => {
        if (job.released) return;
        job.released = true;
        this.active--;
        this.accounts.delete(job.key);
        this.drain();
      };
      Promise.resolve()
        .then(() => {
          job.signal?.throwIfAborted();
          return job.work();
        })
        .then(job.resolve, job.reject)
        .finally(() => {
          job.cleanup();
          job.releaseSlot();
        });
    }
  }
  stats() {
    return {
      active: this.active,
      queued: this.pending.length,
      concurrency: this.concurrency,
      queueLimit: this.queueLimit,
    };
  }
}
