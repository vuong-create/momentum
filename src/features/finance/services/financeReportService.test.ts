import { describe, expect, it } from "vitest";

import type { FinanceCategory, FinanceTransaction } from "../../../database/db";
import type { BudgetRow } from "./financeBudgetService";
import { getComfortableSpendingRoom, getExpenseCategoryChanges, getTopExpenseMerchants } from "./financeReportService";

const category: FinanceCategory = { id: 1, name: "Dining", flowType: "expense", sortOrder: 0, createdAt: "", updatedAt: "" };
function row(actual: number): BudgetRow { return { month: "2026-08", categoryId: 1, baseAmount: 200, rolloverAmount: 0, createdAt: "", updatedAt: "", category, actual, available: 200, remaining: 200 - actual, percentage: actual / 2 }; }

describe("finance report insights", () => {
  it("deducts category overages before halving, without netting underspending", () => {
    const rows = [
      row(300),
      { ...row(2000), baseAmount: 3000, available: 3000 },
      { ...row(500), baseAmount: 800, available: 800, category: { ...category, flowType: "investment" as const } },
      { ...row(1000), baseAmount: 5000, category: { ...category, flowType: "income" as const } },
    ];
    expect(getComfortableSpendingRoom(rows, 0, { expenses: 2300, invested: 500, saved: 0 }))
      .toMatchObject({ unbudgeted: 1000, overages: 100, amount: 450 });
  });

  it("honors carryover and adjustments, but counts spending outside active categories", () => {
    const saving = { ...row(130), baseAmount: 100, rolloverAmount: 20, manualAdjustmentAmount: 10, available: 130,
      category: { ...category, flowType: "saving" as const } };
    expect(getComfortableSpendingRoom([saving], 101, { expenses: 3, invested: 0, saved: 130 }))
      .toMatchObject({ budgetedOutflow: 100, overages: 3, amount: 0, shortfall: 2 });
  });

  it("rounds the spendable half down to the cent", () => {
    expect(getComfortableSpendingRoom([], 10.01, { expenses: 0, invested: 0, saved: 0 }).amount).toBe(5);
  });

  it("groups top expense merchants for the selected period", () => {
    const transactions = [
      { date: "2026-08-01", type: "expense", merchant: "Wawa", amount: 12 },
      { date: "2026-08-02", type: "expense", merchant: "Wawa", amount: 8 },
      { date: "2026-08-03", type: "expense", merchant: "Aldi", amount: 18 },
      { date: "2026-07-01", type: "expense", merchant: "Old", amount: 99 },
      { date: "2026-08-04", type: "income", merchant: "Work", amount: 500 },
    ] as FinanceTransaction[];
    expect(getTopExpenseMerchants(transactions, "2026-08")).toEqual([{ merchant: "Wawa", amount: 20 }, { merchant: "Aldi", amount: 18 }]);
  });

  it("orders category changes by largest absolute movement", () => {
    expect(getExpenseCategoryChanges([row(175)], [row(100)])).toEqual([{ categoryId: 1, category: "Dining", current: 175, previous: 100, change: 75 }]);
  });
});
