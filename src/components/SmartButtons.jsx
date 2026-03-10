import { useState, useRef } from 'react'
import { Check, Pencil, X, ChevronLeft, Plus } from 'lucide-react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { v4 as uuidv4 } from '../utils/uuid'
import { toDateString } from '../utils/dateHelpers'

const DEFAULT_CATEGORIES = [
  { id: 'food', label: 'Food & Drink', color: '#f59e0b' },
  { id: 'grocery', label: 'Grocery', color: '#00e5a0' },
  { id: 'transport', label: 'Transport', color: '#00b4d8' },
  { id: 'entertainment', label: 'Entertainment', color: '#a78bfa' },
  { id: 'health', label: 'Health', color: '#f97316' },
  { id: 'shopping', label: 'Shopping', color: '#ec4899' },
  { id: 'subscriptions', label: 'Subscriptions', color: '#6366f1' },
  { id: 'other', label: 'Other', color: '#94a3b8' },
]

const COLOR_OPTIONS = ['#00e5a0', '#f59e0b', '#ff6b6b', '#a78bfa', '#00b4d8', '#f97316', '#ec4899', '#6366f1', '#94a3b8']

const GROCERY_SUBCATS = ['Produce', 'Dairy', 'Meat', 'Bakery', 'Snacks', 'Beverages', 'Frozen', 'Protein', 'Household', 'Personal Care', 'Other']

// Convert hex to HSL hue (0-360)
function hexToHue(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  if (max === min) return 0
  const d = max - min
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0)
         : max === g ? (b - r) / d + 2
         : (r - g) / d + 4
  return (h / 6) * 360
}

function hueDist(a, b) {
  const d = Math.abs(hexToHue(a) - hexToHue(b))
  return Math.min(d, 360 - d)
}

// Returns colors from COLOR_OPTIONS not already too close to usedColors (excluding ownColor)
function availableColors(usedColors, ownColor) {
  return COLOR_OPTIONS.filter(c =>
    c === ownColor || !usedColors.filter(u => u !== ownColor).some(u => hueDist(c, u) < 30)
  )
}

