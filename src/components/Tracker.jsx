import { useMemo } from 'react'
import { parseISO, isToday, subDays, startOfDay } from 'date-fns'
import { formatCurrency } from '../utils/dateHelpers'
import {
  sumExpenses, filterByDateRange,
  getMonthlySpending,
  getAverageWeeklySpending, getAverageMonthlySpending
} from '../utils/calculations'

export default function Tracker({ expenses }) {
  const stats = useMemo(() => {
    const now = new Date()
    const daily = sumExpenses(expenses.filter(e => {
      try { return isToday(parseISO(e.date)) } catch { return false }
    }))
    // Rolling 7 days so expenses from yesterday always count
    const weekly = sumExpenses(filterByDateRange(expenses, startOfDay(subDays(now, 6)), now))

    // Daily average: total spend over last 30 days ÷ 30
    const last30Total = sumExpenses(filterByDateRange(expenses, startOfDay(subDays(now, 29)), now))
    const avgDaily = last30Total / 30

    return {
      daily,
      weekly,
      monthly: getMonthlySpending(expenses),
      avgDaily,
      avgWeekly: getAverageWeeklySpending(expenses),
      avgMonthly: getAverageMonthlySpending(expenses),
    }
  }, [expenses])

  return (
    <div className="min-h-screen px-4 pt-12 pb-6">
      <div className="mb-8">
        <h2 className="text-4xl font-bold uppercase tracking-tight text-text-primary">Tracker</h2>
        <p className="text-text-secondary text-xs font-semibold uppercase tracking-widest mt-1">Spending overview</p>
      </div>

      <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest mb-3">Totals</p>
      <div className="grid grid-cols-2 gap-3 mb-6">
        <StatCard label="Today" value={stats.daily} />
        <StatCard label="Last 7 Days" value={stats.weekly} />
        <StatCard label="This Month" value={stats.monthly} large />
      </div>

      <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest mb-3">Averages</p>
      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Daily Avg"   value={stats.avgDaily}   sub="last 30 days"  muted />
        <StatCard label="Weekly Avg"  value={stats.avgWeekly}  sub="last 4 weeks"  muted />
        <StatCard label="Monthly Avg" value={stats.avgMonthly} sub="last 3 months" muted large />
      </div>
    </div>
  )
}

function StatCard({ label, value, sub, muted, large }) {
  return (
    <div className={`bg-bg-card rounded-2xl p-5 card-glow flex flex-col gap-2 ${large ? 'col-span-2' : ''}`}>
      <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest">{label}</p>
      {sub && <p className="text-[9px] text-text-muted -mt-1">{sub}</p>}
      <span className={`text-3xl font-bold font-mono ${muted ? 'text-accent-violet' : 'text-accent-mint'}`}>
        {formatCurrency(value)}
      </span>
    </div>
  )
}
