import { useEffect, useId, useMemo, useRef, useState } from "react";

import type { FinanceAccount, FinanceCategory, FinanceTransaction } from "../../../database/db";
import { auditFinanceTransactions } from "../services/financeLedgerDataService";
import { renameFinanceTransactionMerchant } from "../services/financeService";
import "./finance-ledger-merchant-edit.css";

function MerchantEditor({ items, onSaved, onCancel }: {
  items: FinanceTransaction[];
  onSaved: (merchant: string) => void;
  onCancel: () => void;
}) {
  const initial = items.length === 1 ? items[0] : undefined;
  const [selectedId, setSelectedId] = useState(initial?.id);
  const [name, setName] = useState(initial?.merchant ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const selector = useRef<HTMLSelectElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const errorId = useId();
  useEffect(() => { (selector.current ?? input.current)?.focus(); }, []);

  async function save() {
    if (selectedId === undefined || !name.trim()) {
      setError(selectedId === undefined ? "Choose a transaction to rename." : "Enter a merchant name.");
      (selectedId === undefined ? selector.current : input.current)?.focus();
      return;
    }
    setSaving(true);
    setError("");
    try {
      onSaved(await renameFinanceTransactionMerchant(selectedId, name));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the merchant name. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return <form className="finance-ledger-merchant-edit" onSubmit={event => { event.preventDefault(); void save(); }}>
    <p>Only the merchant name changes. Closed months stay closed.</p>
    {items.length > 1 && <label>Transaction
      <select ref={selector} value={selectedId ?? ""} disabled={saving}
        aria-describedby={error && selectedId === undefined ? errorId : undefined}
        onChange={event => {
          const item = items.find(candidate => String(candidate.id) === event.currentTarget.value);
          setSelectedId(item?.id);
          setName(item?.merchant ?? "");
          setError("");
        }}>
        <option value="">Choose a transaction…</option>
        {items.map(item => <option key={item.id} value={item.id}>{item.date} · {item.merchant || "No merchant"} · #{item.id}</option>)}
      </select>
    </label>}
    <label>Merchant name
      <input ref={input} value={name} disabled={saving || selectedId === undefined}
        aria-describedby={error && selectedId !== undefined ? errorId : undefined}
        onChange={event => { setName(event.target.value); setError(""); }} />
    </label>
    {error && <p id={errorId} role="alert">{error}</p>}
    <div className="finance-ledger-merchant-actions">
      <button type="submit" className="glass-button glass-button-compact glass-button-primary" disabled={saving}>{saving ? "Saving…" : "Save name"}</button>
      <button type="button" className="glass-button glass-button-compact" disabled={saving} onClick={onCancel}>Cancel</button>
    </div>
  </form>;
}

export default function FinanceLedgerAuditModal({ accounts, categories, transactions, onClose, onReview }: {
  accounts: FinanceAccount[];
  categories: FinanceCategory[];
  transactions: FinanceTransaction[];
  onClose: () => void;
  onReview: (item: FinanceTransaction) => void;
}) {
  const [editingIssue, setEditingIssue] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const status = useRef<HTMLParagraphElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const audit = useMemo(() => auditFinanceTransactions(transactions, accounts, categories), [transactions, accounts, categories]);
  const transactionById = new Map(transactions.map(item => [item.id, item]));
  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    element?.showModal();
    return () => {
      element?.close();
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);

  return <dialog ref={dialog} className="finance-modal finance-ledger-audit" aria-labelledby="finance-ledger-audit-title"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <header>
        <div><span className="text-label">Data health</span><h2 id="finance-ledger-audit-title">Validation results</h2></div>
        <button type="button" aria-label="Close" onClick={onClose}>×</button>
      </header>
      <div className="finance-ledger-audit-summary">
        <div><strong>{audit.transactionCount}</strong><span>Transactions checked</span></div>
        <div className={audit.errorCount ? "has-errors" : ""}><strong>{audit.errorCount}</strong><span>Needs correction</span></div>
        <div className={audit.reviewCount ? "has-review" : ""}><strong>{audit.reviewCount}</strong><span>Worth reviewing</span></div>
      </div>
      <p className="finance-ledger-audit-status" ref={status} role="status" tabIndex={-1}>{notice}</p>
      {audit.issues.length ? <div className="finance-ledger-audit-list">{audit.issues.map(issue => {
        const items = issue.transactionIds.flatMap(id => {
          const item = transactionById.get(id);
          return item && item.type !== "adjustment" ? [item] : [];
        });
        const isEditing = editingIssue === issue.id;
        return <article key={issue.id} className={`is-${issue.severity}`}>
          <span aria-hidden="true">{issue.severity === "error" ? "!" : "?"}</span>
          <div><strong>{issue.title}</strong><p>{issue.detail}</p></div>
          {items.length > 0 && (issue.kind === "merchant" ?
            <button type="button" className="glass-button glass-button-compact" aria-expanded={isEditing}
              onClick={() => setEditingIssue(isEditing ? null : issue.id)}>Edit name</button> :
            <button type="button" onClick={() => onReview(items[0])}>Review</button>)}
          {isEditing && <MerchantEditor items={items} onCancel={() => setEditingIssue(null)}
            onSaved={name => {
              setNotice(`Merchant name saved as “${name}”.`);
              status.current?.focus({ preventScroll: true });
              setEditingIssue(null);
            }} />}
        </article>;
      })}</div> : <div className="finance-ledger-audit-clear">
        <span>✓</span><strong>Your ledger looks consistent.</strong><p>No likely duplicates, missing links, invalid values, or merchant-name variations were found.</p>
      </div>}
      <footer><span>Running validation does not change your data.</span><button type="button" onClick={onClose}>Done</button></footer>
  </dialog>;
}
