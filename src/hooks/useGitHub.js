/**
 * src/hooks/useGitHub.js
 *
 * Drop-in replacement for the two useLocalStorage calls in App.jsx.
 *
 * Behaviour:
 *  • On mount   — fetches expenses.json + smart_buttons.json from GitHub;
 *                 falls back to localStorage if not configured or fetch fails.
 *  • Mutations  — update React state immediately (optimistic), then write to
 *                 GitHub in the background (debounced 600 ms to coalesce rapid
 *                 edits). On write failure the state is rolled back to the last
 *                 successfully committed value and syncError is set.
 *  • Migration  — if GitHub files are empty and localStorage has data the hook
 *                 sets migrationNeeded=true; calling migrate() copies the local
 *                 data to GitHub, clears localStorage and marks meta.migrated.
 *
 * Returned interface (same shape as two useLocalStorage calls + extras):
 *   expenses, setExpenses
 *   smartButtons, setSmartButtons
 *   loading        — true while the initial GitHub fetch is in progress
 *   syncing        — true while a background write is in flight
 *   syncError      — string | null
 *   migrationNeeded — boolean
 *   migrate        — () => Promise<void>
 *   dismissMigration — () => void
 */

import { useState, useEffect, useRef, useCallback } from 'react'

// ── Simple offline queue persisted in localStorage ────────────────────────────
const QUEUE_KEY = 'mattracker_offline_queue'
function saveQueue(data)  { try { localStorage.setItem(QUEUE_KEY, JSON.stringify(data)) } catch {} }
function loadQueue()      { try { const r = localStorage.getItem(QUEUE_KEY); return r ? JSON.parse(r) : null } catch { return null } }
function clearQueue()     { try { localStorage.removeItem(QUEUE_KEY) } catch {} }

import {
  readExpenses,
  writeExpenses,
  readSmartButtons,
  writeSmartButtons,
  readMeta,
  writeMeta,
  isConfigured,
} from '../services/github'

const LS_EXPENSES      = 'mattracks_expenses'
const LS_SMART_BUTTONS = 'mattracks_smart_buttons_v2'
const WRITE_DEBOUNCE   = 600 // ms

