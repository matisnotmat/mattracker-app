import { useState, useCallback } from 'react'
import { Delete } from 'lucide-react'

const CORRECT_PIN = import.meta.env.VITE_APP_PIN || '0000'
const SESSION_KEY = 'mattracker_auth'

export function isPinAuthenticated() {
  return sessionStorage.getItem(SESSION_KEY) === 'true'
}

const KEYS = ['1','2','3','4','5','6','7','8','9','','0','⌫']

export default function PinScreen({ onAuth }) {
  const [input,  setInput]  = useState('')
  const [shake,  setShake]  = useState(false)
  const [error,  setError]  = useState(false)

  const handleKey = useCallback((key) => {
    if (key === '⌫') {
      setInput(p => p.slice(0, -1))
      setError(false)
      return
    }
    if (key === '') return
    if (input.length >= 4) return

    const next = input + key
    setInput(next)

    if (next.length === 4) {
      if (next === CORRECT_PIN) {
        sessionStorage.setItem(SESSION_KEY, 'true')
        onAuth()
      } else {
        setShake(true)
        setError(true)
        setTimeout(() => { setInput(''); setShake(false) }, 600)
      }
    }
  }, [input, onAuth])

  return (
    <div className="fixed inset-0 bg-bg-base flex flex-col items-center justify-center gap-10 px-8 z-50">
      {/* Logo */}
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-accent-mint/10 border border-accent-mint/20 flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl font-bold text-accent-mint">MT</span>
        </div>
        <h1 className="text-2xl font-bold uppercase tracking-widest text-text-primary">MatTracker</h1>
        <p className="text-text-muted text-xs font-semibold uppercase tracking-widest mt-1">Enter PIN to continue</p>
      </div>

      {/* Dots */}
      <div className={`flex gap-4 ${shake ? 'animate-[shake_0.5s_ease-in-out]' : ''}`}>
        {[0,1,2,3].map(i => (
          <div
            key={i}
            className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
              i < input.length
                ? error ? 'bg-accent-coral border-accent-coral' : 'bg-accent-mint border-accent-mint'
                : 'border-bg-border bg-transparent'
            }`}
          />
        ))}
      </div>

      {/* Number pad */}
      <div className="grid grid-cols-3 gap-3 w-full max-w-xs">
        {KEYS.map((key, idx) => (
          <button
            key={idx}
            onClick={() => handleKey(key)}
            disabled={key === ''}
            className={`h-16 rounded-2xl text-xl font-bold transition-all active:scale-95 select-none ${
              key === ''
                ? 'pointer-events-none'
                : key === '⌫'
                ? 'bg-bg-hover text-text-muted hover:text-text-primary'
                : 'bg-bg-card border border-bg-border text-text-primary hover:border-accent-mint/30 hover:bg-bg-hover'
            }`}
          >
            {key === '⌫' ? <Delete size={20} className="mx-auto" /> : key}
          </button>
        ))}
      </div>

      {error && (
        <p className="text-accent-coral text-xs font-bold uppercase tracking-wider -mt-4">
          Incorrect PIN
        </p>
      )}
    </div>
  )
}
