import { useState, type CSSProperties } from "react";

import type { FinanceBudgetAllocation, FinanceBudgetMonth, FinanceCategory, FinanceCategoryFlow, FinanceMonthlyReview, FinanceTransaction } from "../../../database/db";
import { financeCategoryColorMap, financeFlowLabels, financeFlowOrder } from "../financeCatalog";
import { formatMoney, getMonthSummary } from "../services/financeCalculations";
import { calculateBudgetRows, getBudgetSummary, type BudgetRow } from "../services/financeBudgetService";
import { auditFinanceRolloverChain } from "../services/financeCloseService";
import FinanceAnimatedAmount from "./FinanceAnimatedAmount";
import FinanceMeter from "./FinanceMeter";
import "./finance-budget-layout.css";

// Presentation only: category IDs, transaction assignment, and budget math stay intact.
const expenseGroups = [
  { label: "Home & essentials", categories: ["rent", "household", "personal care", "clothing"] },
  { label: "Food", categories: ["groceries", "dining"] },
  { label: "Getting around", categories: ["gas", "transportation", "travel"] },
  { label: "Activities & learning", categories: ["fitness", "volleyball", "language learning", "entertainment"] },
  { label: "Other", categories: [] },
];

function groupExpenseRows(rows: BudgetRow[]) {
  const groups = expenseGroups.map(({ label }) => ({ label, rows: [] as BudgetRow[] }));
  const other = groups.length - 1;
  for (const row of rows) {
    const name = row.category.name.trim().toLowerCase();
    const index = expenseGroups.findIndex((group) => group.categories.includes(name));
    groups[index < 0 ? other : index].rows.push(row);
  }
  return groups.filter((group) => group.rows.length > 0);
}

interface Props {
  balancesHidden: boolean;
  onToggleBalances: () => void;
  now: Date; categories: FinanceCategory[]; months: FinanceBudgetMonth[]; allocations: FinanceBudgetAllocation[]; transactions: FinanceTransaction[]; reviews: FinanceMonthlyReview[];
  onSetAllocation: (month: string, categoryId: number, amount: number) => Promise<void>; onSetBalance: (month: string, categoryId: number, balance: number | null) => Promise<void>; onCopyPrevious: (month: string) => Promise<number>; onManageCategories: () => void; onCloseMonth: (month: string) => void; onReopenMonth: (month: string) => Promise<void>;
}

