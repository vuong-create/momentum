import { useEffect, useRef, useState, type FormEvent } from 'react';
import { accountNames, flowCategories, flows, money, signedAmount, type FinanceSample, type SampleFlow } from './financeSample';

function Entry({ initial, onSave, onCancel }: { initial?: FinanceSample; onSave: (row: FinanceSample) => void; onCancel: () => void }) {
  const [type, setType] = useState<SampleFlow>(initial?.type ?? 'expense');
  const [date, setDate] = useState(initial?.date ?? '2026-11-30');
  const [merchant, setMerchant] = useState(initial?.merchant ?? '');
  const [amount, setAmount] = useState(initial ? String(initial.amount / 100) : '');
  const [category, setCategory] = useState(initial?.category ?? 'Groceries');
  const [account, setAccount] = useState(initial?.account.split(' → ')[0] ?? 'Checking');
  const [destination, setDestination] = useState(initial?.account.split(' → ')[1] ?? 'HYSA');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [error, setError] = useState('');
  const merchantInput = useRef<HTMLInputElement>(null);
  function submit(e: FormEvent) {
    e.preventDefault();
    const cents = Math.round(Number(amount) * 100);
    if (!merchant.trim() || !date || !Number.isFinite(cents) || cents <= 0 || (type === 'transfer' && account === destination)) { setError('Enter a merchant, date and positive amount. Transfer accounts must be different.'); return; }
    onSave({ id: initial?.id ?? crypto.randomUUID(), type, date, merchant: merchant.trim(), amount: cents, category, account: type === 'transfer' ? `${account} → ${destination}` : account, notes, hidden: initial?.hidden });
    if (!initial) { setMerchant(''); setAmount(''); setNotes(''); setError(''); merchantInput.current?.focus(); }
  }
  return <form className="of-entry" onSubmit={submit} aria-label="Sample transaction entry"><div className="of-entry-top"><div className="of-type-options" aria-label="Entry type">{flows.map(flow => <button type="button" key={flow} aria-pressed={type === flow} onClick={() => { setType(flow); setCategory(flowCategories[flow][0]); }}>{flow}</button>)}</div><span>{initial ? 'Editing sample transaction' : 'QUICK ENTRY'}</span></div>
    <div className="of-entry-fields"><label>Date<input type="date" required value={date} onChange={e => setDate(e.target.value)} /></label><label>Merchant<input ref={merchantInput} required value={merchant} placeholder="Who was it with?" onChange={e => setMerchant(e.target.value)} /></label><label>Amount ($)<input type="number" min="0.01" step="0.01" required value={amount} placeholder="0.00" onChange={e => setAmount(e.target.value)} /></label><label>Account<select aria-label="Entry account" value={account} onChange={e => setAccount(e.target.value)}>{accountNames.map(a => <option key={a}>{a}</option>)}</select></label><label>Category<select aria-label="Entry category" value={category} onChange={e => setCategory(e.target.value)}>{flowCategories[type].map(c => <option key={c}>{c}</option>)}</select></label><label>Notes<input value={notes} placeholder="Optional" onChange={e => setNotes(e.target.value)} /></label><button className="of-primary" type="submit">{initial ? 'Save changes' : 'Add ↵'}</button></div>
    {type === 'transfer' && <label className="of-destination">To account<select aria-label="Destination account" value={destination} onChange={e => setDestination(e.target.value)}>{accountNames.map(a => <option key={a}>{a}</option>)}</select></label>}{initial && <button type="button" onClick={onCancel}>Cancel edit</button>}{error && <p role="alert">{error}</p>}
  </form>;
}

