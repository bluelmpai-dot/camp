import { useEffect, useState } from 'react'

const TICK_MS = 30_000

/** Current time, refreshed every 30 seconds so countdowns stay honest. */
export function useNow(tickMs: number = TICK_MS): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), tickMs)
    return () => window.clearInterval(id)
  }, [tickMs])
  return now
}