function CategoryBalanceControl({ value, adjusted, onCommit }: { value: number; adjusted: boolean; onCommit: (balance: number | null) => Promise<void> }) {
  const [editing, setEditing] = useState(false); const [text, setText] = useState(String(value)); const [saving, setSaving] = useState(false);
  async function save() { const parsed = Number(text.replace(/[$,\s]/g, "")); if (!Number.isFinite(parsed)) return; setSaving(true); try { await onCommit(Math.round(parsed * 100) / 100); setEditing(false); } finally { setSaving(false); } }
  if (!editing) return <div className="finance-category-balance"><button type="button" className={adjusted ? "is-adjusted" : ""} onClick={() => { setText(String(value)); setEditing(true); }}><strong>{formatMoney(value)}</strong><small>{adjusted ? "Adjusted balance" : "Current balance"}</small></button></div>;
  return <div className="finance-category-balance is-editing"><label><span>$</span><input autoFocus aria-label="Current category balance" inputMode="decimal" value={text} onFocus={(event) => event.currentTarget.select()} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void save(); if (event.key === "Escape") setEditing(false); }} /></label><button type="button" disabled={saving} onClick={() => void save()}>Save</button>{adjusted && <button type="button" className="finance-balance-reset" disabled={saving} onClick={async () => { setSaving(true); try { await onCommit(null); setEditing(false); } finally { setSaving(false); } }}>Reset</button>}</div>;
}
function monthKey(date: Date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`; }
function shiftMonth(month: string, offset: number) { const [year, number] = month.split("-").map(Number); const date = new Date(year, number - 1 + offset, 1); return monthKey(date); }
function monthLabel(month: string) { const [year, number] = month.split("-").map(Number); return new Date(year, number - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" }); }
function actualLabel(flow: FinanceCategoryFlow) { return flow === "expense" ? "spent" : flow === "investment" ? "contributed" : flow === "income" ? "received" : "transferred"; }

function AllocationControl({ value, max, onCommit }: { value: number; max: number; onCommit: (amount: number) => Promise<void> }) {
  const [draft, setDraft] = useState(value);
  const [text, setText] = useState(value ? String(value) : "");
  const limit = Math.max(max, draft);
  function parseAmount(input: string) { const amount = Number(input.replace(/[$,\s]/g, "")); return Number.isFinite(amount) ? Math.max(0, Math.round(amount * 100) / 100) : value; }
  async function commit(amount: number) { setDraft(amount); setText(amount ? amount.toFixed(amount % 1 ? 2 : 0) : ""); if (amount !== value) await onCommit(amount); }
  return <div className="finance-allocation-control">
    <input aria-label="Budget slider" type="range" min="0" max={limit} step="25" value={draft}
      style={{ "--budget-slider-value": `${limit > 0 ? draft / limit * 100 : 0}%` } as CSSProperties}
      onChange={(event) => { const amount = Number(event.target.value); setDraft(amount); setText(String(amount)); }}
      onPointerUp={(event) => void commit(Number(event.currentTarget.value))}
      onKeyUp={(event) => { if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) void commit(Number(event.currentTarget.value)); }} />
    <label><span>$</span><input aria-label="Exact budget amount" inputMode="decimal" value={text} placeholder="0" onFocus={(event) => event.currentTarget.select()} onChange={(event) => setText(event.target.value)} onBlur={(event) => void commit(parseAmount(event.currentTarget.value))} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); if (event.key === "Escape") { setDraft(value); setText(value ? String(value) : ""); event.currentTarget.blur(); } }} /></label>
  </div>;
}

export default function FinanceBudget(props: Props) {
  const [month, setMonth] = useState(monthKey(props.now)); const [notice, setNotice] = useState(""); const [error, setError] = useState("");
  const budgetMonth = props.months.find((item) => item.month === month); const rows = calculateBudgetRows(month, props.allocations, props.categories, props.transactions);
  const review = props.reviews.find((item) => item.month === month && item.closedAt); const isFuture = month > monthKey(props.now);
  const actual = getMonthSummary(props.transactions, month, props.categories); const summary = getBudgetSummary(budgetMonth, rows, actual.income);
  const rolloverAudit = auditFinanceRolloverChain(props.reviews, props.allocations);
  const categoryColors = financeCategoryColorMap(props.categories);
  async function copyPrevious() { setError(""); setNotice(""); try { const count = await props.onCopyPrevious(month); setNotice(`${count} ${count === 1 ? "plan" : "plans"} copied.`); } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not copy the previous budget."); } }
  return <section className="finance-budget-view">
    <header className="finance-section-heading finance-reports-heading finance-period-header">
      <div><h2 className="app-section-title">Budget</h2>
        <div className="finance-report-month">
          <button type="button" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>←</button>
          <strong>{monthLabel(month)}</strong>
          <button type="button" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}>→</button>
        </div>
      </div>
      <div className="finance-period-controls">
        <button className="glass-button glass-button-compact finance-privacy-button" type="button" aria-pressed={props.balancesHidden} onClick={props.onToggleBalances}>{props.balancesHidden ? "Show amounts" : "Blur amounts"}</button>
      </div>
    </header>
    <section className="finance-month-strip finance-period-totals" aria-label="Budget totals">
      <article><span>Expected income</span><FinanceAnimatedAmount amount={summary.expectedIncome} hidden={props.balancesHidden} /></article>
      <article><span>Actual income</span><FinanceAnimatedAmount amount={actual.income} hidden={props.balancesHidden} /></article>
      <article><span title="Includes expenses, investments, and savings">Expected spend</span><FinanceAnimatedAmount amount={summary.budgeted} hidden={props.balancesHidden} /></article>
      <article><span title="Includes expenses, investments, and savings">Actual spend</span><FinanceAnimatedAmount amount={summary.spent} hidden={props.balancesHidden} /></article>
      <article><span>Unassigned</span><FinanceAnimatedAmount amount={summary.unassigned} hidden={props.balancesHidden} className={summary.unassigned < 0 ? "is-negative" : ""} /></article>
    </section>
    <div className="finance-budget-actions"><button type="button" className="glass-button glass-button-compact" onClick={copyPrevious}>Copy last month</button><button type="button" className="glass-button glass-button-compact" onClick={props.onManageCategories}>Manage categories</button>{review ? <button className="glass-button glass-button-compact finance-reopen-month" type="button" onClick={async () => { setError(""); try { await props.onReopenMonth(month); setNotice(`${monthLabel(month)} reopened.`); } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not reopen this month."); } }}>✓ Closed · Reopen</button> : <button className="glass-button glass-button-compact glass-button-primary finance-close-month" type="button" disabled={isFuture} onClick={() => props.onCloseMonth(month)}>{isFuture ? "Future month" : "Close month →"}</button>}{rolloverAudit.closedMonths > 0 && <small className={`finance-rollover-audit ${rolloverAudit.valid ? "is-valid" : "is-warning"}`}>{rolloverAudit.valid ? `✓ ${rolloverAudit.closedMonths} closed ${rolloverAudit.closedMonths === 1 ? "month" : "months"} · rollover chain verified` : `! ${rolloverAudit.issues.length} rollover ${rolloverAudit.issues.length === 1 ? "mismatch" : "mismatches"}`}</small>}{notice && <small className="is-positive">{notice}</small>}{error && <small className="is-negative">{error}</small>}</div>
    <div className="finance-budget-flows">{financeFlowOrder.map((flow) => {
      const flowRows = rows.filter((row) => row.category.flowType === flow); const planned = flowRows.reduce((total, row) => total + row.available, 0); const realized = flowRows.reduce((total, row) => total + row.actual, 0);
      function renderRow(row: BudgetRow) {
        const max = Math.max(500, Math.ceil(Math.max(summary.expectedIncome, row.available * 2, row.actual * 2) / 100) * 100);
        const hasPlan = row.available > 0;
        const over = hasPlan && row.actual > row.available && flow !== "income";
        const progressLabel = hasPlan
          ? `${Math.round(row.percentage)}% ${flow === "expense" ? "used" : "of plan"}`
          : row.actual > 0 ? "Unplanned" : "Not set";
        return <article key={`${month}:${row.category.id}`} className={over ? "is-over" : ""} style={{ "--category-color": categoryColors.get(row.category.id) } as CSSProperties}>
          <div className="finance-budget-category-copy">
            <div className="finance-budget-category-heading">
              <strong>{row.category.name}</strong>
              <small className="finance-balance-value finance-budget-actual-amount">{formatMoney(row.actual)} {actualLabel(flow)}</small>
            </div>
            {(row.rolloverAmount > 0 || Boolean(row.manualAdjustmentAmount)) && <small className="finance-balance-value">
              {[
                row.rolloverAmount > 0 ? `+${formatMoney(row.rolloverAmount)} rollover` : "",
                row.manualAdjustmentAmount ? `${row.manualAdjustmentAmount > 0 ? "+" : ""}${formatMoney(row.manualAdjustmentAmount)} adjustment` : "",
              ].filter(Boolean).join(" · ")}
            </small>}
          </div>
          <div className="finance-budget-progress">
            <FinanceMeter as="i" percentage={hasPlan ? row.percentage : 0} />
            <div><strong>{progressLabel}</strong>{over && <small>{flow === "expense" ? "Over budget" : "Over plan"}</small>}</div>
          </div>
          <AllocationControl key={`${row.category.id}:${row.baseAmount}`} value={row.baseAmount} max={max} onCommit={(amount) => props.onSetAllocation(month, row.category.id!, amount)} />
          <CategoryBalanceControl key={`${row.category.id}:${row.remaining}:${row.manualAdjustmentAmount ?? "base"}`} value={row.remaining} adjusted={Boolean(row.manualAdjustmentAmount)} onCommit={(balance) => props.onSetBalance(month, row.category.id!, balance)} />
        </article>;
      }
      return (<section className={`finance-budget-flow finance-panel flow-${flow}`} key={flow}><header><div><span className="finance-flow-mark">{flow === "expense" ? "−" : flow === "income" ? "+" : flow === "investment" ? "↗" : "◇"}</span><div><h3>{financeFlowLabels[flow]}</h3><small className="finance-balance-value">{formatMoney(realized)} {actualLabel(flow)} of {formatMoney(planned)} planned</small></div></div><strong className={`finance-balance-value ${planned - realized < 0 && flow !== "income" ? "is-negative" : ""}`}>{formatMoney(planned - realized)}</strong></header>
        {flow === "expense" ? (
          <div className="finance-budget-groups">
            {groupExpenseRows(flowRows).map((group) => {
              const spent = group.rows.reduce((total, row) => total + row.actual, 0);
              const available = group.rows.reduce((total, row) => total + row.available, 0);
              return <details className="finance-budget-expense-group" key={group.label} open>
                <summary>
                  <span className="finance-budget-group-chevron" aria-hidden="true">▸</span>
                  <span>{group.label}</span>
                  <small className="finance-balance-value">{formatMoney(spent)} spent / {formatMoney(available)} available</small>
                </summary>
                <div className="finance-budget-categories finance-category-pair-grid">{group.rows.map(renderRow)}</div>
              </details>;
            })}
          </div>
        ) : <div className="finance-budget-categories">{flowRows.map(renderRow)}</div>}
      </section>);
    })}</div>
  </section>;
}
