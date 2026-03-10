import { useState, useCallback } from 'react'
import { useGitHub } from './hooks/useGitHub'
import { isConfigured } from './services/github'
import Dashboard from './components/Dashboard'
import ExpenseList from './components/ExpenseList'
import Tracker from './components/Tracker'
import PinScreen, { isPinAuthenticated } from './components/PinScreen'
import OfflineBanner from './components/OfflineBanner'
import InstallPrompt from './components/InstallPrompt'
import { Home, List, TrendingUp, Loader, CloudOff, Cloud } from 'lucide-react'
import { toISOString } from './utils/dateHelpers'
import { v4 as uuidv4 } from './utils/uuid'

const TABS = [
  { id: 'dashboard', label: 'Home',    Icon: Home },
  { id: 'expenses',  label: 'History', Icon: List },
  { id: 'tracker',   label: 'Tracker', Icon: TrendingUp },
]

const DEFAULT_SMART_BUTTONS = [
  { id: 'sb1', label: 'Coffee',        defaultItem: 'Coffee',        defaultPrice: 5.5,  category: 'food',          icon: '', color: '#f59e0b', usageCount: 0, lastUsed: null },
  { id: 'sb2', label: 'Transit',       defaultItem: 'Bus Fare',      defaultPrice: 2.5,  category: 'transport',     icon: '', color: '#00b4d8', usageCount: 0, lastUsed: null },
  { id: 'sb3', label: 'Groceries',     defaultItem: 'Groceries',     defaultPrice: 20,   category: 'grocery',       icon: '', color: '#00e5a0', usageCount: 0, lastUsed: null },
  { id: 'sb4', label: 'Entertainment', defaultItem: 'Entertainment', defaultPrice: 15,   category: 'entertainment', icon: '', color: '#a78bfa', usageCount: 0, lastUsed: null },
]

