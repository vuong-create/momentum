import type { FinanceCategory, FinanceTransaction } from "../../../database/db";
import type { BudgetRow } from "../services/financeBudgetService";
import { formatMoney } from "../services/financeCalculations";
import { getExpenseCategoryChanges, getExpenseRhythm } from "../services/financeReportService";

type Props = {
  period: string;
  previousLabel: string;
  currentRows: BudgetRow[];
  previousRows: BudgetRow[];
  transactions: FinanceTransaction[];
  categoryColors: ReadonlyMap<FinanceCategory["id"], string>;
};

export default function FinanceSpendingGraphics({ period, previousLabel, currentRows, previousRows, transactions, categoryColors }: Props) {
  const rhythm = getExpenseRhythm(transactions, period);
  const rhythmMax = Math.max(1, ...rhythm.map((entry) => entry.amount));
  const hasPrevious = previousRows.some((row) => row.category.flowType === "expense" && row.actual > 0);
  const changes = hasPrevious ? getExpenseCategoryChanges(currentRows, previousRows).filter((entry) => Math.abs(entry.change) >= .005) : [];
  const changeMax = Math.max(.01, ...changes.map((entry) => Math.abs(entry.change)));
  const monthly = period.length === 7;

  return <div className="finance-spending-graphics">
    <section className="finance-panel" aria-labelledby="finance-rhythm-title">
      <header>
        <h3 id="finance-rhythm-title">Spending rhythm</h3>
        <p>{monthly ? "Expenses by day range" : "Expenses by month"}</p>
      </header>
      {rhythm.some((entry) => entry.amount > 0) ? <ul>
        {rhythm.map(({ label, amount }) => <li key={label}>
          <span>{monthly ? `Days ${label}` : label}</span>
          <span className="finance-pixel-track finance-balance-value" aria-hidden="true"><i className="finance-pixel-fill" style={{ width: `${Math.max(0, amount) / rhythmMax * 100}%` }} /></span>
          <strong className="finance-balance-value">{formatMoney(amount)}</strong>
        </li>)}
      </ul> : <p className="finance-empty-copy">No expenses recorded for this period.</p>}
    </section>
    <section className="finance-panel" aria-labelledby="finance-biggest-changes-title">
      <header>
        <h3 id="finance-biggest-changes-title">Biggest changes</h3>
        <p>Compared with {previousLabel} · recorded expenses</p>
      </header>
      {changes.length ? <ul>
        {changes.map(({ categoryId, category, change }) => <li key={categoryId}>
          <span>{category}</span>
          <span className="finance-pixel-track finance-balance-value" aria-hidden="true"><i className="finance-pixel-fill" style={{ width: `${Math.abs(change) / changeMax * 100}%`, backgroundColor: categoryColors.get(categoryId) }} /></span>
          <strong className="finance-balance-value">{change > 0 ? "+" : ""}{formatMoney(change)}</strong>
        </li>)}
      </ul> : <p className="finance-empty-copy">{hasPrevious ? "No category changes in recorded expenses." : `No categorized expense history for ${previousLabel}.`}</p>}
    </section>
  </div>;
}
