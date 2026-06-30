import { useState, useEffect } from 'react'
import { differenceInSeconds, formatDistanceToNow } from 'date-fns'
import { Clock } from 'lucide-react'

interface CountdownTimerProps {
  expiresAt: string | null
  status: string
}

function formatCountdown(seconds: number): string {
  if (seconds <= 0) return 'Ended'
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)

  if (d > 0) return `${d}d ${h}h`
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

export function CountdownTimer({ expiresAt, status }: CountdownTimerProps) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)

  useEffect(() => {
    if (!expiresAt) return

    const tick = () => {
      setSecondsLeft(differenceInSeconds(new Date(expiresAt), new Date()))
    }
    tick()
    const id = setInterval(tick, 60_000) // update every minute
    return () => clearInterval(id)
  }, [expiresAt])

  if (!expiresAt) {
    return (
      <span className="flex items-center gap-1 text-xs text-[var(--color-text-muted)]">
        <Clock size={12} />
        Permanent
      </span>
    )
  }

  if (status === 'expired') {
    return (
      <span className="flex items-center gap-1 text-xs text-[var(--color-text-muted)]">
        Ended {formatDistanceToNow(new Date(expiresAt))} ago
      </span>
    )
  }

  const isExpiringSoon = status === 'expiring_soon' || (secondsLeft !== null && secondsLeft < 86400)

  return (
    <span
      className={[
        'flex items-center gap-1 text-xs font-medium',
        isExpiringSoon ? 'text-yellow-300' : 'text-[var(--color-text-muted)]',
      ].join(' ')}
    >
      <Clock size={12} />
      {secondsLeft !== null ? formatCountdown(secondsLeft) : '…'} left
    </span>
  )
}
