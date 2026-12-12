import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { FitAddon } from '@xterm/addon-fit'
import { Terminal as Xterm } from '@xterm/xterm'
import '@xterm/xterm/css/xterm.css'
import { Terminal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAdmin } from '@/hooks/use-admin'
import { fetcher } from '@/service/http'
import { getAuthToken } from '@/utils/authStorage'
import { canAccessServerTool, firstAllowedRoute } from '@/utils/rbac'

type TerminalState = 'idle' | 'connecting' | 'connected' | 'closed' | 'error' | 'proxyError' | 'hostError' | 'sessionError'

export default function ServerTerminalPage() {
  const { t } = useTranslation()
  const { admin } = useAdmin()
  const allowed = canAccessServerTool(admin, 'terminal')
  const element = useRef<HTMLDivElement>(null)
  const [requested, setRequested] = useState(true)
  const [state, setState] = useState<TerminalState>('idle')
  const { data, isPending, isError } = useQuery({
    queryKey: ['host-terminal', admin?.id],
    queryFn: ({ signal }) => fetcher<{ enabled: boolean }>('/api/system/terminal', { signal }),
    enabled: allowed,
    staleTime: 0,
    gcTime: 0,
  })
  const secureOrigin = location.protocol === 'https:' ||
    (location.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname))
  const enabled = allowed && secureOrigin && data?.enabled === true

  useEffect(() => {
    const target = element.current
    if (!requested || !enabled || !target) return
    const token = getAuthToken()
    if (!token) {
      setState('error')
      setRequested(false)
      return
    }

    setState('connecting')
    const url = new URL('/api/system/terminal/connect', location.origin)
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    const socket = new WebSocket(url)
    socket.binaryType = 'arraybuffer'
    const terminal = new Xterm({ cursorBlink: true, fontSize: 14, scrollback: 1000, theme: { background: '#101318', foreground: '#e8eef5' } })
    const fit = new FitAddon()
    terminal.loadAddon(fit)
    terminal.open(target)
    let ready = false
    const deadline = window.setTimeout(() => {
      socket.onclose = null
      socket.close()
      setState('proxyError')
      setRequested(false)
    }, 12000)
    const sendSize = () => {
      if (ready && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ cols: Math.min(terminal.cols, 512), rows: Math.min(terminal.rows, 256) }))
      }
    }
    const observer = new ResizeObserver(() => {
      fit.fit()
      sendSize()
    })
    observer.observe(target)
    socket.onopen = () => socket.send(token)
    socket.onmessage = event => {
      if (event.data === 'ready') {
        window.clearTimeout(deadline)
        ready = true
        setState('connected')
        fit.fit()
        sendSize()
        terminal.focus()
      } else if (event.data instanceof ArrayBuffer) {
        terminal.write(new Uint8Array(event.data))
      }
    }
    socket.onclose = event => {
      window.clearTimeout(deadline)
      const wasReady = ready
      ready = false
      if (event.code === 1008) setState('sessionError')
      else if (event.code === 1011) setState('hostError')
      else if (event.code === 1000 && wasReady) setState('closed')
      else setState(wasReady ? 'error' : 'proxyError')
      setRequested(false)
    }
    const encoder = new TextEncoder()
    const input = terminal.onData(text => {
      if (ready && socket.readyState === WebSocket.OPEN) socket.send(encoder.encode(text))
    })

    return () => {
      window.clearTimeout(deadline)
      socket.onopen = socket.onmessage = socket.onerror = socket.onclose = null
      socket.close()
      observer.disconnect()
      input.dispose()
      terminal.dispose()
    }
  }, [enabled, requested])

  if (!allowed) return <Navigate to={firstAllowedRoute(admin)} replace />

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Terminal className="size-5" aria-hidden="true" />
            {t('serverTerminal.title')}
          </CardTitle>
          <CardDescription>{t('serverTerminal.description')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {isPending ? (
            <p role="status">{t('serverTerminal.loading')}</p>
          ) : isError ? (
            <p role="alert">{t('serverTerminal.loadError')}</p>
          ) : !secureOrigin ? (
            <p role="alert">{t('serverTerminal.requiresHttps')}</p>
          ) : !enabled ? (
            <p>{t('serverTerminal.unconfigured')}</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant={requested ? 'outline' : 'default'}
                  onClick={() => {
                    setState('idle')
                    setRequested(value => !value)
                  }}
                >
                  {t(requested ? 'serverTerminal.disconnect' : 'serverTerminal.connect')}
                </Button>
                {state !== 'idle' && <p role="status">{t(`serverTerminal.${state}`)}</p>}
              </div>
              {requested && <div ref={element} dir="ltr" aria-label={t('serverTerminal.title')} className="h-[65dvh] w-full rounded-md bg-[#101318] p-2" />}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
