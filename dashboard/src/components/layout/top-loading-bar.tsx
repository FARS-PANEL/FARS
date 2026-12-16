import { useCallback, useEffect, useRef, useMemo, useState, memo } from 'react'
import { useLocation } from 'react-router'
import LoadingBar from 'react-top-loading-bar'

const IGNORED_ROUTE_PATTERNS = [/^\/settings\/(general|notifications|subscriptions|telegram|webhook|cleanup|theme)$/, /^\/nodes\/(cores|logs)$/]

declare global {
  interface Window {
    resetLoadingBarInitialState?: () => void
  }
}

interface TopLoadingBarProps {
  height?: number
  color?: string
  shadow?: boolean
  className?: string
}

function TopLoadingBar({ height = 3, color, shadow = false, className = '' }: TopLoadingBarProps) {
  const [progress, setProgress] = useState(0)
  const completeTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
  const lastLocationRef = useRef('')
  const { pathname, search } = useLocation()

  const clearTimers = useCallback(() => {
    if (completeTimeoutRef.current) {
      clearTimeout(completeTimeoutRef.current)
      completeTimeoutRef.current = undefined
    }

    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current)
      progressIntervalRef.current = undefined
    }
  }, [])

  const complete = useCallback(() => {
    clearTimers()
    setProgress(100)
  }, [clearTimers])

  const start = useCallback(() => {
    clearTimers()
    setProgress(20)

    progressIntervalRef.current = setInterval(() => {
      setProgress(current => {
        if (current >= 90) return current
        return Math.min(current + Math.max(2, (90 - current) * 0.18), 90)
      })
    }, 180)

    completeTimeoutRef.current = setTimeout(() => {
      complete()
    }, 800)
  }, [clearTimers, complete])

  useEffect(() => {
    const currentPath = pathname + search

    if (currentPath !== lastLocationRef.current && lastLocationRef.current !== '') {
      window.resetLoadingBarInitialState?.()
    }

    lastLocationRef.current = currentPath

    if (IGNORED_ROUTE_PATTERNS.some(pattern => pattern.test(pathname))) {
      complete()
    } else {
      start()
    }

    return clearTimers
  }, [clearTimers, complete, pathname, search, start])

  const loadingBarProps = useMemo(
    () => ({
      progress,
      color: color ?? 'hsl(var(--primary, 217 91% 60%))',
      height,
      shadow,
      className: `${className} pointer-events-none [direction:ltr] !top-[env(safe-area-inset-top)]`,
      onLoaderFinished: () => setProgress(0),
      waitingTime: 0,
      transitionTime: 200,
    }),
    [progress, color, height, shadow, className],
  )

  return (
    <div dir="ltr">
      <LoadingBar {...loadingBarProps} />
    </div>
  )
}

export { TopLoadingBar }

export default memo(TopLoadingBar)