export default function App() {
  const [authed, setAuthed] = useState(isPinAuthenticated())
  const [tab,    setTab]    = useState('dashboard')
  const [toast,  setToast]  = useState(null)

  const {
    expenses, setExpenses,
    smartButtons, setSmartButtons,
    loading, syncing, syncError,
    migrationNeeded, migrate, dismissMigration,
  } = useGitHub([], DEFAULT_SMART_BUTTONS)

  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 2500)
  }, [])

  const addExpense = useCallback((expense) => {
    const newExpense = { id: uuidv4(), date: toISOString(), source: 'manual', ...expense }
    setExpenses(prev => [newExpense, ...prev])
    showToast(`Logged $${parseFloat(expense.price).toFixed(2)} for ${expense.item}`)
    return newExpense
  }, [setExpenses, showToast])

  const deleteExpense = useCallback((id) => {
    setExpenses(prev => prev.filter(e => e.id !== id))
    showToast('Expense deleted', 'error')
  }, [setExpenses, showToast])

  const updateExpense = useCallback((updated) => {
    setExpenses(prev => prev.map(e => e.id === updated.id ? { ...e, ...updated } : e))
    showToast('Expense updated')
  }, [setExpenses, showToast])

  const repeatExpense = useCallback((expense) => {
    const newExpense = { ...expense, id: uuidv4(), date: toISOString(), source: 'manual' }
    setExpenses(prev => [newExpense, ...prev])
    showToast(`Repeated: ${expense.item}`)
  }, [setExpenses, showToast])

  const logSmartButton = useCallback((btn) => {
    const expense = { id: uuidv4(), item: btn.defaultItem, price: btn.defaultPrice, category: btn.category, date: toISOString(), source: 'smart_button' }
    setExpenses(prev => [expense, ...prev])
    setSmartButtons(prev => prev.map(b => b.id === btn.id ? { ...b, usageCount: (b.usageCount || 0) + 1, lastUsed: toISOString() } : b))
    showToast(`${btn.label} – $${parseFloat(btn.defaultPrice).toFixed(2)}`)
  }, [setExpenses, setSmartButtons, showToast])

  const editGroceryRun = useCallback(({ runId, updates, deletes, adds }) => {
    setExpenses(prev => {
      let result = prev
      updates.forEach(u => { result = result.map(e => e.id === u.id ? { ...e, ...u } : e) })
      result = result.filter(e => !deletes.includes(e.id))
      if (adds.length > 0) {
        const newItems = adds.map(a => ({ id: uuidv4(), source: 'manual', ...a }))
        let lastIdx = -1
        result.forEach((e, i) => { if (e.runId === runId) lastIdx = i })
        result = lastIdx >= 0
          ? [...result.slice(0, lastIdx + 1), ...newItems, ...result.slice(lastIdx + 1)]
          : [...result, ...newItems]
      }
      return result
    })
    showToast('Grocery run updated')
  }, [setExpenses, showToast])

  const sharedProps = { expenses, addExpense, deleteExpense, updateExpense, repeatExpense, editGroceryRun, smartButtons, setSmartButtons, logSmartButton, showToast }

  // PIN gate
  if (import.meta.env.VITE_APP_PIN && !authed) {
    return <PinScreen onAuth={() => setAuthed(true)} />
  }

  // Loading screen
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-bg-base gap-3">
        <Loader size={28} className="animate-spin text-accent-mint" />
        <p className="text-text-muted text-xs font-bold uppercase tracking-widest">Loading from GitHub…</p>
      </div>
    )
  }

  const SyncIcon = () => {
    if (!isConfigured()) return null
    if (syncing)   return <Loader   size={13} className="animate-spin text-accent-mint opacity-70" />
    if (syncError) return <CloudOff size={13} className="text-accent-coral opacity-80" title={syncError} />
    return          <Cloud    size={13} className="text-text-muted opacity-40" title="Synced to GitHub" />
  }

  return (
    <div className="flex flex-col h-full bg-bg-base overflow-hidden">

      <OfflineBanner />

      {migrationNeeded && (
        <div className="bg-accent-amber/15 border-b border-accent-amber/30 px-4 py-3 flex items-center justify-between gap-3 flex-shrink-0 animate-fade-in">
          <p className="text-text-primary text-xs font-semibold leading-snug">
            Local data found. Migrate it to GitHub so it syncs across devices.
          </p>
          <div className="flex gap-2 flex-shrink-0">
            <button onClick={dismissMigration} className="text-text-muted text-xs font-bold uppercase tracking-wider px-2 py-1">Dismiss</button>
            <button onClick={migrate} disabled={syncing} className="bg-accent-amber text-bg-base text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg active:scale-95 transition-all disabled:opacity-50">
              {syncing ? 'Migrating…' : 'Migrate to GitHub'}
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 overflow-y-auto">
        <div className="animate-fade-in">
          {tab === 'dashboard' && <Dashboard   {...sharedProps} />}
          {tab === 'expenses'  && <ExpenseList {...sharedProps} />}
          {tab === 'tracker'   && <Tracker expenses={expenses} />}
        </div>
      </main>

      <nav className="bg-bg-card border-t border-bg-border bottom-nav flex-shrink-0">
        <div className="flex relative">
          {TABS.map(({ id, label, Icon }) => (
            <button key={id} onClick={() => setTab(id)} className={`flex-1 flex flex-col items-center gap-1.5 py-4 transition-all ${tab === id ? 'text-accent-mint' : 'text-text-muted hover:text-text-secondary'}`}>
              <Icon size={24} strokeWidth={tab === id ? 2.5 : 1.8} />
              <span className="text-[10px] font-bold tracking-widest uppercase">{label}</span>
              {tab === id && <span className="absolute bottom-0 w-8 h-0.5 bg-accent-mint rounded-full" />}
            </button>
          ))}
          <div className="absolute right-3 top-1/2 -translate-y-1/2"><SyncIcon /></div>
        </div>
      </nav>

      <InstallPrompt />

      {toast && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 bounce-in px-4 py-3 rounded-2xl text-sm font-semibold shadow-2xl flex items-center gap-2 ${toast.type === 'error' ? 'bg-accent-coral text-white' : 'bg-accent-mint text-bg-base'}`}>
          {toast.msg}
        </div>
      )}
    </div>
  )
}
