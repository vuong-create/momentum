import { useEffect, useRef, useState } from "react";

import type { FinanceAccount, FinanceCategory, FinanceTransaction } from "../../../database/db";
import { financeMerchantLabel, formatMoney, isTransactionHiddenFromLedger, transactionSignedAmount } from "../services/financeCalculations";
import { buildFinanceTransactionsCsv } from "../services/financeLedgerDataService";
import FinanceLedgerAuditModal from "./FinanceLedgerAuditModal";

type Visibility = "visible" | "all" | "hidden";
export type FinanceReportLedgerFilter = { period: string } & ({ categoryId: number } | { merchant: string });
interface Props { reportFilter?: FinanceReportLedgerFilter | null; accounts: FinanceAccount[]; categories: FinanceCategory[]; transactions: FinanceTransaction[]; recurringCount: number; recurringDueCount: number; onRecurring: () => void; onImport: () => void; onEdit: (item: FinanceTransaction) => void; onDelete: (item: FinanceTransaction) => Promise<void>; onSetVisibility: (item: FinanceTransaction, hidden: boolean) => Promise<void>; }

export default function FinanceTransactions({ reportFilter, accounts, categories, transactions, recurringCount, recurringDueCount, onRecurring, onImport, onEdit, onDelete, onSetVisibility }: Props) {
  const [search, setSearch] = useState(""); const [type, setType] = useState(reportFilter ? "expense" : "all"); const [period, setPeriod] = useState(reportFilter?.period ?? "all"); const [merchant, setMerchant] = useState(reportFilter && "merchant" in reportFilter ? reportFilter.merchant : ""); const [accountId, setAccountId] = useState("all"); const [categoryId, setCategoryId] = useState(reportFilter && "categoryId" in reportFilter ? String(reportFilter.categoryId) : "all"); const [visibility, setVisibility] = useState<Visibility>("visible");
  const [filtersOpen, setFiltersOpen] = useState(Boolean(reportFilter)); const ledgerRef = useRef<HTMLDivElement>(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const accountMap = new Map(accounts.map((item) => [item.id, item.name])); const categoryMap = new Map(categories.map((item) => [item.id, item.name]));
  const hiddenCount = transactions.filter(isTransactionHiddenFromLedger).length;
  const months = [...new Set([...transactions.map((item) => item.date.slice(0, 7)), ...(period.length === 7 ? [period] : [])])].sort((a, b) => b.localeCompare(a)); const merchants = [...new Set(transactions.map((item) => financeMerchantLabel(item.merchant)))].sort((a, b) => a.localeCompare(b));
  const years = [...new Set([...months.map((month) => month.slice(0, 4)), ...(period.length === 4 ? [period] : [])])].sort((a, b) => b.localeCompare(a));
  const filtered = transactions.filter((item) => {
    const category = categoryMap.get(item.categoryId) ?? item.category ?? ""; const accountNames = item.type === "transfer" ? `${accountMap.get(item.fromAccountId) ?? ""} ${accountMap.get(item.toAccountId) ?? ""}` : accountMap.get(item.accountId) ?? "";
    const haystack = `${item.merchant} ${category} ${accountNames} ${item.notes ?? ""}`.toLocaleLowerCase(); const selectedAccountId = Number(accountId);
    const hidden = isTransactionHiddenFromLedger(item); const visibilityMatches = visibility === "all" || (visibility === "hidden" ? hidden : !hidden);
    return visibilityMatches && (type === "all" || item.type === type) && (period === "all" || item.date.startsWith(`${period}-`)) && (!merchant || financeMerchantLabel(item.merchant) === merchant) && (categoryId === "all" || item.categoryId === Number(categoryId)) && (accountId === "all" || item.accountId === selectedAccountId || item.fromAccountId === selectedAccountId || item.toAccountId === selectedAccountId) && haystack.includes(search.trim().toLocaleLowerCase());
  }).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  const hasFilters = Boolean(search.trim()) || type !== "all" || period !== "all" || Boolean(merchant) || accountId !== "all" || categoryId !== "all" || visibility !== "visible"; const incoming = filtered.reduce((total, item) => total + Math.max(0, transactionSignedAmount(item)), 0); const outgoing = filtered.reduce((total, item) => total + Math.max(0, -transactionSignedAmount(item)), 0); const net = incoming - outgoing;
  const activeFilterCount = [Boolean(search.trim()), type !== "all", period !== "all", Boolean(merchant), accountId !== "all", categoryId !== "all", visibility !== "visible"].filter(Boolean).length;
  useEffect(() => { const frame = requestAnimationFrame(() => { if (ledgerRef.current) ledgerRef.current.scrollTop = ledgerRef.current.scrollHeight; }); return () => cancelAnimationFrame(frame); }, [filtered.length]);
  function clearFilters() { setSearch(""); setType("all"); setPeriod("all"); setMerchant(""); setAccountId("all"); setCategoryId("all"); setVisibility("visible"); }
  function validateData() { setAuditOpen(true); }
  function exportData() {
    const blob = new Blob([buildFinanceTransactionsCsv(transactions, accounts, categories)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const link = document.createElement("a");
    link.href = url; link.download = `momentum-transactions-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
  }

  return <section className="finance-transactions-view">
    <header className="finance-section-heading"><div><span className="text-label">Ledger</span><h2 className="app-section-title">Transactions</h2></div><div className="finance-ledger-actions"><button className="glass-button glass-button-compact finance-ledger-tool-button finance-recurring-button" type="button" onClick={onRecurring}>↻ Recurring{recurringDueCount > 0 ? <span>{recurringDueCount}</span> : recurringCount > 0 ? <small>{recurringCount}</small> : null}</button><button className="glass-button glass-button-compact finance-ledger-tool-button" type="button" onClick={validateData}>✓ Validate data</button><button className="glass-button glass-button-compact finance-ledger-tool-button" type="button" onClick={exportData}>↓ Export CSV</button><button className="glass-button glass-button-compact glass-button-primary finance-import-button" type="button" onClick={onImport}>⇧ Import CSV</button><button className={`glass-button glass-button-compact finance-ledger-filter-button ${filtersOpen ? "is-open" : ""}`} type="button" aria-expanded={filtersOpen} aria-controls="finance-ledger-filters" onClick={() => setFiltersOpen((current) => !current)}>⌕ Filter{activeFilterCount > 0 && <span>{activeFilterCount}</span>}</button></div></header>
    {filtersOpen && <section className="finance-ledger-filters finance-panel" id="finance-ledger-filters" aria-label="Ledger filters">
      <label className="finance-ledger-search"><span>Search</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Merchant, category, account, or note…" /></label>
      <label><span>Period</span><select value={period} onChange={(event) => setPeriod(event.target.value)}><option value="all">All dates</option>
        <optgroup label="Years">{years.map((year) => <option key={year} value={year}>{year}</option>)}</optgroup>
        <optgroup label="Months">{months.map((month) => <option key={month} value={month}>{new Date(`${month}-15T12:00:00`).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</option>)}</optgroup>
      </select></label>
      <label><span>Merchant</span><select value={merchant} onChange={(event) => setMerchant(event.target.value)}><option value="">All merchants</option>{merchants.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
      <label><span>Category</span><select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}><option value="all">All categories</option>{categories.filter((item) => !item.deletedAt).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label><span>Account</span><select value={accountId} onChange={(event) => setAccountId(event.target.value)}><option value="all">All accounts</option>{accounts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label><span>Type</span><select value={type} onChange={(event) => setType(event.target.value)}><option value="all">All types</option><option value="expense">Expenses</option><option value="income">Income</option><option value="transfer">Transfers</option><option value="investment">Investments</option><option value="adjustment">Adjustments</option></select></label>
      <label><span>Visibility</span><select value={visibility} onChange={(event) => setVisibility(event.target.value as Visibility)}><option value="visible">Standard ledger</option><option value="all">Include hidden ({hiddenCount})</option><option value="hidden">Hidden only ({hiddenCount})</option></select></label>
      {hasFilters && <button type="button" onClick={clearFilters}>Clear</button>}
    </section>}
    <div className="finance-transaction-table finance-panel" ref={ledgerRef}><header><span>Type</span><span>Date</span><span>Merchant</span><span>Amount</span><span>Account</span><span>Notes</span><span /></header>{filtered.length ? filtered.map((item) => {
      const signed = transactionSignedAmount(item); const hasRoute = item.type === "transfer" || item.type === "investment"; const account = hasRoute ? `${accountMap.get(item.fromAccountId) ?? "—"} → ${accountMap.get(item.toAccountId) ?? (item.type === "investment" ? "Needs investment account" : "—")}` : accountMap.get(item.accountId) ?? "—"; const category = categoryMap.get(item.categoryId) ?? item.category; const hidden = isTransactionHiddenFromLedger(item);
      const categoryLabel = category ?? (item.type === "transfer" ? "Transfer" : item.type === "adjustment" ? "Balance correction" : item.type);
      return <article className={`type-${item.type}${hidden ? " is-ledger-hidden" : ""}`} key={item.id} onDoubleClick={() => item.type !== "adjustment" && onEdit(item)}><span className={`finance-transaction-glyph type-${item.type}`} title={item.type}>{item.type === "income" ? "＋" : item.type === "transfer" ? "↔" : item.type === "investment" ? "↗" : item.type === "adjustment" ? "≈" : "−"}</span><time>{new Date(`${item.date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</time><div className="finance-ledger-merchant"><strong>{item.merchant}</strong><small>{categoryLabel}{hidden ? " · Hidden" : ""}</small></div><b className={signed > 0 ? "is-positive" : signed < 0 ? "is-negative" : ""}>{item.type === "transfer" ? formatMoney(item.amount) : `${signed > 0 ? "+" : ""}${formatMoney(signed)}`}</b><span className={item.type === "investment" && !item.toAccountId ? "is-negative" : ""}>{account}</span><span className="finance-ledger-note" title={item.notes || undefined}>{item.notes?.trim() || "—"}</span><menu>{item.type !== "adjustment" && <button className="finance-ledger-edit" type="button" onClick={() => onEdit(item)}>Edit</button>}<button type="button" onClick={() => onSetVisibility(item, !hidden)}>{hidden ? "Show" : "Hide"}</button><button type="button" onClick={() => onDelete(item)}>Delete</button></menu></article>;
    }) : <div className="finance-table-empty"><span>⌁</span><strong>No matching transactions.</strong><small>Adjust or clear the filters to widen the result.</small></div>}</div>
    {hasFilters && <footer className="finance-filter-total finance-panel"><div><span>Filtered result</span><strong>{filtered.length} {filtered.length === 1 ? "transaction" : "transactions"}</strong></div><div><span>Money in</span><strong className="is-positive">{formatMoney(incoming)}</strong></div><div><span>Money out</span><strong>{formatMoney(outgoing)}</strong></div><div><span>Net</span><strong className={net >= 0 ? "is-positive" : "is-negative"}>{net >= 0 ? "+" : ""}{formatMoney(net)}</strong></div></footer>}
    {auditOpen && <FinanceLedgerAuditModal accounts={accounts} categories={categories} transactions={transactions}
      onClose={() => setAuditOpen(false)} onReview={item => { setAuditOpen(false); onEdit(item); }} />}
  </section>;
}
