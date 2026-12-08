import { AppError } from "./security.js";

export type OperationBudgetOptions = {
  maxGlobal?: number;
  maxPerAccount?: number;
};

function positiveLimit(raw: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function budgetLimitsFromEnv(
  prefix: string,
  defaults: { maxGlobal?: number; maxPerAccount?: number } = {},
): Required<OperationBudgetOptions> {
  return {
    maxGlobal: positiveLimit(
      process.env[`${prefix}_BUDGET_GLOBAL`],
      defaults.maxGlobal ?? 4,
    ),
    maxPerAccount: positiveLimit(
      process.env[`${prefix}_BUDGET_PER_ACCOUNT`],
      defaults.maxPerAccount ?? 2,
    ),
  };
}

export function createOperationBudget(
  errorCode: string,
  options: OperationBudgetOptions = {},
) {
  const maxGlobal = options.maxGlobal ?? 4;
  const maxPerAccount = options.maxPerAccount ?? 2;
  const accounts = new Map<string, number>();
  let active = 0;
  return async function run<T>(
    ownerId: string,
    work: () => Promise<T>,
    rejected: () => unknown,
  ): Promise<T> {
    const count = accounts.get(ownerId) ?? 0;
    if (active >= maxGlobal || count >= maxPerAccount) {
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
