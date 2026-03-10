import { useMemo } from 'react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, ResponsiveContainer, Tooltip, Legend
} from 'recharts'
import { getWeeklyChartData, getMonthlyChartData, getCategoryBreakdown } from '../utils/calculations'
import { formatCurrency } from '../utils/dateHelpers'

const COLORS = ['#00e5a0', '#f59e0b', '#a78bfa', '#00b4d8', '#ff6b6b', '#f97316']

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-bg-card border border-bg-border rounded-xl px-3 py-2 text-xs shadow-xl">
      <p className="text-text-secondary mb-1 font-semibold">{label}</p>
      {payload.map(p => (
        <p key={p.dataKey} className="font-mono font-semibold mt-0.5" style={{ color: p.color }}>
          {p.name}: {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  )
}

export function WeeklyTrendChart({ expenses }) {
  const data = useMemo(() => getWeeklyChartData(expenses), [expenses])
  return (
    <ResponsiveContainer width="100%" height={160}>
      <AreaChart data={data}>
        <defs>
          <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#00e5a0" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#00e5a0" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="groceryGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2} />
            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
          </linearGradient>
        </defs>
        <XAxis dataKey="label" tick={{ fill: '#8888aa', fontSize: 10 }} axisLine={false} tickLine={false} />
        <Tooltip content={<CustomTooltip />} />
        <Area type="monotone" dataKey="total" name="Total" stroke="#00e5a0" strokeWidth={2} fill="url(#totalGrad)" dot={false} />
        <Area type="monotone" dataKey="grocery" name="Grocery" stroke="#f59e0b" strokeWidth={1.5} fill="url(#groceryGrad)" dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function MonthlyTrendChart({ expenses }) {
  const data = useMemo(() => getMonthlyChartData(expenses), [expenses])
  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart data={data} barSize={16} barGap={4}>
        <XAxis dataKey="label" tick={{ fill: '#8888aa', fontSize: 10 }} axisLine={false} tickLine={false} />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey="total" name="Total" fill="#00e5a0" radius={[4, 4, 0, 0]} opacity={0.8} />
        <Bar dataKey="grocery" name="Grocery" fill="#f59e0b" radius={[4, 4, 0, 0]} opacity={0.7} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function CategoryPieChart({ expenses }) {
  const data = useMemo(() => getCategoryBreakdown(expenses), [expenses])
  const total = data.reduce((s, d) => s + d.value, 0)

  return (
    <div>
      <ResponsiveContainer width="100%" height={180}>
        <PieChart>
          <Pie data={data} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(val) => formatCurrency(val)} />
        </PieChart>
      </ResponsiveContainer>
      <div className="space-y-1.5 mt-2">
        {data.map((d, i) => (
          <div key={d.name} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
              <span className="text-text-secondary capitalize font-medium">{d.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-text-muted">{((d.value / total) * 100).toFixed(0)}%</span>
              <span className="font-mono font-semibold text-text-primary">{formatCurrency(d.value)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
