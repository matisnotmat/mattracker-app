import { useState, useEffect, useRef } from 'react'
import { X, Share } from 'lucide-react'

const DISMISSED_KEY = 'mattracker_install_dismissed'

function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
}

function isInStandaloneMode() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
}

export default function InstallPrompt() {
  const [show,    setShow]    = useState(false)
  const [ios,     setIos]     = useState(false)
  const deferredPrompt        = useRef(null)

  useEffect(() => {
    // Never show if already installed or previously dismissed
    if (isInStandaloneMode() || localStorage.getItem(DISMISSED_KEY)) return

    const onPrompt = (e) => {
      e.preventDefault()
      deferredPrompt.current = e
    }
    window.addEventListener('beforeinstallprompt', onPrompt)

    // Show banner after 30 s
    const timer = setTimeout(() => {
      if (isIOS()) {
        setIos(true)
        setShow(true)
      } else if (deferredPrompt.current) {
        setShow(true)
      }
    }, 30_000)

    return () => {
      clearTimeout(timer)
      window.removeEventListener('beforeinstallprompt', onPrompt)
    }
  }, [])

  const dismiss = () => {
    setShow(false)
    localStorage.setItem(DISMISSED_KEY, '1')
  }

  const install = async () => {
    if (!deferredPrompt.current) return
    deferredPrompt.current.prompt()
    const { outcome } = await deferredPrompt.current.userChoice
    if (outcome === 'accepted') {
      setShow(false)
      localStorage.setItem(DISMISSED_KEY, '1')
    }
    deferredPrompt.current = null
  }

  if (!show) return null

  return (
    <div className="fixed bottom-20 left-3 right-3 z-40 animate-slide-up">
      <div className="bg-bg-card border border-bg-border rounded-2xl px-4 py-3 flex items-center gap-3 shadow-2xl">
        <div className="w-9 h-9 rounded-xl bg-accent-mint/10 flex items-center justify-center flex-shrink-0">
          <span className="text-sm font-bold text-accent-mint">MT</span>
        </div>

        <div className="flex-1 min-w-0">
          {ios ? (
            <p className="text-text-primary text-xs font-semibold leading-snug">
              Tap <Share size={11} className="inline -mt-0.5 text-accent-mint" /> then{' '}
              <span className="text-accent-mint">Add to Home Screen</span>
            </p>
          ) : (
            <p className="text-text-primary text-xs font-semibold leading-snug">
              Install MatTracker for the best experience
            </p>
          )}
        </div>

        {!ios && (
          <button
            onClick={install}
            className="flex-shrink-0 bg-accent-mint text-bg-base text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg active:scale-95 transition-all"
          >
            Add
          </button>
        )}

        <button onClick={dismiss} className="flex-shrink-0 text-text-muted p-1">
          <X size={15} />
        </button>
      </div>
    </div>
  )
}
