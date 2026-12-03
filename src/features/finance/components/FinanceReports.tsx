import { useState, type CSSProperties } from "react";

import type { FinanceAccount, FinanceBudgetAllocation, FinanceBudgetMonth, FinanceCategory, FinanceCategoryFlow, FinanceMonthlyReview, FinanceTransaction } from "../../../database/db";
import { financeFlowLabels, financeFlowOrder } from "../financeCatalog";
import { calculateMonthReviewRows, calculateYearReviewRows, shiftMonthKey } from "../services/financeBudgetService";
import { formatMoney, getCashFlowRange, getInvestmentContributionBreakdown } from "../services/financeCalculations";
import { getComfortableSpendingRoom, getExpenseCategoryChanges, getTopExpenseMerchants } from "../services/financeReportService";
import FinanceMonthPace from "./FinanceMonthPace";
import "./finance-reports.css";

type ReportScope = "month" | "year";
interface Props {
  now: Date;
  accounts: FinanceAccount[];
  categories: FinanceCategory[];
  months: FinanceBudgetMonth[];
  allocations: FinanceBudgetAllocation[];
  transactions: FinanceTransaction[];
  reviews: FinanceMonthlyReview[];
  balancesHidden: boolean;
  onToggleBalances: () => void;
}
function chartPoints(values: number[], width = 680, height = 180) { if (!values.length) return ""; const min = Math.min(...values); const max = Math.max(...values); return values.map((value, index) => `${values.length === 1 ? width / 2 : index / (values.length - 1) * width},${height - ((value - min) / Math.max(1, max - min)) * (height - 28) - 14}`).join(" "); }
function currentMonth(now: Date) { return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`; }
function monthLabel(month: string) { const [year, number] = month.split("-").map(Number); return new Date(year, number - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" }); }
function balanceLabel(flow: FinanceCategoryFlow) { return flow === "expense" ? "Budget left" : flow === "investment" ? "Contribution left" : flow === "saving" ? "Transfer left" : "Income variance"; }

const financeCategoryPastels = [
  "#d9a6a1", "#dfb18e", "#dcc18c", "#d4cc91", "#b8ca9f",
  "#9fc4ad", "#9fc8c2", "#9fc2d0", "#a4b7d4", "#afaed3",
  "#c0acd0", "#cba9bf", "#d0a5ae", "#c9a691", "#c9b99d",
  "#bdc08f", "#94b9ac", "#97aec5", "#b7a5bf", "#adb8b3",
] as const;

function categoryColorMap(categories: FinanceCategory[]) {
  return new Map(
    categories
      .filter((category) => !category.deletedAt)
      .sort((first, second) => (first.sortOrder ?? 0) - (second.sortOrder ?? 0))
      .map((category, index) => [category.name, financeCategoryPastels[index % financeCategoryPastels.length]])
  );
}

export default function FinanceReports({ now, accounts, categories: categoryRecords, months, allocations, transactions, reviews, balancesHidden, onToggleBalances }: Props) {
  const [month, setMonth] = useState(currentMonth(now));
  const [scope, setScope] = useState<ReportScope>("month");
  const [openFlows, setOpenFlows] = useState<Record<FinanceCategoryFlow, boolean>>({ expense: false, investment: false, income: false, saving: false });
  const year = Number(month.slice(0, 4));
  const reportDate = scope === "year" ? new Date(year, 11, 15) : new Date(`${month}-15T12:00:00`);
  const flow = getCashFlowRange(transactions, reportDate, scope === "year" ? 12 : 6, categoryRecords);
  const flowMax = Math.max(1, ...flow.flatMap((item) => [item.income, item.expenses]));
  const reviewRows = scope === "year" ? calculateYearReviewRows(year, allocations, categoryRecords, transactions) : calculateMonthReviewRows(month, allocations, categoryRecords, transactions); const expenseRows = reviewRows.filter((row) => row.category.flowType === "expense" && (row.available > 0 || row.actual > 0));
  const savingsPoints = chartPoints(flow.map((item) => item.savingsRate), 680, 150);
  const totals = flow.slice(scope === "year" ? 0 : -1).reduce((sum, row) => ({
    income: sum.income + row.income,
    expenses: sum.expenses + row.expenses,
    invested: sum.invested + row.invested,
    saved: sum.saved + row.saved,
  }), { income: 0, expenses: 0, invested: 0, saved: 0 });
  const current = scope === "month" && month === currentMonth(now);
  const room = current ? getComfortableSpendingRoom(reviewRows, months.find((item) => item.month === month)?.expectedIncome ?? 0, totals) : null;
  const spendingRows = [...expenseRows].sort((a, b) => b.actual - a.actual || a.category.sortOrder - b.category.sortOrder);
  const otherSpending = Math.max(0, Math.round((totals.expenses - spendingRows.reduce((sum, row) => sum + row.actual, 0)) * 100) / 100);
  const expenseBudgetLeft = spendingRows.reduce((sum, row) => sum + row.remaining, 0) - otherSpending;
  const categoryColors = categoryColorMap(categoryRecords); const colorForCategory = (name: string, index = 0) => categoryColors.get(name) ?? financeCategoryPastels[index % financeCategoryPastels.length];
  const annualIncome = flow.reduce((total, item) => total + item.income, 0); const annualExpenses = flow.reduce((total, item) => total + item.expenses, 0); const displayedSavingsRate = scope === "year" ? (annualIncome ? Math.max(0, (annualIncome - annualExpenses) / annualIncome * 100) : 0) : flow.at(-1)?.savingsRate ?? 0;
  const investmentBreakdown = getInvestmentContributionBreakdown(transactions, accounts, scope === "year" ? String(year) : month); const investmentMax = Math.max(1, ...investmentBreakdown.byAccount.map((item) => item.amount), ...investmentBreakdown.byHolding.map((item) => item.amount));
  const selectedReview = scope === "month" ? reviews.find((item) => item.month === month && item.closedAt) : undefined; const reflections = selectedReview ? [selectedReview.reflectionWentWell && ["What went well", selectedReview.reflectionWentWell], selectedReview.reflectionChange && ["What to change", selectedReview.reflectionChange], selectedReview.reflectionRemember && ["Worth remembering", selectedReview.reflectionRemember]].filter(Boolean) as string[][] : [];
  const previousRows = scope === "month" ? calculateMonthReviewRows(shiftMonthKey(month, -1), allocations, categoryRecords, transactions) : [];
  const categoryChanges = scope === "month" ? getExpenseCategoryChanges(reviewRows, previousRows) : [];
  const topMerchants = getTopExpenseMerchants(transactions, scope === "year" ? String(year) : month);
  const rolloverBase = expenseRows.reduce((total, row) => total + row.baseAmount, 0); const rolloverIn = expenseRows.reduce((total, row) => total + row.rolloverAmount, 0); const manualAdjustments = expenseRows.reduce((total, row) => total + (row.manualAdjustmentAmount ?? 0), 0); const rolloverEligible = expenseRows.reduce((total, row) => total + Math.max(0, row.remaining), 0);
  return <section className="finance-reports-view">
    <header className="finance-section-heading finance-reports-heading finance-period-header">
      <div><h2>Reports</h2>
        <div className="finance-report-month">
          <button type="button" aria-label={`Previous ${scope}`} onClick={() => setMonth(scope === "year" ? `${year - 1}-${month.slice(5)}` : shiftMonthKey(month, -1))}>←</button>
          <strong>{scope === "year" ? year : monthLabel(month)}</strong>
          <button type="button" aria-label={`Next ${scope}`} onClick={() => setMonth(scope === "year" ? `${year + 1}-${month.slice(5)}` : shiftMonthKey(month, 1))}>→</button>
        </div>
      </div>
      <div className="finance-period-controls">
        <div className="finance-report-scope">{(["month", "year"] as const).map((item) => <button type="button" key={item} aria-pressed={scope === item} className={scope === item ? "is-selected" : ""} onClick={() => setScope(item)}>{item === "month" ? "Month" : "Year"}</button>)}</div>
        <button className="finance-privacy-button" type="button" aria-pressed={balancesHidden} onClick={onToggleBalances}>{balancesHidden ? "Show amounts" : "Blur amounts"}</button>
      </div>
    </header>
    <section className="finance-month-strip finance-period-totals" aria-label="Period totals">
      {([["Income", totals.income], ["Spent", totals.expenses], ["Invested & saved", totals.invested + totals.saved], ["Expense budget left", expenseBudgetLeft]] as const).map(([label, amount]) => <article key={label}><span>{label}</span><strong className="finance-balance-value">{formatMoney(amount)}</strong></article>)}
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
      {totals.expenses > 0 && <div className="finance-spending-mix" aria-hidden="true">
        {spendingRows.map((row, index) => row.actual > 0 && <i key={row.category.id} style={{ flexGrow: row.actual, backgroundColor: colorForCategory(row.category.name, index) }} />)}
        {otherSpending > 0 && <i style={{ flexGrow: otherSpending, backgroundColor: "#858585" }} />}
      </div>}
      {!spendingRows.length && !otherSpending && <p>No spending or expense budgets in this period.</p>}
      {spendingRows.map((row, index) => <details key={row.category.id} style={{ "--category-color": colorForCategory(row.category.name, index) } as CSSProperties}>
        <summary>
          <span className="finance-spending-name">{row.category.name}</span>
          <span className="finance-spending-track" aria-hidden="true"><i style={{ width: `${Math.min(100, Math.max(0, row.percentage))}%` }} /></span>
          <span><b className="finance-balance-value">{formatMoney(row.actual)}</b><small className="finance-balance-value">{row.available <= 0 ? "No budget" : `${formatMoney(Math.abs(row.remaining))} ${row.remaining < 0 ? "over" : "left"}`}</small></span>
        </summary>
        <dl>{([["Base budget", row.baseAmount], ["Rolled in", row.rolloverAmount], ["Adjustment", row.manualAdjustmentAmount ?? 0], ["Available", row.available], [scope === "year" ? "Monthly average" : "Prior 3-month average", row.averageActual]] as const).map(([label, value]) => <div key={label}><dt>{label}</dt><dd className="finance-balance-value">{formatMoney(value)}</dd></div>)}</dl>
      </details>)}
      {otherSpending > 0 && <div className="finance-spending-other"><span>Spending outside active expense categories</span><b className="finance-balance-value">{formatMoney(otherSpending)}</b></div>}
    </section>

    <details className="finance-panel finance-report-more">
      <summary>More analysis <small>Trends, merchants, investments, and rollover</small></summary>
      <div className="finance-report-more-content">

    <section className="finance-month-review finance-panel">
      <header><div><h3>Income, investment & saving plans</h3></div></header>
      <div className="finance-review-flows">{financeFlowOrder.filter((flow) => flow !== "expense").map((flow) => {
        const rows = reviewRows.filter((row) => row.category.flowType === flow); const visibleRows = rows.filter((row) => row.available > 0 || row.actual > 0 || row.averageActual > 0); const planned = rows.reduce((total, row) => total + row.available, 0); const actual = rows.reduce((total, row) => total + row.actual, 0); const remaining = planned - actual; const percentage = planned ? actual / planned * 100 : 0;
        const balance = flow === "income" ? actual - planned : remaining;
        return <section className={`finance-review-flow flow-${flow} ${openFlows[flow] ? "is-open" : ""}`} key={flow}><button type="button" aria-expanded={openFlows[flow]} onClick={() => setOpenFlows((current) => ({ ...current, [flow]: !current[flow] }))}><span className="finance-review-flow-mark">{flow === "income" ? "+" : flow === "investment" ? "↗" : "◇"}</span><div><strong>{financeFlowLabels[flow]}</strong><small>{formatMoney(actual)} actual · {planned ? `${Math.round(percentage)}% of plan` : "no plan set"}</small></div><i><b style={{ width: `${Math.min(100, percentage)}%` }} /></i><span><small>{balanceLabel(flow)}</small><strong className={balance < 0 ? "is-negative" : ""}>{balance >= 0 && flow === "income" ? "+" : ""}{formatMoney(balance)}</strong></span><em>{openFlows[flow] ? "−" : "+"}</em></button>{openFlows[flow] && <div className="finance-review-category-list">{visibleRows.map((row) => { const rowBalance = flow === "income" ? row.actual - row.available : row.remaining; return <article key={row.category.id}><header><strong>{row.category.name}</strong><span className={rowBalance < 0 ? "is-negative" : ""}>{rowBalance < 0 && flow !== "income" ? `${formatMoney(Math.abs(rowBalance))} over` : `${flow === "income" && rowBalance > 0 ? "+" : ""}${formatMoney(rowBalance)} ${flow === "income" ? "variance" : "left"}`}</span></header><div className="finance-review-category-track"><i style={{ width: `${Math.min(100, row.percentage)}%` }} /></div><footer><span>Base<b>{formatMoney(row.baseAmount)}</b></span><span>Rolled in<b>{formatMoney(row.rolloverAmount)}</b></span><span>Adjustment<b>{formatMoney(row.manualAdjustmentAmount ?? 0)}</b></span><span>Available<b>{formatMoney(row.available)}</b></span><span>Actual<b>{formatMoney(row.actual)}</b></span><span>{scope === "year" ? "Monthly avg" : "3M average"}<b>{formatMoney(row.averageActual)}</b></span></footer></article>; })}</div>}</section>;
      })}</div>
      {selectedReview && <section className="finance-closed-review"><header><span>✓ Closed {new Date(selectedReview.closedAt!).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span><strong>{formatMoney(selectedReview.rolloverEarned)} carried forward</strong></header>{reflections.length ? <div>{reflections.map(([title, copy]) => <article key={title}><span>{title}</span><p>{copy}</p></article>)}</div> : <p>This month was closed without written reflections.</p>}</section>}
    </section>

    <div className="finance-report-grid finance-report-insights">
      <section className="finance-panel finance-rollover-story"><header><div><span className="text-label">Where the plan came from</span><h3>{scope === "month" ? "Rollover story" : "Annual plan makeup"}</h3></div><small>{scope === "month" ? monthLabel(month) : year}</small></header><div><article><span>Base plan</span><strong>{formatMoney(rolloverBase)}</strong></article><article><span>Rolled in</span><strong>{formatMoney(rolloverIn)}</strong></article><article><span>Manual adjustments</span><strong className={manualAdjustments < 0 ? "is-negative" : ""}>{manualAdjustments > 0 ? "+" : ""}{formatMoney(manualAdjustments)}</strong></article><article><span>{selectedReview ? "Carried forward" : "Eligible at close"}</span><strong>{formatMoney(selectedReview?.rolloverEarned ?? rolloverEligible)}</strong></article></div><p>{scope === "month" ? "Positive unused expense balances are selected automatically when you close the month. You can turn off any category before confirming." : "Annual totals include new allocations, January's opening rollover, and balance adjustments. Money carried between months is counted only once."}</p></section>
      <section className="finance-panel finance-merchant-insight"><header><div><span className="text-label">Spending texture</span><h3>Top merchants</h3></div><small>{topMerchants.length} shown</small></header>{topMerchants.length ? <div>{topMerchants.map((item, index) => <article key={item.merchant}><em>{String(index + 1).padStart(2, "0")}</em><span>{item.merchant}</span><strong>{formatMoney(item.amount)}</strong></article>)}</div> : <p className="finance-empty-copy">No expense merchants recorded for this {scope}.</p>}</section>
    </div>
    {scope === "month" && <section className="finance-panel finance-category-changes"><header><div><span className="text-label">Compared with {monthLabel(shiftMonthKey(month, -1))}</span><h3>Month-over-month category movement</h3></div><small>Largest changes first</small></header>{categoryChanges.length ? <div>{categoryChanges.map((item) => <article key={item.categoryId}><span>{item.category}</span><i><b className={item.change > 0 ? "is-up" : "is-down"} style={{ width: `${Math.min(100, Math.abs(item.change) / Math.max(1, ...categoryChanges.map((entry) => Math.abs(entry.change))) * 100)}%` }} /></i><strong className={item.change > 0 ? "is-negative" : "is-positive"}>{item.change > 0 ? "+" : ""}{formatMoney(item.change)}</strong><small>{formatMoney(item.previous)} → {formatMoney(item.current)}</small></article>)}</div> : <p className="finance-empty-copy">Two months of categorized spending will reveal changes here.</p>}</section>}

    <div className="finance-report-grid">
      <section className="finance-panel finance-savings-trend"><header><div><span className="text-label">Behavior over balance</span><h3>Savings rate</h3></div><strong>{displayedSavingsRate.toFixed(0)}%</strong></header><svg viewBox="0 0 680 150" preserveAspectRatio="none" role="img" aria-label={`${scope === "year" ? "Annual" : "Six month"} savings rate`}><defs><linearGradient id="finance-savings-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#91b49c" stopOpacity=".22"/><stop offset="1" stopColor="#91b49c" stopOpacity="0"/></linearGradient></defs>{savingsPoints && <polygon points={`0,150 ${savingsPoints} 680,150`} fill="url(#finance-savings-fill)" />}<line x1="0" y1="112" x2="680" y2="112" stroke="rgba(255,255,255,.07)" strokeDasharray="5 6" vectorEffect="non-scaling-stroke"/><polyline points={savingsPoints} fill="none" stroke="#9fbea9" strokeWidth="2" vectorEffect="non-scaling-stroke" />{flow.map((item, index) => { const point = savingsPoints.split(" ")[index]?.split(",") ?? [0, 0]; return <circle key={item.month} cx={point[0]} cy={point[1]} r={index === flow.length - 1 ? "5" : "3"} fill={index === flow.length - 1 ? "#d4e4d8" : "#9ab8a2"} />; })}</svg><footer>{flow.map((item) => <span key={item.month}>{item.label}<b>{item.savingsRate.toFixed(0)}%</b></span>)}</footer></section>
      <section className="finance-panel finance-report-flow"><header><div><span className="text-label">Cash flow</span><h3>Income vs. spending</h3></div><small>{scope === "year" ? "Twelve months" : "Six months"}</small></header><div className="finance-report-bars">{flow.map((item) => <span key={item.month}><i className="income" style={{ height: `${item.income / flowMax * 100}%` }} /><i className="expense" style={{ height: `${item.expenses / flowMax * 100}%` }} /><small>{item.label}</small></span>)}</div><footer><span><i className="income" /> Income</span><span><i className="expense" /> Spending</span></footer></section>
    </div>

    <section className="finance-panel finance-investment-report"><header><div><span className="text-label">Capital in motion</span><h3>Investment contributions</h3></div><div><strong>{formatMoney(investmentBreakdown.total)}</strong><small>{scope === "year" ? year : monthLabel(month)}</small></div></header>{investmentBreakdown.total ? <div><section><h4>By account</h4>{investmentBreakdown.byAccount.map((item) => <article key={item.label}><span>{item.label}</span><i><b style={{ width: `${item.amount / investmentMax * 100}%` }} /></i><strong>{formatMoney(item.amount)}</strong></article>)}</section><section><h4>By holding</h4>{investmentBreakdown.byHolding.map((item) => <article key={item.label}><span>{item.label}</span><i><b style={{ width: `${item.amount / investmentMax * 100}%` }} /></i><strong>{formatMoney(item.amount)}</strong></article>)}</section></div> : <p className="finance-empty-copy">Investment contributions for this {scope} will gather here.</p>}</section>


      </div>
    </details>
  </section>;
}
