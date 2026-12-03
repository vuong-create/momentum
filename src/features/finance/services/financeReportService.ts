import type { FinanceTransaction } from "../../../database/db";
import type { BudgetRow } from "./financeBudgetService";
import { financeMerchantLabel } from "./financeCalculations";

type RecordedOutflows = { expenses: number; invested: number; saved: number };

export function getComfortableSpendingRoom(rows: BudgetRow[], expectedIncome: number, recorded: RecordedOutflows) {
  const cents = (amount: number) => Math.round(amount * 100);
  const budgetedIncome = rows.filter((row) => row.category.flowType === "income")
    .reduce((total, row) => total + cents(row.baseAmount), 0) || cents(expectedIncome);
  const outflowRows = rows.filter((row) => row.category.flowType !== "income");
  const budgetedOutflow = outflowRows.reduce((total, row) => total + cents(row.baseAmount), 0);
  const unbudgeted = budgetedIncome - budgetedOutflow;
  const groups = [
    ["expense", recorded.expenses],
    ["investment", recorded.invested],
    ["saving", recorded.saved],
  ] as const;
  const overages = groups.reduce((total, [type, actual]) => {
    const group = outflowRows.filter((row) => row.category.flowType === type);
    const categorized = group.reduce((sum, row) => sum + cents(row.actual), 0);
    const categoryOverages = group.reduce((sum, row) => sum + Math.max(0, cents(row.actual) - Math.max(0, cents(row.available))), 0);
    return total + categoryOverages + Math.max(0, cents(actual) - categorized);
  }, 0);
  const remaining = unbudgeted - overages;
  return {
    budgetedIncome: budgetedIncome / 100,
    budgetedOutflow: budgetedOutflow / 100,
    unbudgeted: unbudgeted / 100,
    overages: overages / 100,
    amount: Math.floor(Math.max(0, remaining) / 2) / 100,
    shortfall: Math.max(0, -remaining) / 100,
  };
}

export function getTopExpenseMerchants(transactions: FinanceTransaction[], periodPrefix: string, limit = 6) {
  const totals = new Map<string, number>();
  for (const item of transactions) {
    if (item.deletedAt || item.type !== "expense" || !item.date.startsWith(periodPrefix)) continue;
    const merchant = financeMerchantLabel(item.merchant);
    totals.set(merchant, (totals.get(merchant) ?? 0) + item.amount);
  }
  return [...totals].map(([merchant, amount]) => ({ merchant, amount: Math.round(amount * 100) / 100 })).sort((a, b) => b.amount - a.amount || a.merchant.localeCompare(b.merchant)).slice(0, limit);
}

export function getExpenseRhythm(transactions: FinanceTransaction[], period: string) {
  const [year, month] = period.split("-").map(Number);
  const days = month ? new Date(year, month, 0).getDate() : 0;
  const numberOfBuckets = month ? Math.ceil(days / 7) : 12;
  const monthName = new Intl.DateTimeFormat("en-US", { month: "short" });
  const buckets = Array.from({ length: numberOfBuckets }, (_, index) => ({
    label: month ? `${index * 7 + 1}–${Math.min((index + 1) * 7, days)}` : monthName.format(new Date(year, index, 1)),
    cents: 0,
  }));
  for (const item of transactions) {
    if (item.deletedAt || item.type !== "expense" || !item.date.startsWith(`${period}-`)) continue;
    const index = month ? Math.floor((Number(item.date.slice(8, 10)) - 1) / 7) : Number(item.date.slice(5, 7)) - 1;
    if (buckets[index]) buckets[index].cents += Math.round(item.amount * 100);
  }
  return buckets.map(({ label, cents }) => ({ label, amount: cents / 100 }));
}

export function getExpenseCategoryChanges(currentRows: BudgetRow[], previousRows: BudgetRow[], limit = 6) {
  const previous = new Map(previousRows.filter((row) => row.category.flowType === "expense").map((row) => [row.category.id!, row.actual]));
  return currentRows
    .filter((row) => row.category.flowType === "expense" && (row.actual > 0 || (previous.get(row.category.id!) ?? 0) > 0))
    .map((row) => ({ categoryId: row.category.id!, category: row.category.name, current: row.actual, previous: previous.get(row.category.id!) ?? 0, change: row.actual - (previous.get(row.category.id!) ?? 0) }))
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change) || a.category.localeCompare(b.category))
    .slice(0, limit);
}
