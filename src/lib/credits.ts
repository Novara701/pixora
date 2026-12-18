import { CREDIT_COSTS, DEFAULT_PLANS } from "@/lib/utils";
import { repo } from "@/lib/db";
import { type CreditAccount, type CreditTransaction } from "@/types";

export function getCreditCost(operation: string, overrides?: Partial<Record<string, number>>): number {
  const table = { ...CREDIT_COSTS, ...(overrides ?? {}) };
  return table[operation] ?? 0;
}

export async function getCreditAccount(userId: string): Promise<CreditAccount | null> {
  return repo.creditAccounts.findOneBy((a) => a.userId === userId);
}

export async function ensureCreditAccount(userId: string): Promise<CreditAccount> {
  let account = await getCreditAccount(userId);
  if (!account) {
    account = await repo.creditAccounts.create({
      userId,
      balance: 0,
      totalEarned: 0,
      totalSpent: 0,
    });
  }
  return account;
}

export async function addCredits(userId: string, amount: number, description: string, referenceId?: string): Promise<CreditAccount> {
  const account = await ensureCreditAccount(userId);
  await repo.creditTransactions.create({
    userId,
    type: "earn",
    amount,
    description,
    referenceId,
  });
  const updated = await repo.creditAccounts.update(account.id, {
    balance: account.balance + amount,
    totalEarned: account.totalEarned + amount,
  });
  return updated!;
}

export async function deductCredits(userId: string, amount: number, description: string, referenceId?: string): Promise<{ ok: boolean; balance?: number; account?: CreditAccount }> {
  const account = await ensureCreditAccount(userId);
  if (account.balance < amount) {
    return { ok: false, balance: account.balance, account };
  }
  await repo.creditTransactions.create({
    userId,
    type: "spend",
    amount,
    description,
    referenceId,
  });
  const updated = await repo.creditAccounts.update(account.id, {
    balance: account.balance - amount,
    totalSpent: account.totalSpent + amount,
  });
  return { ok: true, balance: (updated?.balance ?? 0), account: updated ?? undefined };
}

export function grantPlanCredits(plan: { id: string; credits: number }): (userId: string) => Promise<CreditAccount> {
  return async (userId) => addCredits(userId, plan.credits, `Monthly plan credits: ${plan.id}`, plan.id);
}

export const plans = DEFAULT_PLANS;
