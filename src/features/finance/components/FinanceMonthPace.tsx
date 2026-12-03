import type { BudgetRow } from "../services/financeBudgetService";
import { formatMoney } from "../services/financeCalculations";
import { getFinanceMonthPace } from "../services/financeOverviewService";

function paceLabel(status: ReturnType<typeof getFinanceMonthPace>["status"]) {
  if (status === "on-pace") return "On pace";
  if (status === "running-warm") return "Running warm";
  if (status === "over-plan") return "Over plan";
  return "No plan yet";
}

export default function FinanceMonthPace({ rows, now, recordedExpenses }: { rows: BudgetRow[]; now: Date; recordedExpenses: number }) {
  const pace = getFinanceMonthPace(rows, now, recordedExpenses);
  return <section className={`finance-panel finance-month-pace is-${pace.status}`}>
        <header><div><span className="text-label">Month pace</span><h3>{paceLabel(pace.status)}</h3></div><strong>Day {pace.day}<small>of {pace.daysInMonth}</small></strong></header>
        <div className="finance-pace-track" aria-label={`${Math.round(pace.spendingPercentage)} percent of expense plan used`}>
          <i style={{ width: `${Math.min(100, pace.calendarPercentage)}%` }} />
          <span style={{ width: `${Math.min(100, pace.spendingPercentage)}%` }} />
        </div>
        <div className="finance-pace-legend"><span><i /> Month elapsed <b>{Math.round(pace.calendarPercentage)}%</b></span><span><i /> Budget used <b>{Math.round(pace.spendingPercentage)}%</b></span></div>
        <footer>
          <span><small>Remaining</small><b className={`finance-balance-value ${pace.remaining < 0 ? "is-negative" : ""}`}>{formatMoney(pace.remaining)}</b></span>
          <span><small>Daily average</small><b className="finance-balance-value">{formatMoney(pace.dailyAverage)}</b></span>
          <span><small>Projected finish</small><b className={`finance-balance-value ${pace.planned > 0 && pace.projected > pace.planned ? "is-negative" : ""}`}>{formatMoney(pace.projected)}</b></span>
        </footer>
      </section>;
}
