import { AppError } from "../../packages/runtime/security.js";
type Job = {
  key: string;
  work: () => Promise<unknown>;
  resolve: (value: unknown) => void;
  reject: (error: unknown) => void;
};
export class FairScheduler {
  private active = 0;
  private pending: Job[] = [];
  private accounts = new Set<string>();
  constructor(
    private concurrency = 2,
    private queueLimit = 16,
  ) {}
  run<T>(key: string, work: () => Promise<T>): Promise<T> {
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
      this.pending.push({
        key,
        work,
        resolve: resolve as (value: unknown) => void,
        reject,
      });
      this.drain();
    });
  }
  private drain() {
    while (this.active < this.concurrency && this.pending.length) {
      const job = this.pending.shift()!;
      this.active++;
      Promise.resolve()
        .then(job.work)
        .then(job.resolve, job.reject)
        .finally(() => {
          this.active--;
          this.accounts.delete(job.key);
          this.drain();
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
