import type { FinanceAccountType, FinanceCategory, FinanceCategoryFlow, FinanceTransactionType } from "../../database/db";

const financeCategoryPastels = [
  "#d9a6a1", "#dfb18e", "#dcc18c", "#d4cc91", "#b8ca9f",
  "#9fc4ad", "#9fc8c2", "#9fc2d0", "#a4b7d4", "#afaed3",
  "#c0acd0", "#cba9bf", "#d0a5ae", "#c9a691", "#c9b99d",
  "#bdc08f", "#94b9ac", "#97aec5", "#b7a5bf", "#adb8b3",
] as const;

export function financeCategoryColorMap(categories: FinanceCategory[]) {
  return new Map(
    categories
      .filter((category) => !category.deletedAt)
      .sort((first, second) => (first.sortOrder ?? 0) - (second.sortOrder ?? 0))
      .map((category, index) => [category.id, financeCategoryPastels[index % financeCategoryPastels.length]])
  );
}

export const financeAccountTypes: Array<{ value: FinanceAccountType; label: string }> = [
  { value: "checking", label: "Checking" },
  { value: "savings", label: "Savings" },
  { value: "credit", label: "Credit Card" },
  { value: "investment", label: "Investment" },
  { value: "retirement", label: "Retirement" },
  { value: "cash", label: "Cash" },
];

export const financeTransactionTypes: Array<{ value: Exclude<FinanceTransactionType, "adjustment">; label: string }> = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
  { value: "transfer", label: "Transfer" },
  { value: "investment", label: "Investment" },
];

export const financeFlowLabels: Record<FinanceCategoryFlow, string> = {
  expense: "Expense",
  investment: "Investment",
  income: "Income",
  saving: "Long-term Saving",
};

export const financeFlowOrder: FinanceCategoryFlow[] = ["expense", "investment", "income", "saving"];

export const financeCategories: Array<{ name: string; flowType: FinanceCategoryFlow }> = [
  ...["Rent", "Groceries", "Dining", "Household", "Personal Care", "Clothing", "Fitness", "Volleyball", "Language Learning", "Entertainment", "Gifts", "Travel", "Transportation", "Chump", "Gas", "Subscriptions", "Miscellaneous"].map((name) => ({ name, flowType: "expense" as const })),
  ...["Vanguard Brokerage", "Crypto", "Individual Stocks"].map((name) => ({ name, flowType: "investment" as const })),
  ...["NEO", "SJVBC"].map((name) => ({ name, flowType: "income" as const })),
  { name: "HYSA", flowType: "saving" },
];

export function accountTypeLabel(type: FinanceAccountType) {
  return financeAccountTypes.find((item) => item.value === type)?.label ?? type;
}
