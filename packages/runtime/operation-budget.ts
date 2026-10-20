import { AppError } from "./security.js";

export function createOperationBudget(errorCode: string) {
  const accounts = new Map<string, number>();
  let active = 0;
  return async function run<T>(
    ownerId: string,
    work: () => Promise<T>,
    rejected: () => unknown,
  ): Promise<T> {
    const count = accounts.get(ownerId) ?? 0;
    if (active >= 4 || count >= 2) {
      rejected();
      throw new AppError(429, errorCode, "Optional session work is busy.");
    }
    active++;
    accounts.set(ownerId, count + 1);
    try {
      return await work();
    } finally {
      active--;
      const remaining = accounts.get(ownerId)! - 1;
      if (remaining) accounts.set(ownerId, remaining);
      else accounts.delete(ownerId);
    }
  };
}