export default function FinanceLedgerPreview({ rows, onSave, onHide, masked }: { rows: FinanceSample[]; onSave: (row: FinanceSample) => void; onHide: (id: string) => void; masked: boolean }) {
  const [filters, setFilters] = useState(false);
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [month, setMonth] = useState('all');
  const [account, setAccount] = useState('all');
  const [showHidden, setShowHidden] = useState(false);
  const [entryVisible, setEntryVisible] = useState(true);
  const [editing, setEditing] = useState<FinanceSample>();
  const scroller = useRef<HTMLDivElement>(null);
  const filtered = rows.filter(row => (showHidden || !row.hidden) && (type === 'all' || row.type === type) && (month === 'all' || row.date.startsWith(month)) && (account === 'all' || row.account.split(' → ').includes(account)) && `${row.merchant} ${row.category} ${row.notes}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => a.date.localeCompare(b.date));
  const active = query !== '' || type !== 'all' || month !== 'all' || account !== 'all' || showHidden;
  useEffect(() => { if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight; }, [rows, query, type, month, account, showHidden]);
  const display = (amount: number) => masked ? '••••' : money(amount);
  return <section className="of-ledger orbit-panel" aria-label="Sample ledger"><header className="of-section-title"><div><span className="orbit-section-index">TRANSACTION WORKSPACE</span><h2>Ledger <small>{filtered.length} entries</small></h2></div><div className="of-tools"><button aria-expanded={filters} onClick={() => setFilters(!filters)}>Filter{active ? ' · On' : ''}</button><button aria-expanded={entryVisible} onClick={() => setEntryVisible(!entryVisible)}>{entryVisible ? 'Hide entry' : 'Show entry'}</button></div></header>
    {filters && <div className="of-filters"><label>Search<input value={query} onChange={e => setQuery(e.target.value)} placeholder="Merchant, category or notes" /></label><label>Type<select aria-label="Filter type" value={type} onChange={e => setType(e.target.value)}><option value="all">All types</option>{flows.map(f => <option key={f}>{f}</option>)}</select></label><label>Month<select aria-label="Filter month" value={month} onChange={e => setMonth(e.target.value)}><option value="all">All months</option>{[...new Set(rows.map(r => r.date.slice(0, 7)))].sort().map(m => <option key={m}>{m}</option>)}</select></label><label>Account<select aria-label="Filter account" value={account} onChange={e => setAccount(e.target.value)}><option value="all">All accounts</option>{accountNames.map(a => <option key={a}>{a}</option>)}</select></label><label className="of-checkbox"><input type="checkbox" checked={showHidden} onChange={e => setShowHidden(e.target.checked)} />Include hidden</label><button onClick={() => { setQuery(''); setType('all'); setMonth('all'); setAccount('all'); setShowHidden(false); }}>Clear</button></div>}
    <div className="of-table-scroll" ref={scroller} tabIndex={0} aria-label="Transactions, oldest to newest"><table><thead><tr>{['Type', 'Date', 'Merchant / category', 'Amount', 'Account', 'Notes', 'Actions'].map(h => <th scope="col" key={h}>{h}</th>)}</tr></thead><tbody>{filtered.map(row => <tr key={row.id} data-flow={row.type} className={row.hidden ? 'of-hidden-row' : ''}><td><span className="of-flow-label">{row.type}</span></td><td>{row.date.slice(5).replace('-', '/')}</td><td><strong>{row.merchant}</strong><small>{row.category}{row.hidden ? ' · Hidden' : ''}</small></td><td className="of-amount">{row.type === 'transfer' ? '↔ ' : row.type === 'income' ? '+ ' : '− '}{display(row.amount)}</td><td>{row.account}</td><td className="of-note">{row.notes || '—'}</td><td><div className="of-row-actions"><button aria-label={`Edit ${row.merchant} ${row.date}`} onClick={() => { setEditing(row); setEntryVisible(true); }}>Edit</button><button aria-label={`${row.hidden ? 'Show' : 'Hide'} ${row.merchant} ${row.date}`} onClick={() => onHide(row.id)}>{row.hidden ? 'Show' : 'Hide'}</button></div></td></tr>)}</tbody></table>{!filtered.length && <p className="of-empty">No matching entries. Try clearing your filters.</p>}</div>
    {active && <div className="of-filter-total" role="status"><span>{filtered.length} matching entries · Transfers excluded from net</span><strong>Filtered net {display(filtered.reduce((sum, r) => sum + signedAmount(r), 0))}</strong></div>}
    <div className="of-ledger-caption"><span>Oldest ↑ · Newest ↓</span><span>Hidden entries still count in reports</span></div>
    {entryVisible && !masked && <Entry key={editing?.id ?? 'new'} initial={editing} onSave={row => { onSave(row); setEditing(undefined); }} onCancel={() => setEditing(undefined)} />}
    {entryVisible && masked && <p className="of-empty">Quick entry is concealed while amounts are hidden. Choose “Show amounts” to continue.</p>}
  </section>;
}
