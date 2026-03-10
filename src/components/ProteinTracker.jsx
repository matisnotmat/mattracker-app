import { useState, useMemo } from 'react'
import { Plus, X, Check, Beef, Trash2 } from 'lucide-react'
import { formatCurrency } from '../utils/dateHelpers'
import { calcProteinItem, getTotalProteinStats } from '../utils/calculations'
import { v4 as uuidv4 } from '../utils/uuid'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from 'recharts'

function AddItemModal({ onSave, onClose }) {
  const [form, setForm] = useState({
    name: '', purchaseCost: '', servings: '', proteinPerServing: '', usagePerDay: 1
  })

  const calc = useMemo(() => {
    if (!form.purchaseCost || !form.servings) return null
    return calcProteinItem({ ...form })
  }, [form])

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

  const handleSave = () => {
    if (!form.name || !form.purchaseCost || !form.servings) return
    onSave({ id: uuidv4(), ...form, purchaseDate: new Date().toISOString() })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end" onClick={onClose}>
      <div className="w-full bg-bg-card rounded-t-3xl p-6 space-y-4 max-h-[85vh] overflow-y-auto animate-slide-up" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-lg text-text-primary">Add Protein Item</h3>
          <button onClick={onClose} className="p-2 rounded-xl bg-bg-hover"><X size={16} className="text-text-muted" /></button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            { key: 'name', label: 'Product Name', placeholder: 'Whey Protein', full: true },
            { key: 'purchaseCost', label: 'Purchase Cost ($)', placeholder: '29.99', type: 'number' },
            { key: 'servings', label: 'Total Servings', placeholder: '30', type: 'number' },
            { key: 'proteinPerServing', label: 'Protein/Serving (g)', placeholder: '25', type: 'number' },
            { key: 'usagePerDay', label: 'Servings/Day', placeholder: '1', type: 'number' },
          ].map(f => (
            <div key={f.key} className={`bg-bg-base rounded-xl p-3 ${f.full ? 'col-span-2' : ''}`}>
              <label className="text-[10px] text-text-muted uppercase tracking-wider font-semibold">{f.label}</label>
              <input
                type={f.type || 'text'}
                value={form[f.key]}
                onChange={e => set(f.key, e.target.value)}
                placeholder={f.placeholder}
                step={f.type === 'number' ? '0.01' : undefined}
                className="w-full bg-transparent text-text-primary font-semibold mt-1 outline-none text-sm"
              />
            </div>
          ))}
        </div>

        {calc && (
          <div className="bg-accent-coral/10 border border-accent-coral/20 rounded-2xl p-4">
            <p className="text-xs text-text-muted font-semibold uppercase tracking-wider mb-3">Preview</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Daily Cost', val: formatCurrency(calc.dailyCost) },
                { label: 'Daily Protein', val: `${calc.dailyProtein.toFixed(0)}g` },
                { label: 'Cost/Serving', val: formatCurrency(calc.costPerServing) },
                { label: 'Cost/g Protein', val: `$${calc.costPerGram.toFixed(3)}` },
                { label: 'Days Supply', val: `${calc.daysRemaining.toFixed(0)} days` },
                { label: 'Weekly Cost', val: formatCurrency(calc.weeklyCost) },
              ].map(s => (
                <div key={s.label}>
                  <p className="text-[10px] text-text-muted">{s.label}</p>
                  <p className="font-mono font-bold text-accent-coral text-sm">{s.val}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <button onClick={handleSave}
          disabled={!form.name || !form.purchaseCost || !form.servings}
          className="w-full py-4 rounded-xl bg-accent-coral text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-40">
          <Check size={16} /> Add Item
        </button>
      </div>
    </div>
  )
}

export default function ProteinTracker({ proteinItems, setProteinItems, showToast }) {
  const [showModal, setShowModal] = useState(false)

  const itemStats = useMemo(() => proteinItems.map(item => ({
    ...item, ...calcProteinItem(item)
  })), [proteinItems])

  const totals = useMemo(() => getTotalProteinStats(proteinItems), [proteinItems])

  const handleAdd = (item) => {
    setProteinItems(prev => [...prev, item])
    setShowModal(false)
    showToast(`Added ${item.name}`)
  }

  const handleDelete = (id) => {
    setProteinItems(prev => prev.filter(i => i.id !== id))
    showToast('Removed item', 'error')
  }

  const radarData = itemStats.map(i => ({
    name: i.name,
    dailyCost: parseFloat(i.dailyCost?.toFixed(2)),
    protein: parseFloat(i.dailyProtein?.toFixed(0)),
  }))

  return (
    <div className="pb-4">
      <div className="px-4 pt-12 pb-6 flex items-start justify-between">
        <div>
          <h2 className="text-4xl font-bold uppercase tracking-tight text-text-primary">Protein</h2>
          <p className="text-text-secondary text-xs font-semibold uppercase tracking-widest mt-1">Daily cost tracker</p>
        </div>
        <button onClick={() => setShowModal(true)}
          className="bg-accent-coral text-white p-3 rounded-2xl active:scale-95 transition-all shadow-lg shadow-accent-coral/20">
          <Plus size={20} />
        </button>
      </div>

      {/* Totals */}
      {proteinItems.length > 0 && (
        <div className="px-4 grid grid-cols-2 gap-3 mb-4">
          {[
            { label: 'Daily Cost', val: formatCurrency(totals.totalDailyCost), color: 'text-accent-coral' },
            { label: 'Daily Protein', val: `${totals.totalDailyProtein.toFixed(0)}g`, color: 'text-accent-mint' },
            { label: 'Weekly Cost', val: formatCurrency(totals.totalWeeklyCost), color: 'text-text-primary' },
            { label: 'Monthly Cost', val: formatCurrency(totals.totalMonthlyCost), color: 'text-text-primary' },
          ].map(s => (
            <div key={s.label} className="bg-bg-card rounded-2xl p-4 card-glow">
              <p className="text-xs text-text-muted font-semibold uppercase tracking-wider mb-1">{s.label}</p>
              <p className={`font-mono text-2xl font-bold ${s.color}`}>{s.val}</p>
            </div>
          ))}
        </div>
      )}

      {/* Items */}
      <div className="px-4 space-y-3">
        {itemStats.length === 0 ? (
          <div className="bg-bg-card rounded-2xl p-8 text-center card-glow">
            <Beef size={40} className="text-text-muted mx-auto mb-3" />
            <p className="text-text-secondary font-semibold">No protein items</p>
            <p className="text-text-muted text-sm mt-1">Add protein powder, bars, etc.</p>
            <button onClick={() => setShowModal(true)}
              className="mt-4 px-5 py-2.5 bg-accent-coral text-white rounded-xl font-bold text-sm">
              + Add Item
            </button>
          </div>
        ) : (
          itemStats.map(item => (
            <div key={item.id} className="bg-bg-card rounded-2xl p-4 card-glow">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-bold text-text-primary">{item.name}</p>
                  <p className="text-text-muted text-xs mt-0.5">{item.servings} servings · {item.proteinPerServing}g/serving</p>
                </div>
                <button onClick={() => handleDelete(item.id)} className="p-1.5 rounded-lg bg-bg-hover">
                  <Trash2 size={14} className="text-accent-coral" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-3">
                {[
                  { label: 'Daily Cost', val: formatCurrency(item.dailyCost), color: '#ff6b6b' },
                  { label: 'Daily Protein', val: `${item.dailyProtein?.toFixed(0)}g`, color: '#00e5a0' },
                  { label: 'Cost/Serving', val: formatCurrency(item.costPerServing), color: '#a78bfa' },
                  { label: 'Cost/gram', val: `$${item.costPerGram?.toFixed(3)}`, color: '#f59e0b' },
                  { label: 'Days Left', val: `${item.daysRemaining?.toFixed(0)}d`, color: '#00b4d8' },
                  { label: 'Monthly', val: formatCurrency(item.monthlyCost), color: '#f97316' },
                ].map(s => (
                  <div key={s.label} className="bg-bg-base rounded-xl p-2.5 text-center">
                    <p className="text-[9px] text-text-muted uppercase tracking-wider font-semibold mb-1">{s.label}</p>
                    <p className="font-mono font-bold text-sm" style={{ color: s.color }}>{s.val}</p>
                  </div>
                ))}
              </div>

              {/* Progress bar - days remaining */}
              <div>
                <div className="flex justify-between text-[10px] text-text-muted mb-1">
                  <span>Supply remaining</span>
                  <span>{item.daysRemaining?.toFixed(0)} days</span>
                </div>
                <div className="bg-bg-base rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min((item.daysRemaining / 60) * 100, 100)}%`,
                      background: item.daysRemaining < 7 ? '#ff6b6b' : item.daysRemaining < 14 ? '#f59e0b' : '#00e5a0'
                    }}
                  />
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && <AddItemModal onSave={handleAdd} onClose={() => setShowModal(false)} />}
    </div>
  )
}
