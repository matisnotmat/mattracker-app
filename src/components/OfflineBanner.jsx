import { useState, useEffect } from 'react'
import { WifiOff } from 'lucide-react'

export default function OfflineBanner({ onOnline }) {
  const [offline, setOffline] = useState(!navigator.onLine)

  useEffect(() => {
    const handleOffline = () => setOffline(true)
    const handleOnline  = () => {
      setOffline(false)
      onOnline?.()
    }
    window.addEventListener('offline', handleOffline)
    window.addEventListener('online',  handleOnline)
    return () => {
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online',  handleOnline)
    }
  }, [onOnline])

  if (!offline) return null

  return (
    <div className="bg-accent-amber/20 border-b border-accent-amber/40 px-4 py-2 flex items-center gap-2 flex-shrink-0 animate-fade-in">
      <WifiOff size={14} className="text-accent-amber flex-shrink-0" />
      <p className="text-accent-amber text-xs font-semibold">
        You're offline — changes will sync when reconnected
      </p>
    </div>
  )
}
