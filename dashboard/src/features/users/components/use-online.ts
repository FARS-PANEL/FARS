import { useEffect, useReducer } from 'react'
import { dateUtils } from '@/utils/dateFormatter'

// Match the online filter and get_users_count_metrics in the panel API.
const onlineWindowMs = 120_000

export function useOnline(lastOnline?: string | number | null) {
  const [, refresh] = useReducer((tick: number) => tick + 1, 0)
  const last = lastOnline ? dateUtils.toDayjs(lastOnline).valueOf() : NaN
  const expires = last + onlineWindowMs
  useEffect(() => {
    const remaining = expires - Date.now()
    if (!Number.isFinite(remaining) || remaining < 0 || remaining > 2147483646) return
    const timer = window.setTimeout(refresh, remaining + 1)
    return () => window.clearTimeout(timer)
  }, [expires])
  return Date.now() <= expires
}

export function isRecent(timestamp: number) {
  return Date.now() <= timestamp + onlineWindowMs
}
