/**
 * useGitHubSync
 * Manages bi-directional sync between the app's in-memory state and the three
 * JSON files stored in data/ of the GitHub repository.
 *
 * Strategy:
 *   - pull()        — called once on mount; fetches current data from GitHub.
 *   - schedulePush  — called whenever expenses or smartButtons change; debounced
 *                     4 s so rapid edits don't generate a commit per keystroke.
 *
 * If VITE_GITHUB_TOKEN / VITE_REPO_OWNER / VITE_REPO_NAME are not set the hook
 * becomes a no-op and the app works as before with localStorage only.
 */

import { useState, useRef, useCallback } from 'react'
import { readFile, writeFile, isConfigured } from '../utils/githubApi'

const DEBOUNCE_MS = 4000

export function useGitHubSync() {
  // 'idle' | 'pulling' | 'pushing' | 'error'
  const [status, setStatus] = useState('idle')
  const [lastSynced, setLastSynced] = useState(null)
  const [syncError, setSyncError] = useState(null)

  // Stores the current SHA for each file so GitHub accepts updates
  const sha = useRef({ expenses: null, smartButtons: null })
  const pushTimer = useRef(null)

  /**
   * Fetch expenses and smart_buttons from GitHub.
   * @returns {{ expenses: any[], smartButtons: any[] } | null}
   *   null if not configured or if the fetch fails.
   */
  const pull = useCallback(async () => {
    if (!isConfigured()) return null

    setStatus('pulling')
    setSyncError(null)

    try {
      const [expRes, sbRes] = await Promise.all([
        readFile('data/expenses.json'),
        readFile('data/smart_buttons.json'),
      ])

      sha.current.expenses = expRes.sha
      sha.current.smartButtons = sbRes.sha

      setStatus('idle')
      return { expenses: expRes.content, smartButtons: sbRes.content }
    } catch (e) {
      console.error('[GHSync] pull failed:', e.message)
      setSyncError(e.message)
      setStatus('error')
      return null
    }
  }, [])

  /**
   * Schedule a debounced push of the current state to GitHub.
   * Clears any pending push so rapid changes coalesce into one commit.
   */
  const schedulePush = useCallback((expenses, smartButtons) => {
    if (!isConfigured()) return

    clearTimeout(pushTimer.current)
    pushTimer.current = setTimeout(async () => {
      setStatus('pushing')
      setSyncError(null)

      try {
        const now = new Date().toISOString()
        const msg = `sync: update data ${now.slice(0, 19).replace('T', ' ')}`

        const [newExpSha, newSbSha] = await Promise.all([
          writeFile('data/expenses.json', expenses, sha.current.expenses, msg),
          writeFile('data/smart_buttons.json', smartButtons, sha.current.smartButtons, msg),
        ])

        sha.current.expenses = newExpSha
        sha.current.smartButtons = newSbSha
        setLastSynced(now)
        setStatus('idle')
      } catch (e) {
        console.error('[GHSync] push failed:', e.message)
        setSyncError(e.message)
        setStatus('error')
      }
    }, DEBOUNCE_MS)
  }, [])

  return { pull, schedulePush, status, lastSynced, syncError }
}
