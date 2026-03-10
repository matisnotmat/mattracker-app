import { useState } from 'react'
import { Check, ChevronDown, Pencil, X } from 'lucide-react'
import { toISOString, toDateString, formatCurrency } from '../utils/dateHelpers'

const CATEGORIES = [
  { id: 'food', label: 'Food & Drink' },
  { id: 'grocery', label: 'Grocery' },
  { id: 'transport', label: 'Transport' },
  { id: 'entertainment', label: 'Entertainment' },
  { id: 'health', label: 'Health' },
  { id: 'shopping', label: 'Shopping' },
  { id: 'subscriptions', label: 'Subscriptions' },
  { id: 'other', label: 'Other' },
]

export default function QuickLog({ addExpense, updateExpense, expenses, setTab }) {
  const [item, setItem] = useState('')
  const [price, setPrice] = useState('')
  const [category, setCategory] = useState('food')
  const [date, setDate] = useState(toDateString())
  const [notes, setNotes] = useState('')
  const [showCats, setShowCats] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [lastLogged, setLastLogged] = useState(null)
  const [editingLast, setEditingLast] = useState(false)

  const selectedCat = CATEGORIES.find(c => c.id === category)

  const handleSubmit = () => {
    if (!item.trim() || !price) return
    setSubmitting(true)
    setTimeout(() => {
      const logged = addExpense({ item: item.trim(), price: parseFloat(price), category, date: new Date(date).toISOString(), notes })
      setLastLogged(logged)
      setItem('')
      setPrice('')
      setNotes('')
      setDate(toDateString())
      setSubmitting(false)
      setEditingLast(false)
    }, 200)
  }

  const handlePriceKey = (e) => {
    if (e.key === 'Enter') handleSubmit()
  }

  const [editItem, setEditItem] = useState('')
  const [editPrice, setEditPrice] = useState('')
  const [editCat, setEditCat] = useState('')
  const [editNotes, setEditNotes] = useState('')

  const startEdit = (expense) => {
    setEditItem(expense.item)
    setEditPrice(expense.price)
    setEditCat(expense.category)
    setEditNotes(expense.notes || '')
    setEditingLast(true)
  }

  const saveEdit = () => {
    if (!editItem.trim() || !editPrice) return
    updateExpense({ ...lastLogged, item: editItem.trim(), price: parseFloat(editPrice), category: editCat, notes: editNotes })
    setLastLogged(prev => ({ ...prev, item: editItem.trim(), price: parseFloat(editPrice), category: editCat, notes: editNotes }))
    setEditingLast(false)
  }

  return (
    <div className="min-h-screen px-4 pt-12 pb-6">
      <div className="mb-8">
        <h2 className="text-4xl font-bold uppercase tracking-tight text-text-primary">Log Expense</h2>
        <p className="text-text-secondary text-xs font-semibold uppercase tracking-widest mt-1">Fast entry</p>
      </div>

      {lastLogged && !editingLast && (
        <div className="mb-4 bg-bg-card border border-bg-border rounded-2xl px-4 py-3 flex items-center justify-between animate-fade-in">
          <div>
            <p className="text-[10px] text-text-muted uppercase tracking-wider font-bold mb-0.5">Just logged</p>
            <p className="text-sm font-semibold text-text-primary">{lastLogged.item} · {formatCurrency(lastLogged.price)}</p>
          </div>
          <button
            onClick={() => startEdit(lastLogged)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-bg-hover text-text-secondary text-xs font-bold uppercase tracking-wider active:scale-95 transition-all"
          >
            <Pencil size={12} /> Edit
          </button>
        </div>
      )}

      {editingLast && (
        <div className="mb-4 bg-bg-card border border-accent-mint/30 rounded-2xl p-4 space-y-3 animate-fade-in">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs font-bold text-accent-mint uppercase tracking-widest">Editing last entry</p>
            <button onClick={() => setEditingLast(false)}><X size={16} className="text-text-muted" /></button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-bg-base rounded-xl p-3 col-span-2">
              <label className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Item</label>
              <input type="text" value={editItem} onChange={e => setEditItem(e.target.value)}
                className="w-full bg-transparent text-text-primary font-semibold mt-1 outline-none text-sm" />
            </div>
            <div className="bg-bg-base rounded-xl p-3">
              <label className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Price ($)</label>
              <input type="number" value={editPrice} onChange={e => setEditPrice(e.target.value)} step="0.01"
                className="w-full bg-transparent text-text-primary font-mono font-semibold mt-1 outline-none text-sm" />
            </div>
            <div className="bg-bg-base rounded-xl p-3">
              <label className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Notes</label>
              <input type="text" value={editNotes} onChange={e => setEditNotes(e.target.value)} placeholder="Optional"
                className="w-full bg-transparent text-text-primary mt-1 outline-none text-sm placeholder:text-text-muted" />
            </div>
          </div>
          <button onClick={saveEdit} disabled={!editItem.trim() || !editPrice}
            className="w-full py-3 rounded-xl bg-accent-mint text-bg-base font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2 disabled:opacity-40">
            <Check size={16} /> Save Changes
          </button>
        </div>
      )}

      <div className="space-y-3">
        <div className="bg-bg-card rounded-2xl p-5 card-glow">
          <label className="text-[10px] text-text-muted font-bold uppercase tracking-widest">Item</label>
          <input
            type="text"
            value={item}
            onChange={e => setItem(e.target.value)}
            placeholder="What did you buy?"
            autoFocus
            className="w-full bg-transparent text-text-primary text-xl font-bold mt-2 outline-none placeholder:text-text-muted"
          />
        </div>

        <div className="bg-bg-card rounded-2xl p-5 card-glow">
          <label className="text-[10px] text-text-muted font-bold uppercase tracking-widest">Amount</label>
          <div className="flex items-center mt-2">
            <span className="text-3xl font-mono font-bold text-accent-mint mr-2">$</span>
            <input
              type="number"
              value={price}
              onChange={e => setPrice(e.target.value)}
              onKeyDown={handlePriceKey}
              placeholder="0.00"
              step="0.01"
              min="0"
              className="flex-1 bg-transparent text-3xl font-mono font-bold text-text-primary outline-none placeholder:text-text-muted"
            />
          </div>
        </div>

        <div className="bg-bg-card rounded-2xl p-5 card-glow">
          <label className="text-[10px] text-text-muted font-bold uppercase tracking-widest">Category</label>
          <button
            onClick={() => setShowCats(!showCats)}
            className="w-full flex items-center justify-between mt-2"
          >
            <span className="text-text-primary font-bold text-base uppercase tracking-wide">
              {selectedCat?.label}
            </span>
            <ChevronDown size={18} className={`text-text-muted transition-transform ${showCats ? 'rotate-180' : ''}`} />
          </button>
          {showCats && (
            <div className="grid grid-cols-3 gap-2 mt-3 animate-fade-in">
              {CATEGORIES.map(c => (
                <button
                  key={c.id}
                  onClick={() => { setCategory(c.id); setShowCats(false) }}
                  className={`h-12 flex items-center justify-center px-2 rounded-xl transition-all text-[10px] font-bold uppercase tracking-wider text-center ${
                    category === c.id
                      ? 'bg-accent-mint/10 border border-accent-mint/40 text-accent-mint'
                      : 'bg-bg-hover border border-transparent text-text-secondary'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-bg-card rounded-2xl p-5 card-glow">
          <label className="text-[10px] text-text-muted font-bold uppercase tracking-widest">Date</label>
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="w-full bg-transparent text-text-primary font-bold mt-2 outline-none text-base"
            style={{ colorScheme: 'dark' }}
          />
        </div>

        <div className="bg-bg-card rounded-2xl p-5 card-glow">
          <label className="text-[10px] text-text-muted font-bold uppercase tracking-widest">Notes (optional)</label>
          <input
            type="text"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Any details..."
            className="w-full bg-transparent text-text-primary mt-2 outline-none text-base placeholder:text-text-muted"
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={!item.trim() || !price || submitting}
          className={`w-full py-5 rounded-2xl font-bold text-base uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${
            item.trim() && price
              ? 'bg-accent-mint text-bg-base active:scale-95 shadow-lg shadow-accent-mint/20'
              : 'bg-bg-hover text-text-muted cursor-not-allowed'
          }`}
        >
          <Check size={20} />
          {submitting ? 'Logging...' : 'Log Expense'}
        </button>
      </div>
    </div>
  )
}
