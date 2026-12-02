// Fictional data and pure calculations for the isolated design study only.
export type SampleFlow = 'expense' | 'income' | 'transfer' | 'investment';
export type FinanceSample = { id: string; type: SampleFlow; date: string; merchant: string; amount: number; category: string; account: string; notes: string; hidden?: boolean };
export type BudgetSample = { name: string; base: number; carry: number; adjustment: number; color: string };
export const sampleMonth = '2026-11';
export const flows: SampleFlow[] = ['expense', 'income', 'transfer', 'investment'];
export const accountNames = ['Checking', 'Credit card', 'HYSA', 'Brokerage'];
export const flowCategories: Record<SampleFlow, string[]> = {
  expense: ['Rent', 'Groceries', 'Dining', 'Household', 'Personal Care', 'Clothing', 'Fitness', 'Volleyball', 'Language Learning', 'Entertainment', 'Gifts', 'Travel', 'Transportation', 'Chump', 'Gas', 'Subscriptions', 'Miscellaneous'],
  income: ['NEO', 'SJVBC'], transfer: ['HYSA'], investment: ['Vanguard Brokerage', 'Crypto', 'Individual Stocks'],
};
const pastels = ['#c6b6e7', '#a9ccb7', '#dec6a6', '#a9c2e0', '#d9b6c4', '#c6ca9d'];
export function seedBudgets(): BudgetSample[] {
  const base = [800, 300, 180, 70, 60, 60, 40, 80, 30, 60, 40, 100, 40, 25, 70, 45, 50];
  return flowCategories.expense.map((name, i) => ({ name, base: base[i] * 100, carry: (i % 4) * 1000, adjustment: 0, color: pastels[i % pastels.length] }));
}
export function seedTransactions(): FinanceSample[] {
  return Array.from({ length: 6 }, (_, monthIndex) => {
    const month = `2026-${String(monthIndex + 6).padStart(2, '0')}`;
    const spent = [800, 246, 162, 42, 28, 30, 35, 122, 20, 36, 24, 0, 15, 12, 54, 39, 20];
    const merchants = ['Rent', 'Trader Joe’s', 'Wawa', 'Target', 'CVS', 'Uniqlo', 'Gym membership', 'Sand league', 'Anki', 'Cinema', 'Bookshop', 'Travel', 'Transit', 'Coffee shop', 'Shell', 'Music subscription', 'Local shop'];
    const expenses: FinanceSample[] = flowCategories.expense.flatMap((category, i) => spent[i] ? [{ id: `${month}-e-${i}`, type: 'expense', date: `${month}-${String(Math.min(28, i + 1)).padStart(2, '0')}`, merchant: merchants[i], amount: Math.round(spent[i] * 100 * (i === 0 ? 1 : 1 - (5 - monthIndex) * .035)), category, account: i === 0 ? 'Checking' : 'Credit card', notes: i === 7 ? 'November league fee' : '' }] : []);
    return [...expenses,
      { id: `${month}-salary`, type: 'income' as const, date: `${month}-15`, merchant: 'NEO', amount: 300000 + monthIndex * 5000, category: 'NEO', account: 'Checking', notes: 'Paycheck' },
      { id: `${month}-coaching`, type: 'income' as const, date: `${month}-26`, merchant: 'SJVBC', amount: 45000, category: 'SJVBC', account: 'Checking', notes: 'Coaching' },
      { id: `${month}-invest`, type: 'investment' as const, date: `${month}-27`, merchant: 'Vanguard', amount: 60000, category: 'Vanguard Brokerage', account: 'Checking', notes: 'Monthly contribution' },
      { id: `${month}-save`, type: 'transfer' as const, date: `${month}-28`, merchant: 'Savings transfer', amount: 30000, category: 'HYSA', account: 'Checking → HYSA', notes: 'Internal transfer' },
    ];
  }).flat();
}
export const money = (cents: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
export const sumFlow = (rows: FinanceSample[], type: SampleFlow) => rows.filter(r => r.type === type).reduce((sum, r) => sum + r.amount, 0);
export const categorySpent = (rows: FinanceSample[], category: string) => rows.filter(r => r.type === 'expense' && r.category === category).reduce((sum, r) => sum + r.amount, 0);
export const signedAmount = (row: FinanceSample) => row.type === 'income' ? row.amount : row.type === 'transfer' ? 0 : -row.amount;