function fromLS(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function useGitHub(defaultExpenses, defaultSmartButtons) {
  const [expenses,     setExpensesState]     = useState(defaultExpenses)
  const [smartButtons, setSmartButtonsState] = useState(defaultSmartButtons)
  const [loading,      setLoading]           = useState(true)
  const [syncing,      setSyncing]           = useState(false)
  const [syncError,    setSyncError]         = useState(null)
  const [migrationNeeded, setMigrationNeeded] = useState(false)

  // Last value successfully written to GitHub — used for rollback
  const committed = useRef({ expenses: defaultExpenses, smartButtons: defaultSmartButtons })

  // Pending write buffer — accumulates changes from rapid setExpenses /
  // setSmartButtons calls before the debounce timer fires
  const pending    = useRef(null)
  const writeTimer = useRef(null)
  const retryTimer = useRef(null)

  // ── Initial load ────────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false

    async function init() {
      if (!isConfigured()) {
        // No GitHub config — use localStorage as before
        const localExp = fromLS(LS_EXPENSES,      defaultExpenses)
        const localSB  = fromLS(LS_SMART_BUTTONS, defaultSmartButtons)
        if (!cancelled) {
          setExpensesState(localExp)
          setSmartButtonsState(localSB)
          committed.current = { expenses: localExp, smartButtons: localSB }
          setLoading(false)
        }
        return
      }

      try {
        const [ghExp, ghSB, meta] = await Promise.all([
          readExpenses(),
          readSmartButtons(),
          readMeta(),
        ])

        if (cancelled) return

        const localExp = fromLS(LS_EXPENSES, [])
        const localSB  = fromLS(LS_SMART_BUTTONS, defaultSmartButtons)

        // Migration check: GitHub empty + localStorage has data + not yet migrated
        const needsMigration =
          !meta.migrated && ghExp.length === 0 && localExp.length > 0

        if (needsMigration) {
          setMigrationNeeded(true)
          // Show local data while user decides
          setExpensesState(localExp)
          setSmartButtonsState(localSB)
          committed.current = { expenses: localExp, smartButtons: localSB }
        } else {
          setExpensesState(ghExp)
          setSmartButtonsState(ghSB)
          committed.current = { expenses: ghExp, smartButtons: ghSB }
        }
      } catch (err) {
        if (cancelled) return
        console.error('[useGitHub] initial load failed:', err)
        // Fall back to localStorage on network / auth failure
        const localExp = fromLS(LS_EXPENSES,      defaultExpenses)
        const localSB  = fromLS(LS_SMART_BUTTONS, defaultSmartButtons)
        setExpensesState(localExp)
        setSmartButtonsState(localSB)
        committed.current = { expenses: localExp, smartButtons: localSB }
        setSyncError('Could not load from GitHub — showing local data.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    init()
    return () => { cancelled = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Debounced background writer ─────────────────────────────────────────────
  //
  // Called synchronously inside setExpensesState / setSmartButtonsState
  // callbacks — safe because we only schedule a timeout, no further setState.
  function scheduleWrite(key, value) {
    if (!isConfigured()) return

    // Seed the pending buffer from committed state on first pending change
    if (!pending.current) {
      pending.current = { ...committed.current }
    }
    pending.current[key] = value

    clearTimeout(writeTimer.current)
    writeTimer.current = setTimeout(async () => {
      const toWrite = pending.current
      pending.current = null

      setSyncing(true)
      setSyncError(null)

      try {
        // Only write files that actually changed (reference comparison)
        const writes = []
        if (toWrite.expenses !== committed.current.expenses) {
          writes.push(writeExpenses(toWrite.expenses))
        }
        if (toWrite.smartButtons !== committed.current.smartButtons) {
          writes.push(writeSmartButtons(toWrite.smartButtons))
        }
        await Promise.all(writes)
        committed.current = { ...toWrite }
      } catch (err) {
        console.error('[useGitHub] write failed:', err)
        if (!navigator.onLine) {
          // Offline — persist the pending state to queue and retry when back online
          saveQueue(toWrite)
          setSyncError('Offline — changes queued and will sync when reconnected.')
          scheduleRetry()
        } else {
          // Online but write failed — roll back
          setExpensesState(committed.current.expenses)
          setSmartButtonsState(committed.current.smartButtons)
          setSyncError(`Sync failed: ${err.message}. Changes rolled back.`)
        }
      } finally {
        setSyncing(false)
      }
    }, WRITE_DEBOUNCE)
  }

  // ── Offline retry ────────────────────────────────────────────────────────────

  async function flushQueue() {
    const queued = loadQueue()
    if (!queued || !navigator.onLine) return
    setSyncing(true)
    setSyncError(null)
    try {
      const writes = []
      if (queued.expenses !== committed.current.expenses)
        writes.push(writeExpenses(queued.expenses))
      if (queued.smartButtons !== committed.current.smartButtons)
        writes.push(writeSmartButtons(queued.smartButtons))
      await Promise.all(writes)
      committed.current = { ...queued }
      clearQueue()
    } catch (err) {
      console.error('[useGitHub] queue flush failed:', err)
      scheduleRetry()
    } finally {
      setSyncing(false)
    }
  }

  function scheduleRetry() {
    clearTimeout(retryTimer.current)
    retryTimer.current = setTimeout(flushQueue, 30_000)
  }

  // Flush queue immediately when coming back online
  useEffect(() => {
    const handleOnline = () => { setSyncError(null); flushQueue() }
    window.addEventListener('online', handleOnline)
    // Also try to flush any queue left from a previous session
    if (navigator.onLine && loadQueue()) flushQueue()
    return () => window.removeEventListener('online', handleOnline)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Setters — same call signature as useLocalStorage's setValue ─────────────

  const setExpenses = useCallback((updaterOrValue) => {
    setExpensesState(prev => {
      const next =
        typeof updaterOrValue === 'function' ? updaterOrValue(prev) : updaterOrValue
      scheduleWrite('expenses', next)
      return next
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const setSmartButtons = useCallback((updaterOrValue) => {
    setSmartButtonsState(prev => {
      const next =
        typeof updaterOrValue === 'function' ? updaterOrValue(prev) : updaterOrValue
      scheduleWrite('smartButtons', next)
      return next
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── One-time migration ───────────────────────────────────────────────────────

  const migrate = useCallback(async () => {
    const localExp = fromLS(LS_EXPENSES,      defaultExpenses)
    const localSB  = fromLS(LS_SMART_BUTTONS, defaultSmartButtons)
    setSyncing(true)
    setSyncError(null)
    try {
      await writeExpenses(localExp)
      await writeSmartButtons(localSB)
      await writeMeta({ migrated: true, last_synced: new Date().toISOString() })
      localStorage.removeItem(LS_EXPENSES)
      localStorage.removeItem(LS_SMART_BUTTONS)
      committed.current = { expenses: localExp, smartButtons: localSB }
      setMigrationNeeded(false)
    } catch (err) {
      setSyncError(`Migration failed: ${err.message}`)
    } finally {
      setSyncing(false)
    }
  }, [defaultExpenses, defaultSmartButtons])

  const dismissMigration = useCallback(() => setMigrationNeeded(false), [])

  return {
    expenses,
    setExpenses,
    smartButtons,
    setSmartButtons,
    loading,
    syncing,
    syncError,
    migrationNeeded,
    migrate,
    dismissMigration,
  }
}
