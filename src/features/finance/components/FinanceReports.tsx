import { useState, type CSSProperties } from "react";

import type { FinanceBudgetAllocation, FinanceBudgetMonth, FinanceCategory, FinanceTransaction } from "../../../database/db";
import { financeCategoryColorMap } from "../financeCatalog";
import { calculateBudgetRows, calculateMonthReviewRows, calculateYearReviewRows, shiftMonthKey } from "../services/financeBudgetService";
import { formatMoney, getMonthSummary } from "../services/financeCalculations";
import { getComfortableSpendingRoom, getTopExpenseMerchants } from "../services/financeReportService";
import FinanceMonthPace from "./FinanceMonthPace";
import FinanceSpendingGraphics from "./FinanceSpendingGraphics";
import FinanceSpendingMix from "./FinanceSpendingMix";
import FinanceAnimatedAmount from "./FinanceAnimatedAmount";
import FinanceMeter from "./FinanceMeter";
import type { FinanceReportLedgerFilter } from "./FinanceTransactions";
import "./finance-reports.css";

type ReportScope = "month" | "year";
interface Props {
  now: Date;
  categories: FinanceCategory[];
  months: FinanceBudgetMonth[];
  allocations: FinanceBudgetAllocation[];
  transactions: FinanceTransaction[];
  balancesHidden: boolean;
  onToggleBalances: () => void;
  onViewTransactions: (filter: FinanceReportLedgerFilter) => void;
}
function currentMonth(now: Date) { return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`; }
function monthLabel(month: string) { const [year, number] = month.split("-").map(Number); return new Date(year, number - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" }); }

export default function FinanceReports({ now, categories: categoryRecords, months, allocations, transactions, balancesHidden, onToggleBalances, onViewTransactions }: Props) {
  const [month, setMonth] = useState(currentMonth(now));
  const [scope, setScope] = useState<ReportScope>("month");
  const [merchantLimit, setMerchantLimit] = useState<10 | 25>(10);
  const year = Number(month.slice(0, 4));
  const period = scope === "year" ? String(year) : month;
  const reviewRows = scope === "year" ? calculateYearReviewRows(year, allocations, categoryRecords, transactions) : calculateMonthReviewRows(month, allocations, categoryRecords, transactions); const expenseRows = reviewRows.filter((row) => row.category.flowType === "expense" && (row.available > 0 || row.actual > 0));
  const totals = getMonthSummary(transactions, period, categoryRecords);
  const current = scope === "month" && month === currentMonth(now);
  const room = current ? getComfortableSpendingRoom(reviewRows, months.find((item) => item.month === month)?.expectedIncome ?? 0, totals) : null;
  const spendingRows = [...expenseRows].sort((a, b) => b.actual - a.actual || a.category.sortOrder - b.category.sortOrder);
  const otherSpending = Math.max(0, Math.round((totals.expenses - spendingRows.reduce((sum, row) => sum + row.actual, 0)) * 100) / 100);
  const expenseBudgetLeft = spendingRows.reduce((sum, row) => sum + row.remaining, 0) - otherSpending;
  const categoryColors = financeCategoryColorMap(categoryRecords);
  const topMerchants = getTopExpenseMerchants(transactions, period, merchantLimit);
  return <section className="finance-reports-view">
    <header className="finance-section-heading finance-reports-heading finance-period-header">
      <div><h2 className="app-section-title">Reports</h2>
        <div className="finance-report-month">
          <button type="button" aria-label={`Previous ${scope}`} onClick={() => setMonth(scope === "year" ? `${year - 1}-${month.slice(5)}` : shiftMonthKey(month, -1))}>←</button>
          <strong>{scope === "year" ? year : monthLabel(month)}</strong>
          <button type="button" aria-label={`Next ${scope}`} onClick={() => setMonth(scope === "year" ? `${year + 1}-${month.slice(5)}` : shiftMonthKey(month, 1))}>→</button>
        </div>
      </div>
      <div className="finance-period-controls">
        <div className="finance-report-scope">{(["month", "year"] as const).map((item) => <button type="button" key={item} aria-pressed={scope === item} className={scope === item ? "is-selected" : ""} onClick={() => setScope(item)}>{item === "month" ? "Month" : "Year"}</button>)}</div>
        <button className="glass-button glass-button-compact finance-privacy-button" type="button" aria-pressed={balancesHidden} onClick={onToggleBalances}>{balancesHidden ? "Show amounts" : "Blur amounts"}</button>
      </div>
    </header>
    <section className="finance-month-strip finance-period-totals" aria-label="Period totals">
      {([["Income", totals.income], ["Spent", totals.expenses], ["Invested & saved", totals.invested + totals.saved], ["Expense budget left", expenseBudgetLeft]] as const).map(([label, amount]) => <article key={label}><span>{label}</span><FinanceAnimatedAmount amount={amount} hidden={balancesHidden} /></article>)}
    </section>

    {room && <div className="finance-overview-insights finance-report-support">
      <FinanceMonthPace rows={reviewRows} now={now} recordedExpenses={totals.expenses} />
      <section className="finance-panel finance-spending-room">
        <h3>Comfortable spending room</h3>
        <strong className="finance-balance-value">{room.budgetedIncome > 0 ? formatMoney(room.amount) : "—"}</strong>
        <p>{room.budgetedIncome > 0 ? "Based on your monthly budget, not available cash." : "Set your planned income in Budget to see an estimate."}</p>
        <details>
          <summary>How it’s calculated</summary>
          <dl>
            <dt>Budgeted income</dt><dd className="finance-balance-value">{formatMoney(room.budgetedIncome)}</dd>
            <dt>New allocations: expenses, investing, saving</dt><dd className="finance-balance-value">{formatMoney(room.budgetedOutflow)}</dd>
            <dt>Unbudgeted funds</dt><dd className="finance-balance-value">{formatMoney(room.unbudgeted)}</dd>
            <dt>Overages and unbudgeted outflow</dt><dd className="finance-balance-value">{formatMoney(room.overages)}</dd>
            {room.shortfall > 0 && <><dt>Shortfall before the cushion</dt><dd className="finance-balance-value">{formatMoney(room.shortfall)}</dd></>}
          </dl>
          <p>Set aside half of what’s left after overages. Carryover and balance adjustments help cover category spending without counting as new allocations.</p>
        </details>
      </section>
    </div>}

    <section className="finance-panel finance-spending-breakdown" aria-labelledby="finance-spending-title">
      <header><div><span className="text-label">{scope === "year" ? year : monthLabel(month)}</span><h3 id="finance-spending-title">Spending by category</h3></div><strong className="finance-balance-value">{formatMoney(totals.expenses)}</strong></header>
      {totals.expenses > 0 && <FinanceSpendingMix key={period} balancesHidden={balancesHidden} segments={[
        ...spendingRows.filter((row) => row.actual > 0).map((row) => ({
          id: String(row.category.id), label: row.category.name, amount: row.actual, color: categoryColors.get(row.category.id),
        })),
        ...(otherSpending > 0 ? [{ id: "other", label: "Spending outside active expense categories", amount: otherSpending }] : []),
      ]} />}
      {!spendingRows.length && !otherSpending && <p>No spending or expense budgets in this period.</p>}
      <div className="finance-category-pair-grid finance-report-categories-grid">
      {spendingRows.map((row) => <div className="finance-report-category" key={row.category.id}>
      <details className={row.available > 0 && row.remaining < 0 ? "is-over" : undefined} style={{ "--category-color": categoryColors.get(row.category.id) } as CSSProperties}>
        <summary>
          <span className="finance-spending-name">{row.category.name}</span>
          <span className="finance-spending-amount"><b className="finance-balance-value">{formatMoney(row.actual)}</b><small className="finance-balance-value">{row.available <= 0 ? "No budget" : `${formatMoney(Math.abs(row.remaining))} ${row.remaining < 0 ? "over" : "left"}`}</small></span>
          <FinanceMeter className="finance-spending-track" percentage={row.available > 0 ? row.percentage : 0} />
        </summary>
        <dl>{([["Base budget", row.baseAmount], ["Rolled in", row.rolloverAmount], ["Adjustment", row.manualAdjustmentAmount ?? 0], ["Available", row.available], [scope === "year" ? "Monthly average" : "Prior 3-month average", row.averageActual]] as const).map(([label, value]) => <div key={label}><dt>{label}</dt><dd className="finance-balance-value">{formatMoney(value)}</dd></div>)}</dl>
      </details>
      <button type="button" className="finance-report-ledger-button finance-report-category-ledger" title="View transactions"
        aria-label={`View transactions for ${row.category.name}`}
        onClick={() => { if (row.category.id !== undefined) onViewTransactions({ period, categoryId: row.category.id }); }}>
        <span aria-hidden="true">↗</span>
      </button>
      </div>)}
      </div>
      {otherSpending > 0 && <div className="finance-spending-other"><span>Spending outside active expense categories</span><b className="finance-balance-value">{formatMoney(otherSpending)}</b></div>}
    </section>

    <FinanceSpendingGraphics
      period={period}
      previousLabel={scope === "year" ? String(year - 1) : monthLabel(shiftMonthKey(month, -1))}
      currentRows={reviewRows}
      previousRows={scope === "year"
        ? calculateYearReviewRows(year - 1, allocations, categoryRecords, transactions)
        : calculateBudgetRows(shiftMonthKey(month, -1), allocations, categoryRecords, transactions)}
      transactions={transactions}
      categoryColors={categoryColors}
    />

    <section className="finance-panel finance-spending-texture" aria-labelledby="finance-merchant-title">
      <header>
        <div><span className="text-label">Spending texture</span><h3 id="finance-merchant-title">Top merchants</h3></div>
        <div className="finance-report-scope" role="group" aria-label="Merchant ranking size">
          {([10, 25] as const).map((limit) => <button key={limit} type="button" className={merchantLimit === limit ? "is-selected" : ""} aria-pressed={merchantLimit === limit} onClick={() => setMerchantLimit(limit)}>Top {limit}</button>)}
        </div>
      </header>
      <div className="finance-merchant-scroll" key={`${period}:${merchantLimit}`} role="region" aria-label="Ranked merchant spending" tabIndex={topMerchants.length ? 0 : undefined}>
        {topMerchants.length ? <ol>
          {topMerchants.map((item, index) => <li key={item.merchant}>
            <span className="finance-merchant-rank" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <span>{item.merchant}</span>
            <strong className="finance-balance-value">{formatMoney(item.amount)}</strong>
            <button type="button" className="finance-report-ledger-button" title="View transactions"
              aria-label={`View transactions for ${item.merchant}`}
              onClick={() => onViewTransactions({ period, merchant: item.merchant })}>
              <span aria-hidden="true">↗</span>
            </button>
          </li>)}
        </ol> : <p className="finance-empty-copy">No expense merchants recorded for this {scope}.</p>}
      </div>
    </section>
  </section>;
}
