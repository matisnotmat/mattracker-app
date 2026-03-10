import { useMemo } from 'react'
import { TrendingUp, TrendingDown, Package } from 'lucide-react'
import { formatCurrency } from '../utils/dateHelpers'
import { getGrocerySpending, getGroceryItemHistory, getWeeklyChartData } from '../utils/calculations'
import { BarChart, Bar, XAxis, ResponsiveContainer, Tooltip, Cell } from 'recharts'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-bg-card border border-bg-border rounded-xl px-3 py-2 text-xs shadow-xl">
      <p className="text-text-secondary mb-1">{label}</p>
      <p className="font-mono font-semibold text-accent-mint">{formatCurrency(payload[0]?.value)}</p>
    </div>
  )
}

export default function GroceryView({ expenses }) {
  const grocery = useMemo(() => getGrocerySpending(expenses), [expenses])
  const itemHistory = useMemo(() => getGroceryItemHistory(expenses), [expenses])
  const chartData = useMemo(() => getWeeklyChartData(expenses).map(d => ({ label: d.label, grocery: d.grocery })), [expenses])

  return (
    <div className="pb-4">
      <div className="px-4 pt-12 pb-6">
        <h2 className="text-4xl font-bold uppercase tracking-tight text-text-primary">Grocery</h2>
        <p className="text-text-secondary text-xs font-semibold uppercase tracking-widest mt-1">Spending breakdown</p>
      </div>

      {/* Summary cards */}
      <div className="px-4 grid grid-cols-2 gap-3 mb-4">
        <div className="bg-bg-card rounded-2xl p-4 card-glow">
          <p className="text-xs text-text-muted font-semibold uppercase tracking-wider mb-2">This Week</p>
          <p className="font-mono text-2xl font-bold text-accent-mint">{formatCurrency(grocery.weekly)}</p>
        </div>
        <div className="bg-bg-card rounded-2xl p-4 card-glow">
          <p className="text-xs text-text-muted font-semibold uppercase tracking-wider mb-2">This Month</p>
          <p className="font-mono text-2xl font-bold text-text-primary">{formatCurrency(grocery.monthly)}</p>
        </div>
        <div className="bg-bg-card rounded-2xl p-4 card-glow col-span-2">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-text-muted font-semibold uppercase tracking-wider">% of Total Spending</p>
            <span className="font-mono font-bold text-sm text-accent-amber">{grocery.percentage.toFixed(1)}%</span>
          </div>
          <div className="bg-bg-base rounded-full h-2 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${Math.min(grocery.percentage, 100)}%`,
                background: grocery.percentage > 40 ? '#f59e0b' : '#00e5a0'
              }}
            />
          </div>
        </div>
      </div>

      {/* Bar Chart */}
      {chartData.some(d => d.grocery > 0) && (
        <div className="px-4 mb-4">
          <div className="bg-bg-card rounded-2xl p-4 card-glow">
            <p className="text-xs text-text-muted font-semibold uppercase tracking-wider mb-4">Weekly Grocery Trend</p>
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={chartData} barSize={20}>
                <XAxis dataKey="label" tick={{ fill: '#8888aa', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="grocery" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={index} fill={index === chartData.length - 1 ? '#00e5a0' : '#00e5a033'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Item Price History */}
      <div className="px-4">
        <p className="text-xs text-text-muted font-semibold uppercase tracking-wider mb-3">Price Tracker</p>
        {itemHistory.length === 0 ? (
          <div className="bg-bg-card rounded-2xl p-6 text-center card-glow">
            <Package size={32} className="text-text-muted mx-auto mb-2" />
            <p className="text-text-secondary font-semibold">No grocery items yet</p>
            <p className="text-text-muted text-sm mt-1">Log groceries to track prices</p>
          </div>
        ) : (
          <div className="space-y-2">
            {itemHistory.map(item => (
              <div key={item.name} className="bg-bg-card rounded-2xl p-4 card-glow">
                <div className="flex items-center justify-between mb-3">
                  <p className="font-semibold text-text-primary capitalize">{item.name}</p>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-text-muted">{item.count}x</span>
                    <span className="font-mono font-bold text-accent-mint">{formatCurrency(item.lastPrice)}</span>
                    {item.count > 1 && (
                      item.lastPrice <= item.avgPrice
                        ? <TrendingDown size={14} className="text-accent-mint" />
                        : <TrendingUp size={14} className="text-accent-coral" />
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Avg', val: item.avgPrice, color: 'text-text-secondary' },
                    { label: 'Low', val: item.minPrice, color: 'text-accent-mint' },
                    { label: 'High', val: item.maxPrice, color: 'text-accent-coral' },
                  ].map(s => (
                    <div key={s.label} className="bg-bg-base rounded-xl p-2 text-center">
                      <p className="text-[10px] text-text-muted font-semibold uppercase tracking-wider">{s.label}</p>
                      <p className={`font-mono font-bold text-sm mt-0.5 ${s.color}`}>{formatCurrency(s.val)}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