function AddExpenseModal({ onLog, onClose, categories, setCategories }) {
  const [step, setStep] = useState('category')
  const [category, setCategory] = useState(null)
  const [item, setItem] = useState('')
  const [price, setPrice] = useState('')
  const [date, setDate] = useState(toDateString())
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [editingCats, setEditingCats] = useState(false)
  const [addingCat, setAddingCat] = useState(false)
  const [newCatLabel, setNewCatLabel] = useState('')
  const [newCatColor, setNewCatColor] = useState('#f59e0b')

  // Grocery state
  const [groceryItems, setGroceryItems] = useState([{ id: 1, name: '', price: '', subcat: 'Other' }])
  const [taxEnabled, setTaxEnabled] = useState(false)
  const [taxFlat, setTaxFlat] = useState('')

  const handleCategorySelect = (c) => {
    setCategory(c)
    setStep(c.id === 'grocery' ? 'grocery' : 'details')
  }

  const handleSubmit = () => {
    if (!item.trim() || !price) return
    onLog({ item: item.trim(), price: parseFloat(price), category: category.id, date: new Date(date + 'T12:00:00').toISOString() })
    onClose()
  }

  const handleGrocerySubmit = () => {
    const valid = groceryItems.filter(i => i.name.trim() && i.price)
    if (!valid.length) return
    const isoDate = new Date(date + 'T12:00:00').toISOString()
    const runId = uuidv4()
    valid.forEach(i => onLog({ item: i.name.trim(), price: parseFloat(i.price), category: 'grocery', notes: i.subcat, date: isoDate, runId }))
    if (taxEnabled && taxFlat && parseFloat(taxFlat) > 0) {
      onLog({ item: 'Tax', price: parseFloat(parseFloat(taxFlat).toFixed(2)), category: 'grocery', notes: 'Tax', date: isoDate, runId })
    }
    onClose()
  }

  const addGroceryItem = () => setGroceryItems(prev => [...prev, { id: Date.now(), name: '', price: '', subcat: 'Other' }])
  const updateGroceryItem = (id, field, val) => setGroceryItems(prev => prev.map(i => i.id === id ? { ...i, [field]: val } : i))
  const removeGroceryItem = (id) => setGroceryItems(prev => prev.filter(i => i.id !== id))

  const handleAddCategory = () => {
    if (!newCatLabel.trim()) return
    const newCat = { id: uuidv4(), label: newCatLabel.trim(), color: newCatColor }
    setCategories(prev => [...prev, newCat])
    setNewCatLabel('')
    setNewCatColor('#f59e0b')
    setAddingCat(false)
  }

  const handleDeleteCategory = (id) => {
    setCategories(prev => prev.filter(c => c.id !== id))
  }

  const grocerySubtotal = groceryItems.filter(i => i.price).reduce((s, i) => s + parseFloat(i.price || 0), 0)
  const taxAmount = taxEnabled && taxFlat ? parseFloat(taxFlat) || 0 : 0

  return (
    <div className="fixed inset-0 z-50 flex items-end" onClick={onClose}>
      <div className="w-full bg-bg-card rounded-t-3xl p-6 space-y-4 animate-slide-up max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {(step === 'details' || step === 'grocery') && (
              <button onClick={() => setStep('category')} className="p-2 rounded-xl bg-bg-hover">
                <ChevronLeft size={16} className="text-text-muted" />
              </button>
            )}
            <h3 className="font-bold text-xl uppercase tracking-tight text-text-primary">
              {step === 'category' ? 'Category' : step === 'grocery' ? 'Grocery Run' : category?.label}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {step === 'category' && (
              <button
                onClick={() => { setEditingCats(!editingCats); setAddingCat(false) }}
                className={`text-xs font-bold uppercase tracking-wider ${editingCats ? 'text-accent-coral' : 'text-text-muted'}`}
              >
                {editingCats ? 'Done' : 'Edit'}
              </button>
            )}
            <button onClick={onClose} className="p-2 rounded-xl bg-bg-hover">
              <X size={16} className="text-text-muted" />
            </button>
          </div>
        </div>

        {step === 'grocery' && (
          <div className="space-y-3">
            {/* Date */}
            <button onClick={() => setShowDatePicker(!showDatePicker)} className="w-full bg-bg-base rounded-xl px-4 py-3 text-left active:scale-95 transition-all">
              <span className="text-[10px] text-text-muted uppercase tracking-widest font-bold block">Date</span>
              <span className="text-text-primary font-bold text-sm">{date === toDateString() ? 'Today' : date}</span>
            </button>
            {showDatePicker && (
              <input type="date" value={date} onChange={e => setDate(e.target.value)}
                className="w-full bg-bg-base rounded-xl p-4 text-text-primary font-bold outline-none" style={{ colorScheme: 'dark' }} />
            )}

            {/* Items */}
            <div className="space-y-2">
              {groceryItems.map((gi, idx) => (
                <div key={gi.id} className="bg-bg-base rounded-xl p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-text-muted font-bold uppercase tracking-widest w-4">{idx + 1}</span>
                    <input
                      type="text"
                      value={gi.name}
                      onChange={e => updateGroceryItem(gi.id, 'name', e.target.value)}
                      placeholder="Item name"
                      className="flex-1 bg-transparent text-text-primary font-bold outline-none text-sm"
                    />
                    {groceryItems.length > 1 && (
                      <button onClick={() => removeGroceryItem(gi.id)} className="text-text-muted">
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <div className="flex items-center gap-1 flex-1 bg-bg-hover rounded-lg px-3 py-2">
                      <span className="text-text-muted text-sm font-mono">$</span>
                      <input
                        type="number"
                        value={gi.price}
                        onChange={e => updateGroceryItem(gi.id, 'price', e.target.value)}
                        placeholder="0.00"
                        step="0.01"
                        className="flex-1 bg-transparent text-text-primary font-mono font-bold outline-none text-sm w-0"
                      />
                    </div>
                    <select
                      value={gi.subcat}
                      onChange={e => updateGroceryItem(gi.id, 'subcat', e.target.value)}
                      className="flex-1 bg-bg-hover text-text-primary text-xs font-bold rounded-lg px-2 outline-none"
                      style={{ colorScheme: 'dark' }}
                    >
                      {GROCERY_SUBCATS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
              ))}
            </div>

            <button onClick={addGroceryItem}
              className="w-full py-3 rounded-xl border border-dashed border-bg-border text-text-muted text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 transition-all">
              <Plus size={14} /> Add Item
            </button>

            {/* Tax */}
            <div className="bg-bg-base rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Add Tax</span>
                <button
                  onClick={() => setTaxEnabled(!taxEnabled)}
                  className={`w-10 h-6 rounded-full transition-all ${taxEnabled ? 'bg-accent-mint' : 'bg-bg-hover'}`}
                >
                  <span className={`block w-4 h-4 rounded-full bg-white mx-1 transition-all ${taxEnabled ? 'translate-x-4' : ''}`} />
                </button>
              </div>
              {taxEnabled && (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={taxFlat}
                    onChange={e => setTaxFlat(e.target.value)}
                    placeholder="0.00"
                    step="0.01"
                    className="w-28 bg-bg-hover rounded-lg px-3 py-2 text-text-primary font-mono font-bold outline-none text-sm"
                  />
                  <span className="text-text-muted font-bold text-sm">$</span>
                </div>
              )}
            </div>

            {/* Total + Submit */}
            <div className="flex items-center justify-between px-1">
              <span className="text-text-muted text-sm font-bold uppercase tracking-wider">Total</span>
              <span className="text-accent-mint font-mono font-bold text-lg">${(grocerySubtotal + taxAmount).toFixed(2)}</span>
            </div>

            <button
              onClick={handleGrocerySubmit}
              disabled={!groceryItems.some(i => i.name.trim() && i.price)}
              className="w-full py-4 rounded-xl bg-accent-mint text-bg-base font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2 disabled:opacity-40 active:scale-95 transition-all"
            >
              <Check size={16} /> Log Grocery Run
            </button>
          </div>
        )}

        {step === 'category' && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {categories.map(c => (
                <div key={c.id} className="relative">
                  <button
                    onClick={() => { if (!editingCats) handleCategorySelect(c) }}
                    className="h-[84px] w-full flex items-center justify-center px-2 rounded-xl text-[30px] font-bold uppercase tracking-wider text-center text-white transition-all active:scale-95"
                    style={{ background: c.color, boxShadow: `0 4px 12px ${c.color}44` }}
                  >
                    {c.label}
                  </button>
                  {editingCats && (
                    <button
                      onClick={() => handleDeleteCategory(c.id)}
                      className="absolute -top-1.5 -right-1.5 w-6 h-6 bg-accent-coral rounded-full flex items-center justify-center shadow-md"
                    >
                      <X size={10} className="text-white" />
                    </button>
                  )}
                </div>
              ))}

              {editingCats && !addingCat && (
                <button
                  onClick={() => setAddingCat(true)}
                  className="h-[84px] flex items-center justify-center rounded-xl border-2 border-dashed border-bg-border text-text-muted transition-all active:scale-95"
                >
                  <Plus size={24} />
                </button>
              )}
            </div>

            {addingCat && (
              <div className="bg-bg-base rounded-xl p-4 space-y-3">
                <input
                  type="text"
                  value={newCatLabel}
                  onChange={e => setNewCatLabel(e.target.value)}
                  placeholder="Category name"
                  autoFocus
                  className="w-full bg-transparent text-text-primary font-bold outline-none text-base"
                />
                <div className="flex gap-2 flex-wrap">
                  {availableColors(categories.map(c => c.color), newCatColor).map(c => (
                    <button key={c} onClick={() => setNewCatColor(c)}
                      className={`w-8 h-8 rounded-lg transition-transform ${newCatColor === c ? 'scale-125 ring-2 ring-white/40' : ''}`}
                      style={{ background: c }} />
                  ))}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setAddingCat(false)} className="flex-1 py-2 rounded-lg bg-bg-hover text-text-muted text-sm font-bold uppercase tracking-wider">Cancel</button>
                  <button onClick={handleAddCategory} disabled={!newCatLabel.trim()} className="flex-1 py-2 rounded-lg bg-accent-mint text-bg-base text-sm font-bold uppercase tracking-wider disabled:opacity-40">Add</button>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 'details' && (
          <div className="space-y-3">
            <div className="bg-bg-base rounded-xl p-4">
              <label className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Item</label>
              <input
                type="text"
                value={item}
                onChange={e => setItem(e.target.value)}
                placeholder="What did you buy?"
                autoFocus
                className="w-full bg-transparent text-text-primary font-bold mt-1 outline-none text-base"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-bg-base rounded-xl p-4">
                <label className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Price ($)</label>
                <input
                  type="number"
                  value={price}
                  onChange={e => setPrice(e.target.value)}
                  placeholder="0.00"
                  step="0.01"
                  className="w-full bg-transparent text-text-primary font-mono font-bold mt-1 outline-none text-base"
                />
              </div>
              <button
                onClick={() => setShowDatePicker(!showDatePicker)}
                className="bg-bg-base rounded-xl p-4 text-left active:scale-95 transition-all"
              >
                <label className="text-[10px] text-text-muted uppercase tracking-widest font-bold block pointer-events-none">Date</label>
                <span className="text-text-primary font-bold text-sm mt-1 block">
                  {date === toDateString() ? 'Today' : date}
                </span>
              </button>
            </div>

            {showDatePicker && (
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full bg-bg-base rounded-xl p-4 text-text-primary font-bold outline-none"
                style={{ colorScheme: 'dark' }}
              />
            )}

            <button
              onClick={handleSubmit}
              disabled={!item.trim() || !price}
              className="w-full py-4 rounded-xl bg-accent-mint text-bg-base font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2 disabled:opacity-40 active:scale-95 transition-all"
            >
              <Check size={16} /> Log Expense
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function EditBtnModal({ btn, onSave, onDelete, onClose, categories, isNew }) {
  const [item, setItem] = useState(btn.defaultItem)
  const [price, setPrice] = useState(btn.defaultPrice)
  const [color, setColor] = useState(btn.color)
  const [category, setCategory] = useState(btn.category || '')

  return (
    <div className="fixed inset-0 z-50 flex items-end" onClick={onClose}>
      <div className="w-full bg-bg-card rounded-t-3xl p-6 space-y-4 animate-slide-up" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-xl uppercase tracking-tight text-text-primary">{isNew ? 'New Button' : 'Edit Button'}</h3>
          <button onClick={onClose} className="p-2 rounded-xl bg-bg-hover">
            <X size={16} className="text-text-muted" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-bg-base rounded-xl p-4">
            <label className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Item Name</label>
            <input type="text" value={item} onChange={e => setItem(e.target.value)}
              className="w-full bg-transparent text-text-primary font-bold mt-1 outline-none text-base" />
          </div>
          <div className="bg-bg-base rounded-xl p-4">
            <label className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Price ($)</label>
            <input type="number" value={price} onChange={e => setPrice(e.target.value)} step="0.01"
              className="w-full bg-transparent text-text-primary font-mono font-bold mt-1 outline-none text-base" />
          </div>
        </div>

        <div className="bg-bg-base rounded-xl p-4">
          <label className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Category</label>
          <select
            value={category}
            onChange={e => setCategory(e.target.value)}
            className="w-full bg-transparent text-text-primary font-bold mt-1 outline-none text-base"
            style={{ colorScheme: 'dark' }}
          >
            <option value="" disabled>Select category</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[10px] text-text-muted uppercase tracking-widest font-bold mb-3 block">Color</label>
          <div className="flex gap-3 flex-wrap">
            {COLOR_OPTIONS.map(c => (
              <button key={c} onClick={() => setColor(c)}
                className={`w-10 h-10 rounded-xl transition-transform ${color === c ? 'scale-125 ring-2 ring-white/40' : ''}`}
                style={{ background: c }} />
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          {!isNew && (
            <button onClick={() => onDelete(btn.id)}
              className="flex-1 py-4 rounded-xl bg-accent-coral/15 text-accent-coral font-bold uppercase tracking-wider text-sm">
              Delete
            </button>
          )}
          <button onClick={() => onSave({ ...btn, label: item, defaultItem: item, defaultPrice: parseFloat(price), color, category })}
            className="flex-1 py-4 rounded-xl bg-accent-mint text-bg-base font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2">
            <Check size={16} /> Save
          </button>
        </div>
      </div>
    </div>
  )
}

function SmartBtn({ btn, onTap, editMode, onEdit }) {
  const timerRef = useRef(null)
  const [pressing, setPressing] = useState(false)

  const handleTouchStart = (e) => {
    if (editMode || e.target.tagName === 'SELECT') return
    setPressing(true)
    timerRef.current = setTimeout(() => {
      setPressing(false)
      onEdit(btn)
    }, 600)
  }

  const handleTouchEnd = (e) => {
    if (e.target.tagName === 'SELECT') return
    clearTimeout(timerRef.current)
    if (pressing) {
      setPressing(false)
      onTap(btn)
    }
  }

  const handleClick = (e) => {
    if (e.target.tagName === 'SELECT') return
    if (editMode) onEdit(btn)
    else onTap(btn)
  }

  return (
    <div className="relative">
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onClick={handleClick}
        className={`flex flex-col h-36 rounded-2xl shadow-lg w-full cursor-pointer transition-all active:scale-90 overflow-hidden ${pressing ? 'scale-95' : ''}`}
        style={{ background: btn.color, boxShadow: `0 4px 18px ${btn.color}66` }}
      >
        {/* Description */}
        <div className="flex-1 flex items-center justify-center px-2 pt-2">
          <span className="text-white font-bold text-base uppercase tracking-wider text-center drop-shadow leading-tight">
            {btn.defaultItem || btn.label}
          </span>
        </div>

        {/* Price */}
        <div className="px-2 pb-2 text-center">
          <span className="text-white/80 font-mono font-bold text-sm">${parseFloat(btn.defaultPrice).toFixed(2)}</span>
        </div>
      </div>

      {editMode && (
        <button
          onClick={() => onEdit(btn)}
          className="absolute -top-1.5 -right-1.5 w-6 h-6 bg-white rounded-full flex items-center justify-center shadow-md"
        >
          <Pencil size={10} className="text-bg-base" />
        </button>
      )}
    </div>
  )
}

export default function SmartButtons({ smartButtons, setSmartButtons, logSmartButton, addExpense, editMode }) {
  const [categories, setCategories] = useLocalStorage('mattracks_categories', DEFAULT_CATEGORIES)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingBtn, setEditingBtn] = useState(null)
  const [showNewBtnModal, setShowNewBtnModal] = useState(false)

  const sortedButtons = [...smartButtons].sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0))

  const handleSave = (btn) => {
    setSmartButtons(prev => prev.map(b => b.id === btn.id ? btn : b))
    setEditingBtn(null)
  }

  const handleAdd = (btn) => {
    setSmartButtons(prev => [...prev, { ...btn, id: uuidv4(), usageCount: 0, lastUsed: null }])
    setShowNewBtnModal(false)
  }

  const handleDelete = (id) => {
    setSmartButtons(prev => prev.filter(b => b.id !== id))
    setEditingBtn(null)
  }

  const newBtnDefaults = { label: '', defaultItem: '', defaultPrice: '', category: categories[0]?.id || '', color: COLOR_OPTIONS.find(c => !smartButtons.some(b => b.color === c)) || COLOR_OPTIONS[0] }

  return (
    <div>
      <div className="grid grid-cols-3 gap-3">
        <button
          onClick={() => setShowAddModal(true)}
          className="flex flex-col items-center justify-center gap-1 h-36 px-2 rounded-2xl transition-all active:scale-95 shadow-lg"
          style={{ background: '#00e5a0', boxShadow: '0 4px 18px #00e5a066' }}
        >
          <span className="text-[90px] font-bold text-bg-base leading-none">+</span>
          <span className="text-[30px] font-bold text-bg-base uppercase tracking-wider">Add</span>
        </button>

        {sortedButtons.map(btn => (
          <SmartBtn
            key={btn.id}
            btn={btn}
            onTap={logSmartButton}
            editMode={editMode}
            onEdit={setEditingBtn}
          />
        ))}

        {editMode && (
          <button
            onClick={() => setShowNewBtnModal(true)}
            className="flex flex-col items-center justify-center gap-2 h-36 px-2 rounded-2xl border-2 border-dashed border-bg-border text-text-muted hover:border-accent-mint/40 hover:text-accent-mint transition-all active:scale-95"
          >
            <Plus size={28} />
            <span className="text-xs font-bold uppercase tracking-wider">New Button</span>
          </button>
        )}
      </div>

      {showAddModal && (
        <AddExpenseModal
          onLog={addExpense}
          onClose={() => setShowAddModal(false)}
          categories={categories}
          setCategories={setCategories}
        />
      )}

      {editingBtn && (
        <EditBtnModal
          btn={editingBtn}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={() => setEditingBtn(null)}
          categories={categories}
        />
      )}

      {showNewBtnModal && (
        <EditBtnModal
          btn={newBtnDefaults}
          onSave={handleAdd}
          onClose={() => setShowNewBtnModal(false)}
          categories={categories}
          isNew
        />
      )}
    </div>
  )
}
