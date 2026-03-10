import { useState } from 'react'
import { Search, Trash2, RefreshCw, Pencil, X, Check, ChevronDown, Plus } from 'lucide-react'
import { formatDate, formatCurrency, toDateString } from '../utils/dateHelpers'

const GROCERY_SUBCATS = ['Produce', 'Dairy', 'Meat', 'Bakery', 'Snacks', 'Beverages', 'Frozen', 'Protein', 'Household', 'Personal Care', 'Other']

function EditGroceryRunModal({ items, onClose, onEditRun }) {
  const regularItems = items.filter(e => e.notes !== 'Tax')
  const taxItem = items.find(e => e.notes === 'Tax')

  const [rows, setRows] = useState(
    regularItems.map(e => ({ id: e.id, name: e.item, price: String(e.price), subcat: e.notes || 'Other', isNew: false }))
  )
  const [taxFlat, setTaxFlat] = useState(taxItem ? String(taxItem.price) : '')
  const [date, setDate] = useState(items[0]?.date?.slice(0, 10) || toDateString())
  const [showDate, setShowDate] = useState(false)

  const addRow = () => setRows(prev => [...prev, { id: null, name: '', price: '', subcat: 'Other', isNew: true }])
  const removeRow = (idx) => setRows(prev => prev.filter((_, i) => i !== idx))
  const updateRow = (idx, field, val) => setRows(prev => prev.map((r, i) => i === idx ? { ...r, [field]: val } : r))

  const subtotal = rows.reduce((s, r) => s + (parseFloat(r.price) || 0), 0)
  const tax = parseFloat(taxFlat) || 0
  const total = subtotal + tax

  const handleSave = () => {
    const runId = items[0]?.runId || Math.random().toString(36).slice(2)
    const isoDate = new Date(date + 'T12:00:00').toISOString()

    const updates = []
    const deletes = []
    const adds = []

    // Update/delete existing regular rows
    const existingIds = new Set(rows.filter(r => !r.isNew).map(r => r.id))
    regularItems.forEach(e => {
      if (!existingIds.has(e.id)) { deletes.push(e.id); return }
      const row = rows.find(r => r.id === e.id)
      if (row) updates.push({ ...e, runId, item: row.name.trim(), price: parseFloat(row.price), notes: row.subcat, date: isoDate })
    })

    // Add new rows
    rows.filter(r => r.isNew && r.name.trim() && r.price).forEach(r => {
      adds.push({ item: r.name.trim(), price: parseFloat(r.price), category: 'grocery', notes: r.subcat, date: isoDate, runId })
    })

    // Handle tax
    if (taxItem) {
      if (!taxFlat || tax === 0) deletes.push(taxItem.id)
      else updates.push({ ...taxItem, price: tax, date: isoDate })
    } else if (tax > 0) {
      adds.push({ item: 'Tax', price: tax, category: 'grocery', notes: 'Tax', date: isoDate, runId })
    }

    onEditRun({ runId, updates, deletes, adds })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end" onClick={onClose}>
      <div className="w-full bg-bg-card rounded-t-3xl p-6 space-y-4 animate-slide-up max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-xl uppercase tracking-tight text-text-primary">Edit Grocery Run</h3>
          <button onClick={onClose} className="p-2 rounded-xl bg-bg-hover"><X size={16} className="text-text-muted" /></button>
        </div>

        {/* Date */}
        <button onClick={() => setShowDate(!showDate)} className="w-full bg-bg-base rounded-xl px-4 py-3 text-left active:scale-95 transition-all">
          <span className="text-[10px] text-text-muted uppercase tracking-widest font-bold block">Date</span>
          <span className="text-text-primary font-bold text-sm">{date === toDateString() ? 'Today' : date}</span>
        </button>
        {showDate && (
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            className="w-full bg-bg-base rounded-xl p-4 text-text-primary font-bold outline-none" style={{ colorScheme: 'dark' }} />
        )}

        {/* Items */}
        <div className="space-y-2">
          {rows.map((row, idx) => (
            <div key={idx} className="bg-bg-base rounded-xl p-3 space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-text-muted font-bold uppercase tracking-widest w-4">{idx + 1}</span>
                <input type="text" value={row.name} onChange={e => updateRow(idx, 'name', e.target.value)}
                  placeholder="Item name" className="flex-1 bg-transparent text-text-primary font-bold outline-none text-sm" />
                <button onClick={() => removeRow(idx)} className="text-text-muted"><X size={14} /></button>
              </div>
              <div className="flex gap-2">
                <div className="flex items-center gap-1 flex-1 bg-bg-hover rounded-lg px-3 py-2">
                  <span className="text-text-muted text-sm font-mono">$</span>
                  <input type="number" value={row.price} onChange={e => updateRow(idx, 'price', e.target.value)}
                    placeholder="0.00" step="0.01" className="flex-1 bg-transparent text-text-primary font-mono font-bold outline-none text-sm w-0" />
                </div>
                <select value={row.subcat} onChange={e => updateRow(idx, 'subcat', e.target.value)}
                  className="flex-1 bg-bg-hover text-text-primary text-xs font-bold rounded-lg px-2 outline-none" style={{ colorScheme: 'dark' }}>
                  {GROCERY_SUBCATS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
          ))}
        </div>

        <button onClick={addRow}
          className="w-full py-3 rounded-xl border border-dashed border-bg-border text-text-muted text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 transition-all">
          <Plus size={14} /> Add Item
        </button>

        {/* Tax */}
        <div className="bg-bg-base rounded-xl p-4 space-y-2">
          <span className="text-[10px] text-text-muted uppercase tracking-widest font-bold block">Tax</span>
          <div className="flex items-center gap-2">
            <span className="text-text-muted font-mono text-sm">$</span>
            <input type="number" value={taxFlat} onChange={e => setTaxFlat(e.target.value)}
              placeholder="0.00" step="0.01"
              className="flex-1 bg-bg-hover rounded-lg px-3 py-2 text-text-primary font-mono font-bold outline-none text-sm" />
          </div>
        </div>

        {/* Totals */}
        <div className="space-y-1 px-1">
          <div className="flex justify-between text-xs">
            <span className="text-text-muted font-semibold uppercase tracking-wider">Subtotal</span>
            <span className="font-mono text-text-muted">{formatCurrency(subtotal)}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-text-muted font-semibold uppercase tracking-wider">Tax</span>
            <span className="font-mono text-text-muted">{formatCurrency(tax)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-primary font-bold uppercase tracking-wider text-sm">Total</span>
            <span className="font-mono font-bold text-accent-mint text-sm">{formatCurrency(total)}</span>
          </div>
        </div>

        <button onClick={handleSave} disabled={!rows.some(r => r.name.trim() && r.price)}
          className="w-full py-4 rounded-xl bg-accent-mint text-bg-base font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2 disabled:opacity-40 active:scale-95 transition-all">
          <Check size={16} /> Save Changes
        </button>
      </div>
    </div>
  )
}

const CATEGORY_COLORS = {
  food: '#f59e0b',
  grocery: '#00e5a0',
  protein: '#ff6b6b',
  transport: '#00b4d8',
  entertainment: '#a78bfa',
  health: '#ec4899',
  shopping: '#f97316',
  subscriptions: '#6366f1',
  other: '#8888aa',
}

const CATEGORIES = [
  { id: 'food', label: 'Food & Drink' },
  { id: 'grocery', label: 'Grocery' },
  { id: 'protein', label: 'Protein' },
  { id: 'transport', label: 'Transport' },
  { id: 'entertainment', label: 'Entertainment' },
  { id: 'health', label: 'Health' },
  { id: 'shopping', label: 'Shopping' },
  { id: 'subscriptions', label: 'Subscriptions' },
  { id: 'other', label: 'Other' },
]

function EditModal({ expense, onSave, onClose }) {
  const [item, setItem] = useState(expense.item)
  const [price, setPrice] = useState(expense.price)
  const [category, setCategory] = useState(expense.category)
  const [date, setDate] = useState(expense.date ? expense.date.slice(0, 10) : toDateString())
  const [notes, setNotes] = useState(expense.notes || '')
  const [showCats, setShowCats] = useState(false)

  const selectedCat = CATEGORIES.find(c => c.id === category)

  const handleSave = () => {
    if (!item.trim() || !price) return
    onSave({ ...expense, item: item.trim(), price: parseFloat(price), category, date: new Date(date).toISOString(), notes })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end" onClick={onClose}>
      <div className="w-full bg-bg-card rounded-t-3xl p-6 space-y-3 max-h-[85vh] overflow-y-auto animate-slide-up" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-bold text-xl uppercase tracking-tight text-text-primary">Edit Expense</h3>
          <button onClick={onClose} className="p-2 rounded-xl bg-bg-hover">
            <X size={18} className="text-text-muted" />
          </button>
        </div>

        <div className="bg-bg-base rounded-xl p-4">
          <label className="text-xs text-text-muted uppercase tracking-widest font-bold">Item</label>
          <input type="text" value={item} onChange={e => setItem(e.target.value)}
            className="w-full bg-transparent text-text-primary font-semibold mt-1 outline-none text-base" />
        </div>

        <div className="bg-bg-base rounded-xl p-4">
          <label className="text-xs text-text-muted uppercase tracking-widest font-bold">Amount ($)</label>
          <input type="number" value={price} onChange={e => setPrice(e.target.value)} step="0.01"
            className="w-full bg-transparent text-text-primary font-mono font-semibold mt-1 outline-none text-base" />
        </div>

        <div className="bg-bg-base rounded-xl p-4">
          <label className="text-xs text-text-muted uppercase tracking-widest font-bold">Category</label>
          <button onClick={() => setShowCats(!showCats)} className="w-full flex items-center justify-between mt-1">
            <span className="text-text-primary font-bold text-base uppercase tracking-wide">{selectedCat?.label}</span>
            <ChevronDown size={18} className={`text-text-muted transition-transform ${showCats ? 'rotate-180' : ''}`} />
          </button>
          {showCats && (
            <div className="grid grid-cols-3 gap-2 mt-3">
              {CATEGORIES.map(c => (
                <button key={c.id} onClick={() => { setCategory(c.id); setShowCats(false) }}
                  className={`py-3 px-2 rounded-xl transition-all text-xs font-bold uppercase tracking-wider ${
                    category === c.id ? 'bg-accent-mint/10 border border-accent-mint/40 text-accent-mint' : 'bg-bg-hover text-text-secondary'
                  }`}>
                  {c.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-bg-base rounded-xl p-4">
          <label className="text-xs text-text-muted uppercase tracking-widest font-bold">Date</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            className="w-full bg-transparent text-text-primary font-semibold mt-1 outline-none text-base"
            style={{ colorScheme: 'dark' }} />
        </div>

        <div className="bg-bg-base rounded-xl p-4">
          <label className="text-xs text-text-muted uppercase tracking-widest font-bold">Notes</label>
          <input type="text" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional"
            className="w-full bg-transparent text-text-primary mt-1 outline-none text-base placeholder:text-text-muted" />
        </div>

        <button onClick={handleSave} disabled={!item.trim() || !price}
          className="w-full py-4 rounded-xl bg-accent-mint text-bg-base font-bold uppercase tracking-widest text-base flex items-center justify-center gap-2 disabled:opacity-40">
          <Check size={18} /> Save Changes
        </button>
      </div>
    </div>
  )
}

function ExpenseCard({ expense, onDelete, onRepeat, onEdit }) {
  const color = CATEGORY_COLORS[expense.category] || '#8888aa'
  const initials = (expense.category || 'O').slice(0, 2).toUpperCase()

  return (
    <div className="bg-bg-card border border-bg-border rounded-2xl px-4 py-3 flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-xs"
        style={{ background: color, color: '#0a0a0f' }}>{initials}</div>
      <div className="flex-1 min-w-0">
        <p className="text-text-primary font-bold text-sm leading-tight truncate uppercase tracking-wide">{expense.item}</p>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color }}>{expense.category}</span>
          <span className="text-text-muted text-[10px]">·</span>
          <span className="text-text-muted text-[10px] font-semibold">{formatDate(expense.date)}</span>
        </div>
        {expense.notes && <p className="text-text-muted text-[10px] mt-0.5 truncate">{expense.notes}</p>}
      </div>
      <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
        <span className="font-mono font-bold text-sm text-text-primary">{formatCurrency(expense.price)}</span>
        <div className="flex gap-1.5">
          <button onClick={() => onEdit(expense)}
            className="p-1.5 rounded-lg bg-bg-hover active:scale-90 transition-all">
            <Pencil size={12} className="text-text-muted" />
          </button>
          <button onClick={() => onDelete(expense.id)}
            className="p-1.5 rounded-lg bg-accent-coral/10 active:scale-90 transition-all">
            <Trash2 size={12} className="text-accent-coral" />
          </button>
        </div>
      </div>
    </div>
  )
}

function GroceryRunCard({ items, onDeleteAll, onEditRun }) {
  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState(false)
  const color = CATEGORY_COLORS.grocery

  const regularItems = items.filter(e => e.notes !== 'Tax')
  const taxItem = items.find(e => e.notes === 'Tax')
  const subtotal = regularItems.reduce((s, e) => s + parseFloat(e.price || 0), 0)
  const taxAmount = taxItem ? parseFloat(taxItem.price || 0) : 0
  const total = subtotal + taxAmount

  return (
    <>
      <div className="bg-bg-card border border-bg-border rounded-2xl overflow-hidden">
        <div className="px-4 py-3 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-xs"
            style={{ background: color, color: '#0a0a0f' }}>GR</div>
          <button className="flex-1 min-w-0 text-left" onClick={() => setExpanded(!expanded)}>
            <p className="text-text-primary font-bold text-sm leading-tight uppercase tracking-wide">Groceries</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color }}>grocery</span>
              <span className="text-text-muted text-[10px]">·</span>
              <span className="text-text-muted text-[10px] font-semibold">{formatDate(items[0].date)}</span>
              <span className="text-text-muted text-[10px]">·</span>
              <span className="text-text-muted text-[10px] font-semibold">{regularItems.length} items</span>
            </div>
          </button>
          <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
            <span className="font-mono font-bold text-sm text-text-primary">{formatCurrency(total)}</span>
            <div className="flex gap-1.5">
              <button onClick={() => setEditing(true)}
                className="p-1.5 rounded-lg bg-bg-hover active:scale-90 transition-all">
                <Pencil size={12} className="text-text-muted" />
              </button>
              <button onClick={() => items.forEach(e => onDeleteAll(e.id))}
                className="p-1.5 rounded-lg bg-accent-coral/10 active:scale-90 transition-all">
                <Trash2 size={12} className="text-accent-coral" />
              </button>
            </div>
          </div>
        </div>

        {expanded && (
          <div className="border-t border-bg-border px-4 py-2 space-y-1.5">
            {regularItems.map(e => (
              <div key={e.id} className="flex items-center justify-between py-0.5">
                <div>
                  <span className="text-text-primary text-sm font-semibold">{e.item}</span>
                  {e.notes && <span className="text-text-muted text-xs ml-2">{e.notes}</span>}
                </div>
                <span className="font-mono text-sm text-text-secondary">{formatCurrency(e.price)}</span>
              </div>
            ))}
            <div className="border-t border-bg-border pt-2 mt-1 space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-text-muted font-semibold uppercase tracking-wider">Subtotal</span>
                <span className="font-mono text-text-muted">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-text-muted font-semibold uppercase tracking-wider">Tax</span>
                <span className="font-mono text-text-muted">{formatCurrency(taxAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-primary font-bold uppercase tracking-wider text-sm">Total</span>
                <span className="font-mono font-bold text-accent-mint text-sm">{formatCurrency(total)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {editing && (
        <EditGroceryRunModal
          items={items}
          onClose={() => setEditing(false)}
          onEditRun={onEditRun}
        />
      )}
    </>
  )
}

export default function ExpenseList({ expenses, deleteExpense, repeatExpense, updateExpense, editGroceryRun }) {
  const [search, setSearch] = useState('')
  const [filterCat, setFilterCat] = useState('')
  const [editingExpense, setEditingExpense] = useState(null)

  const categories = [...new Set(expenses.map(e => e.category))].filter(Boolean)

  const filtered = expenses.filter(e => {
    const matchSearch = !search || e.item.toLowerCase().includes(search.toLowerCase())
    const matchCat = !filterCat || e.category === filterCat
    return matchSearch && matchCat
  })

  // Group grocery items by runId; place group at the LAST (oldest) item's position
  // so adding new items doesn't move the group to the top of the list
  const displayItems = (() => {
    // Pre-compute last index for each runId (oldest item in newest-first array)
    const lastRunIndex = new Map()
    filtered.forEach((e, i) => {
      if (e.category === 'grocery' && e.runId) lastRunIndex.set(e.runId, i)
    })

    const result = []
    const processed = new Set()

    for (let i = 0; i < filtered.length; i++) {
      const e = filtered[i]
      if (e.category === 'grocery') {
        if (e.runId) {
          if (processed.has(e.runId)) continue
          if (i < lastRunIndex.get(e.runId)) continue // wait for oldest position
          processed.add(e.runId)
          result.push({ type: 'grocery-run', runId: e.runId, items: filtered.filter(x => x.runId === e.runId), date: e.date })
        } else {
          result.push({ type: 'grocery-run', runId: e.id, items: [e], date: e.date })
        }
      } else {
        result.push({ type: 'single', expense: e })
      }
    }
    return result
  })()

  const totalFiltered = filtered.reduce((sum, e) => sum + parseFloat(e.price || 0), 0)

  return (
    <div className="pb-4">
      <div className="px-4 pt-12 pb-4">
        <h2 className="text-4xl font-bold uppercase tracking-tight text-text-primary">History</h2>
        <p className="text-text-secondary text-xs font-semibold uppercase tracking-widest mt-1">{displayItems.length} entries · {formatCurrency(totalFiltered)}</p>
      </div>

      <div className="px-4 mb-3">
        <div className="bg-bg-card border border-bg-border rounded-2xl px-4 py-3 flex items-center gap-3">
          <Search size={18} className="text-text-muted flex-shrink-0" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search expenses..."
            className="bg-transparent text-text-primary text-base font-semibold outline-none flex-1 placeholder:text-text-muted" />
        </div>
      </div>

      {categories.length > 0 && (
        <div className="px-4 mb-4 flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <button onClick={() => setFilterCat('')}
            className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
              !filterCat ? 'bg-accent-mint text-bg-base' : 'bg-bg-card text-text-secondary border border-bg-border'
            }`}>All</button>
          {categories.map(cat => (
            <button key={cat} onClick={() => setFilterCat(filterCat === cat ? '' : cat)}
              className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
                filterCat === cat ? 'text-bg-base' : 'bg-bg-card text-text-secondary border border-bg-border'
              }`}
              style={filterCat === cat ? { background: CATEGORY_COLORS[cat] || '#00e5a0' } : {}}>
              {cat}
            </button>
          ))}
        </div>
      )}


      <div className="px-4 space-y-2">
        {displayItems.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-text-secondary font-bold uppercase tracking-widest text-xl mb-1">No expenses yet</p>
            <p className="text-text-muted text-base font-semibold">Log your first one!</p>
          </div>
        ) : (
          displayItems.map(entry =>
            entry.type === 'grocery-run' ? (
              <GroceryRunCard key={entry.runId} items={entry.items} onDeleteAll={deleteExpense} onEditRun={editGroceryRun} />
            ) : (
              <ExpenseCard key={entry.expense.id} expense={entry.expense}
                onDelete={deleteExpense} onRepeat={repeatExpense} onEdit={setEditingExpense} />
            )
          )
        )}
      </div>

      {editingExpense && (
        <EditModal
          expense={editingExpense}
          onSave={(updated) => { updateExpense(updated); setEditingExpense(null) }}
          onClose={() => setEditingExpense(null)}
        />
      )}
    </div>
  )
}
