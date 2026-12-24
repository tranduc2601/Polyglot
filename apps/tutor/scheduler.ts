import { randomUUID } from "node:crypto";
import type { RedisClient } from "../../packages/runtime/redis.js";
import { AppError } from "../../packages/runtime/security.js";

export interface DistributedAccountLease {
  acquire(scope: string, key: string, token: string, ttlMs: number): Promise<boolean>;
  release(scope: string, key: string, token: string): Promise<boolean>;
}

const RELEASE_LEASE_LUA = [
  "if redis.call('GET', KEYS[1]) == ARGV[1] then",
  "  return redis.call('DEL', KEYS[1])",
  "end",
  "return 0",
].join("\n");

export class RedisAccountLease implements DistributedAccountLease {
  constructor(
    private readonly redis: RedisClient,
    private readonly keyPrefix = "pg:sched:",
  ) {}

  private leaseKey(scope: string, key: string): string {
    return `${this.keyPrefix}${scope}:acct:${key}`;
  }

  async acquire(
    scope: string,
    key: string,
    token: string,
    ttlMs: number,
  ): Promise<boolean> {
    const res = await this.redis.cmd<string | null>(
      "SET",
      this.leaseKey(scope, key),
      token,
      "NX",
      "PX",
      Math.max(1000, Math.trunc(ttlMs)),
    );
    return res === "OK";
  }

  async release(scope: string, key: string, token: string): Promise<boolean> {
    const res = await this.redis.eval<number>(
      RELEASE_LEASE_LUA,
      [this.leaseKey(scope, key)],
      [token],
    );
    return Number(res) === 1;
  }
}

export interface FairSchedulerOptions {
  scope?: string;
  accountLease?: DistributedAccountLease;
  leaseTtlMs?: number;
}

type Job = {
  key: string;
  token?: string;
  work: () => Promise<unknown>;
  resolve: (value: unknown) => void;
  reject: (error: unknown) => void;
  signal?: AbortSignal;
  released: boolean;
  releaseSlot: () => Promise<void>;
  cleanup: () => void;
};
export class FairScheduler {
  private active = 0;
  private pending: Job[] = [];
  private accounts = new Set<string>();
  private readonly scope: string;
  private readonly accountLease?: DistributedAccountLease;
  private readonly leaseTtlMs: number;
  constructor(
    private concurrency = 2,
    private queueLimit = 16,
    options: FairSchedulerOptions = {},
  ) {
    this.scope = options.scope ?? "default";
    this.accountLease = options.accountLease;
    this.leaseTtlMs = Math.max(1000, Math.trunc(options.leaseTtlMs ?? 35_000));
  }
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
    if (!this.accountLease) {
      return this.enqueueJob(key, undefined, work, options.signal);
    }
    return this.runWithLease(key, work, options.signal);
  }
  private async runWithLease<T>(
    key: string,
    work: () => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    const lease = this.accountLease!;
    const token = randomUUID();
    let acquired = false;
    try {
      acquired = await lease.acquire(this.scope, key, token, this.leaseTtlMs);
    } catch (error) {
      this.accounts.delete(key);
      throw error;
    }
    if (!acquired) {
      this.accounts.delete(key);
      throw new AppError(
        429,
        "HELP_PENDING",
        "A request is already pending for this account.",
      );
    }
    if (signal?.aborted) {
      this.accounts.delete(key);
      await lease.release(this.scope, key, token).catch(() => {});
      throw new AppError(
        503,
        "HELP_DEADLINE",
        "Trợ giúp hết thời gian xử lý; hãy thử lại.",
      );
    }
    if (this.pending.length >= this.queueLimit) {
      this.accounts.delete(key);
      await lease.release(this.scope, key, token).catch(() => {});
      throw new AppError(
        429,
        "HELP_BUSY",
        "Trợ giúp đang bận. Hãy thử lại sau.",
      );
    }
    return this.enqueueJob(key, token, work, signal);
  }
  private enqueueJob<T>(
    key: string,
    token: string | undefined,
    work: () => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const job: Job = {
        key,
        token,
        work,
        resolve: resolve as (value: unknown) => void,
        reject,
        signal,
        released: false,
        releaseSlot: () => Promise.resolve(),
        cleanup: () => {},
      };
      const abort = () => {
        const index = this.pending.indexOf(job);
        if (index >= 0) {
          this.pending.splice(index, 1);
          this.accounts.delete(key);
          job.cleanup();
          const failAbort = () =>
            reject(
              new AppError(
                503,
                "HELP_DEADLINE",
                "Trợ giúp hết thời gian xử lý; hãy thử lại.",
              ),
            );
          if (this.accountLease && job.token) {
            void this.accountLease
              .release(this.scope, key, job.token)
              .catch(() => {})
              .finally(failAbort);
          } else {
            failAbort();
          }
          return;
        }
        reject(
          new AppError(
            503,
            "HELP_DEADLINE",
            "Trợ giúp hết thời gian xử lý; hãy thử lại.",
          ),
        );
      };
      job.cleanup = () => signal?.removeEventListener("abort", abort);
      signal?.addEventListener("abort", abort, { once: true });
      this.pending.push(job);
      this.drain();
    });
  }
  private drain() {
    while (this.active < this.concurrency && this.pending.length) {
      const job = this.pending.shift()!;
      this.active++;
      job.releaseSlot = () => {
        if (job.released) return Promise.resolve();
        job.released = true;
        this.active--;
        this.accounts.delete(job.key);
        const released =
          this.accountLease && job.token
            ? this.accountLease.release(this.scope, job.key, job.token).catch(() => {})
            : Promise.resolve();
        this.drain();
        return released.then(() => undefined);
      };
      Promise.resolve()
        .then(() => {
          job.signal?.throwIfAborted();
          return job.work();
        })
        .then(
          (value) => {
            job.cleanup();
            if (this.accountLease) {
              void job.releaseSlot().then(() => job.resolve(value));
            } else {
              void job.releaseSlot();
              job.resolve(value);
            }
          },
          (error) => {
            job.cleanup();
            if (this.accountLease) {
              void job.releaseSlot().then(() => job.reject(error));
            } else {
              void job.releaseSlot();
              job.reject(error);
            }
          },
        );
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
