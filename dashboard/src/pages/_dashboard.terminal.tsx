import { Offline } from '@/components/layout/insight'
import { Recovery } from '@/components/layout/recovery'
import { Link as RecoveryLink } from 'react-router'
import { RecoveryGuide } from '@/components/layout/detail'
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react'
import { useQuery } from '@tanstack/react-query'
import { FitAddon } from '@xterm/addon-fit'
import { Terminal as Xterm } from '@xterm/xterm'
import '@xterm/xterm/css/xterm.css'
import { Terminal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Navigate, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { startHttpTerminal } from '@/features/nodes/components/http-terminal-transport'
import { useAdmin } from '@/hooks/use-admin'
import { fetcher } from '@/service/http'
import { getAuthToken } from '@/utils/authStorage'
import { canAccessServerTool, firstAllowedRoute, isOwner } from '@/utils/rbac'

type TerminalState = 'idle' | 'connecting' | 'connected' | 'closed' | 'error' | 'proxyError' | 'hostError' | 'sessionError'

export default function ServerTerminalPage() {
  const { t,i18n:recoveryLocale } = useTranslation()
  const { admin } = useAdmin()
  const allowed = canAccessServerTool(admin, 'terminal')
  const [params] = useSearchParams()
  const tool = params.get('tool')
  const management = tool === 'recovery' || tool === 'certificates' || tool === 'releases'
  const [output, setOutput] = useState('')

  const element = useRef<HTMLDivElement>(null)
  const [requested, setRequested] = useState(true)
  const [operation, setOperation] = useState<{ command: string; tool: string | null }>()
  const [state, setState] = useState<TerminalState>('idle')
  const { data, isPending, isError } = useQuery({
    queryKey: ['host-terminal', admin?.id],
    queryFn: ({ signal }) => fetcher<{ enabled: boolean; root?: boolean }>('/api/system/terminal', { signal }),
    enabled: allowed,
    staleTime: 0,
    gcTime: 0,
  })
  const secureOrigin = location.protocol === 'https:' ||
    (location.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname))
  const enabled = allowed && secureOrigin && data?.enabled === true

  const dispatched=useRef<typeof operation>(undefined)
  const rootOperation = isOwner(admin) && data?.root === true && operation?.tool === tool ? operation : undefined
  useEffect(() => {
    const target = element.current
    if (!requested || !enabled || !target || (management && !rootOperation)) return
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
    const terminal = new Xterm({ disableStdin: management, cursorBlink: !management, fontSize: 14, scrollback: 1000, theme: { background: '#070e20', foreground: '#e2eeff', cursor: '#51e1cf', selectionBackground: '#28549e', green: '#55dfad', blue: '#74afff', red: '#ff8095', cyan: '#60d9ef' } })
    const fit = new FitAddon()
    terminal.loadAddon(fit)
    terminal.open(target)
    const writeOutput = (bytes: Uint8Array) => terminal.write(bytes, () => {
      if (!management) return
      const buffer = terminal.buffer.active
      const lines = []
      for (let index = Math.max(0, buffer.length - 120); index < buffer.length; index++) {
        lines.push(buffer.getLine(index)?.translateToString(true) ?? '')
      }
      setOutput(lines.join('\n').trim())
    })
    let ready = false
    let http: ReturnType<typeof startHttpTerminal> | undefined
    const end = (reason: TerminalState) => {
      ready = false
      setState(reason)
      setRequested(false)
      setOperation(undefined)
    }
    const sendSize = () => {
      if (!ready) return
      const cols = Math.min(terminal.cols, 512)
      const rows = Math.min(terminal.rows, 256)
      if (http) http.resize(cols, rows)
      else if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ cols, rows }))
    }
    let commandSent = false
    const connected = () => {
      ready = true
      setState('connected')
      fit.fit()
      sendSize()
      if (!management) terminal.focus()
      if (rootOperation && !commandSent && dispatched.current!==rootOperation) {
        dispatched.current=rootOperation
        commandSent = true
        sendInput(rootOperation.command + (management ? '; exit' : '') + '\r')
      }
    }
    const tryHttpsFallback = () => {
      if (http) return
      socket.onopen = socket.onmessage = socket.onclose = null
      socket.close()
      http = startHttpTerminal(token, { ready: connected, output: writeOutput, end })
    }
    const deadline = window.setTimeout(tryHttpsFallback, 5000)
    const observer = new ResizeObserver(() => {
      fit.fit()
      sendSize()
    })
    observer.observe(target)
    socket.onopen = () => socket.send(token)
    socket.onmessage = event => {
      if (event.data === 'ready') {
        window.clearTimeout(deadline)
        connected()
      } else if (event.data instanceof ArrayBuffer) {
        writeOutput(new Uint8Array(event.data))
      }
    }
    socket.onclose = event => {
      window.clearTimeout(deadline)
      if (event.code === 1008) end('sessionError')
      else if (event.code === 1011) end('hostError')
      else if (ready) end(event.code === 1000 ? 'closed' : 'error')
      else tryHttpsFallback()
    }
    const encoder = new TextEncoder()
    const sendInput = (text: string) => {
      if (!ready) return
      const bytes = encoder.encode(text)
      if (http) http.input(bytes)
      else if (socket.readyState === WebSocket.OPEN) socket.send(bytes)
    }
    const input = terminal.onData(sendInput)

    return () => {
      window.clearTimeout(deadline)
      socket.onopen = socket.onmessage = socket.onclose = null
      socket.close()
      http?.close()
      observer.disconnect()
      input.dispose()
      terminal.dispose()
    }
  }, [enabled, requested, rootOperation, management])

  if (!allowed || (management && !isOwner(admin))) return <Navigate to={firstAllowedRoute(admin)} replace />

  return (
    <div className={management ? 'fars-management-page' : 'space-y-4 p-4 sm:p-6'}>
      {management&&['error','hostError','proxyError','sessionError'].includes(state)&&<Offline text={t('serverTerminal.'+state)}/>}
      {management ? (
        <>
          {tool==='recovery'?<Recovery allowed={enabled && data?.root===true} busy={!!rootOperation} output={output} run={command=>{setOutput('');setOperation({command,tool});setRequested(true)}}/>:<ServerManagement key={tool} tool={tool} jobOutput={output || (rootOperation ? t(`serverTerminal.${state}`) : '')}
            canRun={enabled && data?.root === true} onRun={command => {
            setOutput('')
            setOperation({ command, tool })
            setRequested(true)
          }} />}
          {rootOperation && requested && (
            <div ref={element} inert aria-hidden="true" style={{ position: 'fixed', insetInlineStart: '-10000px', width: 900, height: 420 }} />
          )}

        </>
      ) : (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Terminal className="size-5" aria-hidden="true" />
            {t('serverTerminal.title')}
          </CardTitle>
          <CardDescription>{t(data?.root ? 'serverTerminal.rootDescription' : 'serverTerminal.description')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {isOwner(admin) && <><RecoveryLink className="repair-link" to="/terminal?tool=recovery">{recoveryLocale.language.startsWith('fa')?'مدیریت بکاپ، بازیابی و مهاجرت':'Backup, restore & migration'}</RecoveryLink><RecoveryGuide/></>}
          {isPending ? (
            <p role="status">{t('serverTerminal.loading')}</p>
          ) : isError ? (
            <Offline text={t('serverTerminal.loadError')}/>
          ) : !secureOrigin ? (
            <Offline text={t('serverTerminal.requiresHttps')}/>
          ) : !enabled ? (
            <p>{t('serverTerminal.unconfigured')}</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant={requested ? 'outline' : 'default'}
                  onClick={() => {
                    setState('idle')
                    setOperation(undefined)
                    setRequested(value => !value)
                  }}
                >
                  {t(requested ? 'serverTerminal.disconnect' : 'serverTerminal.connect')}
                </Button>
                {state !== 'idle' && (['error','hostError','proxyError','sessionError'].includes(state)?<Offline text={t('serverTerminal.'+state)}/>:<p role="status">{t(`serverTerminal.${state}`)}</p>)}
              </div>
              {requested && <div ref={element} dir="ltr" aria-label={t('serverTerminal.title')} className="fp-console h-[65dvh] w-full rounded-md bg-[#070e20] p-2" />}
            </>
          )}
        </CardContent>
      </Card>
      )}
    </div>
  )
}


async function loadPanelReleaseTags(signal: AbortSignal): Promise<string[]> {
  const response = await fetch('https://api.github.com/repos/FARS-PANEL/FARS/releases?per_page=30', { signal, credentials: 'omit' })
  if (!response.ok) throw new Error('GitHub release list is unavailable')
  const rows: { tag_name: string; draft: boolean; prerelease: boolean; assets: { name: string; browser_download_url: string }[] }[] = await response.json()
  const tags = new Map<string, string>()
  for (const row of rows) {
    if (row.draft || row.prerelease || !/^v?\d+\.\d+\.\d+$/.test(row.tag_name)) continue
    const version = row.tag_name.replace(/^v/, '')
    const asset = `FARS-PANEL-${version}.zip`
    const url = `https://github.com/FARS-PANEL/FARS/releases/download/${row.tag_name}/${asset}`
    if (!tags.has(version) && row.assets.some(item => item.name === asset && item.browser_download_url === url)) tags.set(version, row.tag_name)
  }
  return [...tags.keys()].sort((a, b) => b.localeCompare(a, 'en', { numeric: true })).map(version => tags.get(version)!)
}

const managementCardStyles = `
  .fars-management-action {
    --action-edge: color-mix(in srgb, hsl(var(--primary)) 42%, hsl(var(--border)));
    --action-fill: color-mix(in srgb, hsl(var(--primary)) 8%, hsl(var(--card)));
    display: grid;
    grid-template-columns: 2.5rem minmax(0, 1fr);
    align-items: center;
    gap: .75rem;
    width: 100%;
    min-height: 64px;
    padding: .65rem .85rem;
    text-align: start;
    color: hsl(var(--card-foreground));
    background: linear-gradient(135deg, var(--action-fill), hsl(var(--card)));
    border: 1px solid var(--action-edge);
    border-radius: .95rem;
    box-shadow: inset 0 1px color-mix(in srgb, hsl(var(--primary)) 16%, transparent);
    font-size: .9375rem;
    font-weight: 600;
    line-height: 1.45;
    transition: border-color .16s, box-shadow .16s;
  }
  .fars-management-action[data-primary] {
    --action-edge: color-mix(in srgb, hsl(var(--primary)) 74%, hsl(var(--border)));
    --action-fill: color-mix(in srgb, hsl(var(--primary)) 20%, hsl(var(--card)));
  }
  .fars-management-action:hover:not(:disabled), .fars-management-action:focus-visible {
    border-color: hsl(var(--primary));
    box-shadow: 0 0 0 2px color-mix(in srgb, hsl(var(--primary)) 24%, transparent);
  }
  .fars-management-action:focus-visible { outline: 2px solid hsl(var(--primary)); outline-offset: 3px; }
  .fars-management-action-label {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: .35rem .65rem;
  }
  .fars-management-version {
    display: inline-block;
    padding: .18rem .55rem;
    border-radius: .6rem;
    background: color-mix(in srgb, hsl(var(--primary)) 15%, hsl(var(--card)));
    border: 1px solid var(--action-edge);
    font-size: .8125rem;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .fars-management-install-label { display: grid; gap: .15rem; }
  .fars-management-install-caption { opacity: .78; font-size: .75rem; font-weight: 400; }
  .fars-management-action[data-primary] .fars-management-action-mark {
    box-shadow: 0 0 1rem color-mix(in srgb, hsl(var(--primary)) 24%, transparent);
  }
  .fars-management-action:disabled { opacity: .58; cursor: not-allowed; }
  .fars-management-action-mark {
    display: grid;
    place-items: center;
    width: 2.5rem;
    height: 2.5rem;
    background: color-mix(in srgb, hsl(var(--primary)) 15%, hsl(var(--card)));
    color: color-mix(in srgb, hsl(var(--primary)) 70%, hsl(var(--card-foreground)));
    border: 1px solid var(--action-edge);
    border-radius: .75rem;
    font-size: 1.25rem;
  }
  @media (prefers-reduced-motion: reduce) { .fars-management-action { transition: none; } }
`

function ServerToolIcon({ mark }: { mark: string }) {
  const paths: Record<string, string> = {
    shield: 'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z M9 12l2 2 4-4',
    cube: 'M12 3 3.5 8v8L12 21l8.5-5V8L12 3z M3.5 8 12 13l8.5-5 M12 13v8',
    log: 'M3 5h18v14H3z M6 9l3 3-3 3M12 15h5',
    '✓': 'M5 12l4 4L19 6',
    '↻': 'M20 6v5h-5 M20 11a8 8 0 1 0-1.6 6.2',
    '↑': 'M12 20V4m-6 6 6-6 6 6',
    '↓': 'M12 4v16m-6-6 6 6 6-6',
    '⇥': 'M14 4h5v16h-5M3 12h11m-4-4 4 4-4 4',
    '≡': 'M8 5h12M8 12h12M8 19h12M4 5h.01M4 12h.01M4 19h.01',
  }
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[mark]} /></svg>
}

function ManagementAction({ mark, primary, disabled, onClick, children }: {
  mark: string
  primary?: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button type="button" className="fars-management-action" data-mark={mark} data-primary={primary || undefined} disabled={disabled} onClick={onClick}>
      <span className="fars-management-action-mark" aria-hidden="true"><ServerToolIcon mark={mark} /></span>
      <span className="fars-management-action-label">{children}</span>
    </button>
  )
}

type PanelCertificate = { domains: string[]; startsAt: string; expiresAt: string; active: boolean }

const sslLayoutStyles = `
  .fars-ssl-panel { width: min(100%, 58rem); margin-inline: auto; }
  .fars-ssl-summary {
    display: flex; align-items: center; gap: clamp(.85rem, 3vw, 2rem);
    padding: clamp(1rem, 4vw, 2rem); border-radius: 1.15rem;
    border: 1px solid color-mix(in srgb,hsl(var(--primary)) 42%,hsl(var(--border)));
    background: radial-gradient(ellipse at 10% 12%, #22c5ae24, transparent 50%),
      radial-gradient(ellipse at 92% 10%, #625def23, transparent 55%), hsl(var(--background));
  }
  .fars-ssl-ring {
    position: relative; display: grid; place-items: center; flex: none;
    width: clamp(6.25rem, 19vw, 10.25rem); aspect-ratio: 1; border-radius: 50%;
  }
  .fars-ssl-ring::before {
    content: ''; position: absolute; inset: 0; border-radius: inherit;
    background: conic-gradient(from -132deg,#31d3a9,#22cadf calc(var(--remaining) * .55),#3985e9 var(--remaining),#37496c var(--remaining) 264deg,transparent 264deg);
    mask: radial-gradient(farthest-side,transparent 69%,#000 70% 98%,transparent 99%);
    filter: drop-shadow(0 0 .45rem #29adce99);
  }
  .fars-ssl-ring::after {
    content: ''; position: absolute; inset: 0; border-radius: inherit;
    background: repeating-conic-gradient(from -132deg,transparent 0deg 9deg,hsl(var(--background)) 9deg 10.5deg);
    mask: radial-gradient(farthest-side,transparent 69%,#000 70% 98%,transparent 99%);
  }
  .fars-ssl-ring-value { z-index: 1; display: grid; justify-items: center; gap: .16rem; width: 65%; text-align: center; line-height: 1.1; }
  .fars-ssl-ring-value span { font-size: clamp(.58rem, 1.8vw, .8rem); max-width: 100%; }
  .fars-ssl-ring-value strong { display: block; font-size: clamp(1.65rem,5vw,2.7rem); font-variant-numeric: tabular-nums; }
  .fars-ssl-domain { overflow-wrap: anywhere; font-size: clamp(1rem,3vw,1.65rem); font-weight: 650; }
  .fars-ssl-meta { display: grid; min-width: 0; gap: .45rem; }
  .fars-ssl-chip {
    width: fit-content; border: 1px solid currentColor; border-radius: 99px;
    padding: .2rem .65rem; font-size: .75rem; color: hsl(var(--muted-foreground));
  }
  .fars-ssl-chip[data-active] { color: #43d6ad; background: #16ad8921; }
  :root:not(.dark) .fars-ssl-chip[data-active] { color: #047455; }
  .fars-ssl-steps { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: .35rem; padding: .35rem 0; }
  .fars-ssl-step { position: relative; display: grid; justify-items: center; gap: .32rem; text-align: center; font-size: .75rem; }
  .fars-ssl-step:not(:last-child)::after {
    content: ''; position: absolute; top: 1rem; height: 2px; background: hsl(var(--border));
    inset-inline-start: calc(50% + 1.35rem); width: calc(100% - 2.45rem);
  }
  .fars-ssl-step[data-done]:not(:last-child)::after { background: #20b891; }
  .fars-ssl-step-icon {
    width: 2rem; height: 2rem; display: grid; place-items: center; border-radius: 50%;
    border: 1px solid hsl(var(--primary)); background: hsl(var(--card)); color: hsl(var(--foreground));
  }
  .fars-ssl-step[data-done] .fars-ssl-step-icon { border-color: #20b891; background: #20b89122; }
  .fars-ssl-fields, .fars-ssl-actions { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: .75rem; }
  .fars-ssl-fields label { min-width: 0; }
  .fars-ssl-fields label:first-child, .fars-ssl-actions button:first-child { grid-column: 1 / -1; }
  .fars-ssl-fields input, .fars-ssl-fields select { width: 100%; min-width: 0; min-height: 2.8rem; }
  .fars-ssl-actions button:first-child {
    background: linear-gradient(112deg,#225edb,#7138da); color: #fff; min-height: 3.75rem;
    box-shadow: 0 .5rem 1.25rem #4940cc50;
  }
  .fars-ssl-actions button:not(:first-child) {
    --ssl-accent: #1cae91; grid-template-columns: 1fr; align-content: start; min-height: 6rem;
    border-color: color-mix(in srgb,var(--ssl-accent) 46%, hsl(var(--border)));
  }
  .fars-ssl-actions button[data-mark='↻'] { --ssl-accent: #e4a72a; }
  .fars-ssl-actions button[data-mark='⇥'] { --ssl-accent: #8d6add; }
  .fars-ssl-actions button[data-mark='≡'] { --ssl-accent: #1aacca; }
  .fars-ssl-actions button:not(:first-child) .fars-management-action-mark {
    border-color: transparent; background: color-mix(in srgb,var(--ssl-accent) 17%,hsl(var(--card)));
    color: color-mix(in srgb,var(--ssl-accent) 80%,hsl(var(--card-foreground)));
  }
  .fars-ssl-log { padding: .75rem; border-radius: .9rem; border: 1px solid hsl(var(--border)); background: hsl(var(--background)); }
  .fars-ssl-log pre { padding: .75rem .4rem 0; overflow-wrap: anywhere; white-space: pre-wrap; }
`

const suppliedSslStyles = `
  .fars-ssl-panel {
    width: min(100%,420px); padding: 14px; gap: 0; border-radius: 18px;
    background: linear-gradient(165deg,#101c38,#090f1f); border: 1px solid #1d2c4d; color: #eef3fc;
  }
  .fars-ssl-panel > .fars-management-content { display: grid; gap: 12px; padding: 0; }
  .fars-ssl-panel .fars-ssl-summary {
    gap: 14px; padding: 14px; border-radius: 16px; border-color: #1f3260;
    background: radial-gradient(70% 120% at 12% 40%,#34d39938,transparent 65%),
      radial-gradient(60% 100% at 100% 0%,#6366f140,transparent 60%),#0b1429;
  }
  .fars-ssl-panel .fars-ssl-ring { position: relative; width: clamp(78px,24vw,104px); aspect-ratio: 104 / 90; }
  .fars-ssl-panel .fars-ssl-ring::before, .fars-ssl-panel .fars-ssl-ring::after { display: none; }
  .fars-ssl-ring > svg { width: 100%; height: 100%; }
  .fars-ssl-ring[data-tone='ok'] > svg { filter: drop-shadow(0 0 7px #34d39980); }
  .fars-ssl-ring[data-tone='warn'] > svg { filter: drop-shadow(0 0 7px #f59e0b8c); }
  .fars-ssl-ring[data-tone='bad'] > svg { filter: drop-shadow(0 0 7px #ef444499); }
  .fars-ssl-panel .fars-ssl-ring-value { position: absolute; inset: 20% 12%; place-content: center; width: auto; }
  .fars-ssl-panel .fars-ssl-ring-value strong { color: #eef3fc; font-size: clamp(19px,6vw,25px); }
  .fars-ssl-panel .fars-ssl-ring-value span { color: #8ea2c4; font-size: clamp(8px,2.4vw,11px); }
  .fars-ssl-panel .fars-ssl-chip { display: inline-flex; gap: 6px; align-items: center; font-size: 11.5px; padding: 3px 9px; }
  .fars-ssl-panel .fars-ssl-chip[data-active] { background: #34d39924; border-color: #34d39959; color: #6ee7b7; }
  .fars-ssl-chip[data-active]::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: #34d399; box-shadow: 0 0 8px #34d399; animation: fars-ssl-blink 1.6s ease-in-out infinite; }
  .fars-ssl-panel .fars-ssl-domain { font-size: clamp(14px,4.2vw,18px); }
  .fars-ssl-panel .text-muted-foreground, .fars-ssl-panel .fars-ssl-step { color: #8ea2c4; font-size: 12px; }
  .fars-ssl-scope-tag { width: fit-content; padding: 3px 9px; border-radius: 8px; background: #15244a; color: #c6d4ee; font-size: 11.5px; }
  .fars-ssl-panel .fars-ssl-step-icon { width: 28px; height: 28px; }
  .fars-ssl-panel .fars-ssl-step:not(:last-child)::after { top: 14px; }
  .fars-ssl-step[aria-current='step'] .fars-ssl-step-icon { border-color: #60a5fa; background: #3b82f640; color: #bfdbfe; animation: fars-ssl-pulse 1.6s ease-in-out infinite; }
  .fars-ssl-panel .fars-ssl-fields { gap: 8px; }
  .fars-ssl-panel .fars-ssl-fields label { font-size: 12.5px; color: #9db0d0; }
  .fars-ssl-panel .fars-ssl-fields :is(input,select) { min-height: 40px; padding: 0 10px; border: 1px solid #22345c; border-radius: 10px; background: #070d1c; color: #eef3fc; font-size: 14px; }
  .fars-ssl-panel .fars-ssl-fields input::placeholder { color: #7d8fb3; }
  .fars-ssl-panel .fars-ssl-actions { gap: 8px; }
  .fars-ssl-panel .fars-ssl-actions button:first-child { position: relative; overflow: hidden; min-height: 52px; border-radius: 13px; font-size: 15px; }
  .fars-ssl-panel .fars-ssl-actions button:first-child:not(:disabled)::after {
    content: ''; position: absolute; inset: -20% auto -20% 0; width: 30%; pointer-events: none;
    background: linear-gradient(100deg,transparent,#ffffff80,transparent); animation: fars-update-shine 3.4s ease-in-out infinite;
  }
  .fars-ssl-panel .fars-ssl-actions button:not(:first-child) { min-height: 88px; padding: 12px; gap: 8px; border-radius: 14px; background: #0e1830; color: #dbe6fb; font-size: 13px; font-weight: 400; }
  .fars-ssl-panel .fars-ssl-actions button:not(:first-child) .fars-management-action-mark { width: 34px; height: 34px; border-radius: 10px; }
  .fars-ssl-panel .fars-ssl-log { border-radius: 12px; background: #050a16; border-color: #1b2a4a; padding: 10px 12px; color: #9db0d0; }
  .fars-ssl-panel .fars-ssl-log button, .fars-ssl-panel .fars-ssl-log pre { font-size: 12px; }
  .fars-ssl-segment { animation: fars-ssl-fade .4s ease-out both; animation-delay: calc(var(--i) * 26ms); }
  @keyframes fars-ssl-fade { from { opacity: 0; } to { opacity: 1; } }
  @keyframes fars-ssl-blink { 50% { opacity: .35; } }
  @keyframes fars-ssl-pulse { 50% { box-shadow: 0 0 0 6px #60a5fa22; } }
  @media (prefers-reduced-motion: reduce) {
    .fars-ssl-segment, .fars-ssl-chip[data-active]::before, .fars-ssl-step[aria-current='step'] .fars-ssl-step-icon,
    .fars-ssl-panel .fars-ssl-actions button:first-child:not(:disabled)::after { animation: none; }
  }
`

function CertificateRing({ days, fraction, fa }: { days: number | null; fraction: number; fa?: boolean }) {
  const tone = days === null ? undefined : days <= 10 ? 'bad' : days <= 30 ? 'warn' : 'ok'
  const colors = tone === 'bad' ? ['#fb7185', '#ef4444', '#b91c1c'] : tone === 'warn' ? ['#fde047', '#f59e0b', '#f97316'] : ['#34d399', '#22d3ee', '#3b82f6']
  const point = (angle: number) => {
    const radians = angle * Math.PI / 180
    return `${32 + 26 * Math.cos(radians)} ${32 + 26 * Math.sin(radians)}`
  }
  return (
    <div className="fars-ssl-ring" data-tone={tone}>
      <svg viewBox="0 2 64 56" aria-hidden="true">
        <circle cx="32" cy="32" r="20" fill="#0a1328" stroke="#16264a" />
        {Array.from({ length: 30 }, (_, index) => {
          const lit = (index + .5) / 30 <= fraction
          const start = 135 + index * 9
          const colorIndex = index < 15 ? 0 : 1
          const color = `color-mix(in srgb,${colors[colorIndex]},${colors[colorIndex + 1]} ${(index % 15) / 14 * 100}%)`
          return <path key={index} d={`M${point(start + .85)} A26 26 0 0 1 ${point(start + 8.15)}`} fill="none" stroke={lit ? color : '#1a2850'} strokeWidth="5.5" className={lit ? 'fars-ssl-segment' : undefined} style={{ '--i': index } as CSSProperties} />
        })}
      </svg>
      <div className="fars-ssl-ring-value"><strong dir="ltr">{days ?? '—'}</strong><span>{fa ? 'روز باقی‌مانده' : 'days left'}</span></div>
    </div>
  )
}

function CertificateSummary({ certificate, failed, inputValid, fa }: {
  certificate?: PanelCertificate | null
  failed: boolean
  inputValid: boolean
  fa?: boolean
}) {
  const valid = certificate?.active === true
  const days = certificate ? Math.max(0, Math.ceil((Date.parse(certificate.expiresAt) - Date.now()) / 86_400_000)) : 0
  const lifetime = certificate ? Date.parse(certificate.expiresAt) - Date.parse(certificate.startsAt) : 0
  const fraction = valid && lifetime > 0 ? Math.max(0, Math.min(1, (Date.parse(certificate.expiresAt) - Date.now()) / lifetime)) : 0
  const steps = [
    { label: fa ? 'اعتبار فرم' : 'Validate', done: inputValid || valid },
    { label: fa ? 'صدور گواهی' : 'Issue', done: Boolean(certificate) },
    { label: fa ? 'فعال‌سازی' : 'Activate', done: valid },
  ]
  return (
    <>
      <div className="fars-ssl-summary">
        <CertificateRing days={certificate ? days : null} fraction={fraction} fa={fa} />
        <div className="fars-ssl-meta">
          <span className="fars-ssl-chip" data-active={valid || undefined}>{valid ? (fa ? 'فعال' : 'Active') : failed ? (fa ? 'وضعیت نامشخص' : 'Status unavailable') : certificate ? (fa ? 'نامعتبر' : 'Inactive') : (fa ? 'فعال نشده' : 'Not configured')}</span>
          {certificate?.domains[0] && <bdi dir="ltr" className="fars-ssl-domain">{certificate.domains[0]}</bdi>}
          {certificate && <span className="text-muted-foreground text-sm">{fa ? 'انقضا' : 'Expires'} <time dateTime={certificate.expiresAt}>{new Date(certificate.expiresAt).toLocaleDateString(fa ? 'fa-IR' : 'en', { dateStyle: 'medium' })}</time></span>}
          <span className="fars-ssl-scope-tag">{fa ? 'SSL کل پنل' : 'Whole-panel SSL'}</span>
        </div>
      </div>
      <ol className="fars-ssl-steps">
        {steps.map(({ label, done }, index) => <li className="fars-ssl-step" data-done={done || undefined} aria-current={index === steps.findIndex(step => !step.done) ? 'step' : undefined} key={label}><span className="fars-ssl-step-icon">{done ? '✓' : index + 1}</span>{label}</li>)}
      </ol>
    </>
  )
}

const releaseLayoutStyles = `
  .fars-updates { width: min(100%,58rem); margin-inline: auto; }
  .fars-updates-heading { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: .75rem; }
  .fars-updates-heading > div { display: grid; gap: .25rem; }
  .fars-updates-heading button { border: 1px solid hsl(var(--border)); border-radius: .75rem; padding: .55rem .8rem; }
  .fars-updates-heading button:hover { border-color: hsl(var(--primary)); }
  .fars-updates-note { padding: .7rem .85rem; border: 1px solid #347ac67a; background: #347ac619; border-radius: .8rem; font-size: .85rem; }
  .fars-updates-summary {
    display: flex; align-items: center; gap: clamp(.8rem,4vw,2rem); padding: clamp(1rem,4vw,2rem);
    border: 1px solid color-mix(in srgb,hsl(var(--primary)) 42%,hsl(var(--border)));
    border-radius: 1.15rem; background: radial-gradient(ellipse at 9% 55%,#397ff128,transparent 58%),
      radial-gradient(ellipse at 92% 10%,#734de82b,transparent 55%),hsl(var(--background));
  }
  .fars-updates-emblem {
    display: grid; place-items: center; flex: none; width: clamp(4.5rem,15vw,8rem); aspect-ratio: 1;
    border-radius: 50%; border: 1px dashed #659eec; background: #4a75d218;
  }
  .fars-updates-emblem span {
    display: grid; place-items: center; width: 65%; aspect-ratio: 1; border-radius: 27%;
    background: linear-gradient(135deg,#317bee,#6954e7); color: #fff; font-size: clamp(1.75rem,5vw,3rem);
    box-shadow: 0 0 1.25rem #497fe27d;
  }
  .fars-updates-version { display: grid; gap: .25rem; min-width: 0; }
  .fars-updates-version strong { font-size: clamp(2rem,7vw,3.8rem); line-height: 1; }
  .fars-updates-track { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: .5rem; }
  .fars-updates-track bdi { border: 1px solid hsl(var(--primary)); border-radius: 99px; padding: .28rem .65rem; font-size: .8rem; }
  .fars-updates-track bdi:nth-of-type(2) { background: #3579dd32; box-shadow: 0 0 .75rem #3579dd4c; }
  .fars-updates-track bdi:first-child { border-color: #b88626; }
  .fars-updates-track bdi[data-missing] { border-style: dashed; opacity: .65; }
  .fars-updates-actions { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: .75rem; }
  .fars-updates-actions button:first-child {
    grid-column: 1 / -1; color: white; background: linear-gradient(110deg,#225edb,#7138da); min-height: 4.25rem;
    box-shadow: 0 .5rem 1.25rem #4940cc50;
  }
  .fars-updates-actions button[data-mark='↓'] { border-color: #b88626; background: #bb8b271b; }
  .fars-updates-actions button:disabled:not(:first-child) { border-style: dashed; }
  .fars-updates-warning { border: 1px solid #b886267d; background: #b886261a; padding: .7rem .85rem; border-radius: .8rem; font-size: .85rem; }
  @media (max-width: 380px) { .fars-updates-actions button:not(:first-child) { grid-template-columns: 1fr; } }
`

const referenceLayoutStyles = `
  .fars-management-page { padding: clamp(.55rem,2.2vw,2rem); }
  .fars-ssl-panel, .fars-updates {
    width: min(100%, 58rem); margin-inline: auto; border-radius: clamp(1.05rem,3vw,2.2rem);
    border-color: color-mix(in srgb,hsl(var(--primary)) 28%,hsl(var(--border)));
  }
  :is(.fars-ssl-panel,.fars-updates) > .fars-management-content {
    display: grid; gap: clamp(.7rem,2.5vw,1.5rem); padding: clamp(.75rem,3vw,1.9rem);
  }
  .fars-updates > .fars-updates-heading {
    display: grid; grid-template-columns: minmax(0,1fr) max-content; align-items: start;
    gap: .55rem; padding: clamp(.75rem,3vw,1.9rem); padding-bottom: 0;
  }
  .fars-updates-heading button { white-space: nowrap; font-size: clamp(.72rem,2vw,1rem); }
  .fars-ssl-summary, .fars-updates-summary { border-radius: clamp(.9rem,3vw,2rem); }
  .fars-management-action-mark svg, .fars-updates-emblem svg { width: 58%; height: 58%; }
  .fars-ssl-ring::after { opacity: .8; }
  .fars-ssl-ring-value span { color: hsl(var(--muted-foreground)); white-space: nowrap; }
  .fars-ssl-fields input, .fars-ssl-fields select { padding: .65rem .75rem; border-radius: .75rem; }
  .fars-ssl-fields label { color: hsl(var(--muted-foreground)); }
  .fars-ssl-fields input, .fars-ssl-fields select { color: hsl(var(--foreground)); }
  .fars-ssl-actions button:first-child, .fars-updates-actions button:first-child {
    display: flex; justify-content: center; gap: .55rem; text-align: center;
    border-radius: clamp(.8rem,2vw,1.55rem);
  }
  .fars-ssl-actions button:first-child .fars-management-action-mark,
  .fars-updates-actions button:first-child .fars-management-action-mark,
  .fars-ssl-log .fars-management-action-mark { background: transparent; border: 0; color: inherit; }
  .fars-ssl-actions button:not(:first-child) { border-radius: clamp(.8rem,2vw,1.55rem); }
  .fars-updates-emblem { position: relative; }
  .fars-updates-emblem::before {
    content: ''; position: absolute; inset: .28rem; border-radius: 50%;
    border: 1px solid transparent; border-inline-end-color: #9ac5ff; border-block-start-color: #9ac5ff;
    transform: rotate(25deg);
  }
  .fars-updates-version strong { text-align: start; unicode-bidi: isolate; }
  .fars-updates-track bdi[data-missing] { min-width: 4.5rem; text-align: center; }
  .fars-updates-track [aria-hidden] { color: hsl(var(--primary)); }
  .fars-updates-actions button[data-mark='↓'] .fars-management-action-mark { color: #eab547; }
  .fars-ssl-log .fars-management-action {
    display: flex; min-height: 2rem; padding: .15rem 0; border: 0; box-shadow: none; background: transparent;
    color: hsl(var(--muted-foreground)); width: fit-content; gap: .4rem;
  }
  .fars-ssl-log .fars-management-action:focus-visible { outline-offset: 3px; }
  .fars-ssl-log .fars-management-action-mark { width: 1.65rem; height: 1.65rem; color: #62a8ed; }
  .fars-ssl-log pre { margin: 0; }
  @media (max-width: 359px) { .fars-updates-heading { grid-template-columns: 1fr !important; } }
`

const suppliedUpdatesStyles = `
  .fars-updates {
    --updates-line: #1d2c4d; --updates-line-2: #22345c; --updates-text: #eef3fc;
    --updates-muted: #8ea2c4; --updates-blue: #60a5fa;
    width: min(100%, 420px); padding: 14px; gap: 0;
    border: 1px solid var(--updates-line); border-radius: 18px; color: var(--updates-text);
    background: linear-gradient(165deg,#101c38,#090f1f);
  }
  .fars-updates > .fars-updates-heading { padding: 0; gap: 8px; margin-bottom: 10px; }
  .fars-updates > .fars-management-content, .fars-updates-body { display: grid; padding: 0; gap: 10px; }
  .fars-updates-title { font-size: 19px; line-height: 1.2; font-weight: 700; }
  .fars-updates-description, .fars-updates-version .text-muted-foreground { color: var(--updates-muted); font-size: 13px; }
  .fars-updates-heading > .fars-updates-refresh {
    display: flex; align-items: center; gap: 6px; padding: 7px 10px; border-radius: 10px;
    background: #0f1a34; border: 1px solid var(--updates-line-2); color: #c6d4ee; font-size: 12px;
  }
  .fars-updates-refresh svg { width: 14px; height: 14px; color: #6cb0ff; flex: none; }
  .fars-updates .fars-updates-note {
    display: flex; gap: 8px; border-color: #60a5fa4d; background: #3b82f61a;
    border-radius: 10px; padding: 8px 10px; color: #b8cdf0; font-size: 12px;
  }
  .fars-updates .fars-updates-summary {
    gap: 16px; padding: 16px; border-radius: 16px; border-color: #1f3260;
    background: radial-gradient(70% 130% at 10% 50%,#3b82f64d,transparent 65%),
                radial-gradient(60% 100% at 100% 0%,#8b5cf640,transparent 60%),#0b1429;
  }
  .fars-updates .fars-updates-emblem { width: 84px; border: 0; background: none; }
  .fars-updates .fars-updates-emblem::before {
    inset: 0; border: 2px dashed #60a5fa99; animation: fars-update-spin 8s linear infinite;
  }
  .fars-updates .fars-updates-emblem::after {
    content: ''; position: absolute; inset: 8px; border-radius: 50%; border: 2px solid transparent;
    border-top-color: #93c5fd; border-right-color: #93c5fd; animation: fars-update-spin 2.4s linear infinite;
  }
  .fars-updates .fars-updates-emblem span { width: 52px; border-radius: 16px; }
  .fars-updates .fars-updates-emblem svg { width: 26px; height: 26px; }
  .fars-updates .fars-updates-version strong { font-size: 32px; line-height: 1.15; }
  .fars-updates .fars-updates-track { gap: 8px; }
  .fars-updates .fars-updates-track bdi {
    padding: 5px 11px; border-color: #2a3f6e; background: #0d1730; color: var(--updates-muted); font-size: 12px;
  }
  .fars-updates .fars-updates-track bdi:first-child { border-color: #fbbf2480; color: #fcd34d; }
  .fars-updates .fars-updates-track bdi:nth-of-type(2) { border-color: var(--updates-blue); color: white; background: #3b82f640; }
  .fars-updates .fars-updates-actions { gap: 8px; }
  .fars-updates .fars-updates-actions button:first-child {
    position: relative; overflow: hidden; min-height: 56px; padding: 8px 12px; border-radius: 14px;
    background: linear-gradient(135deg,#2563eb,#7c3aed); box-shadow: 0 8px 22px #4f46e580,inset 0 1px #ffffff4d;
    font-size: 15px; line-height: 1.2; text-align: start;
  }
  .fars-updates .fars-updates-actions button:first-child:not(:disabled)::after {
    content: ''; position: absolute; inset: -20% auto -20% 0; width: 30%;
    background: linear-gradient(100deg,transparent,#ffffff80,transparent); pointer-events: none;
    animation: fars-update-shine 3.4s ease-in-out infinite;
  }
  .fars-updates .fars-updates-actions button:not(:first-child) {
    display: flex; justify-content: flex-start; align-items: center; gap: 9px; min-height: 54px;
    padding: 10px 11px; border-radius: 13px; font-size: 12.5px; line-height: 1.3;
  }
  .fars-updates .fars-updates-actions button[data-mark='↓'] { color: #fcd34d; background: #fbbf2417; border-color: #fbbf2466; }
  .fars-updates .fars-updates-actions button[data-mark='↑']:disabled { color: #64769b; border-color: #2a3f6e; opacity: 1; background: transparent; }
  .fars-updates .fars-updates-actions .fars-management-action-mark {
    border: 0; background: transparent; color: inherit; box-shadow: none; width: 20px; height: 20px; flex: none;
  }
  .fars-updates .fars-updates-actions .fars-management-action-mark svg { width: 100%; height: 100%; }
  .fars-updates .fars-management-install-caption { font-size: 11.5px; }
  .fars-updates .fars-updates-warning {
    display: flex; gap: 8px; padding: 8px 10px; border-radius: 10px; font-size: 12px; line-height: 1.5;
    color: #fcd9a0; background: #fbbf2414; border-color: #fbbf2440;
  }
  .fars-updates .fars-ssl-log { border-radius: 12px; background: #050a16; border-color: #1b2a4a; padding: 10px 12px; color: #9db0d0; }
  .fars-updates .fars-ssl-log button, .fars-updates .fars-ssl-log pre { font-size: 12px; }
  @keyframes fars-update-spin { to { transform: rotate(360deg); } }
  @keyframes fars-update-shine {
    0% { transform: translateX(-160%) skewX(-20deg); }
    45%, 100% { transform: translateX(430%) skewX(-20deg); }
  }
  @media (prefers-reduced-motion: reduce) {
    .fars-updates .fars-updates-emblem::before, .fars-updates .fars-updates-emblem::after,
    .fars-updates .fars-updates-actions button:first-child:not(:disabled)::after { animation: none; }
  }
`

function ServerManagement({ tool, canRun, onRun, jobOutput }: {
  tool: 'certificates' | 'releases'
  jobOutput: string
  canRun: boolean
  onRun: (command: string) => void
}) {
  const { t, i18n } = useTranslation()
  const fa = i18n.resolvedLanguage?.startsWith('fa')
  const [domain, setDomain] = useState('')
  const [email, setEmail] = useState('')
  const [adminId, setAdminId] = useState('')
  const status = useQuery({
    queryKey: ['panel-certificate'],
    queryFn: ({ signal }) => fetcher<{ certificate: PanelCertificate | null; unreadable?: boolean }>('/api/system/terminal/certificate', { signal }),
    enabled: tool === 'certificates',
    refetchInterval: 30_000,
    retry: false,
  })
  const admins = useQuery({
    queryKey: ['certificate-admins'],
    queryFn: ({ signal }) => fetcher<{ admins: { id: number; username: string }[] }>('/api/admins/simple?all=true', { signal }),
    enabled: tool === 'certificates' && canRun,
  })
  const selectedAdmin = admins.data?.admins.find(admin => String(admin.id) === adminId)
  const releases = useQuery({ queryKey: ['panel-release-tags'], queryFn: ({ signal }) => loadPanelReleaseTags(signal), enabled: tool === 'releases', staleTime: 60_000, retry: false })
  const installed = useQuery({
    queryKey: ['panel-installed-version'],
    queryFn: ({ signal }) => fetcher<{ version: string }>('/api/system/resources', { signal }),
    enabled: tool === 'releases',
    staleTime: 30_000,
    retry: false,
  })
  const version = installed.data?.version?.trim().replace(/^v/, '')
  const releaseTags = releases.data ?? []
  const installedTag = releaseTags.find(tag => tag.replace(/^v/, '') === version)
  const newer = version && releaseTags.find(tag => tag.replace(/^v/, '').localeCompare(version, 'en', { numeric: true }) > 0)
  const older = version && releaseTags.find(tag => tag.replace(/^v/, '').localeCompare(version, 'en', { numeric: true }) < 0)

  const name = domain.trim().toLowerCase()
  const validDomain = name.length <= 253 && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(name)
  const contact = email.trim()
  const validEmail = /^[A-Za-z0-9.+_-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(contact) && contact.length <= 254
  const fullPanel = !adminId
  const queue = (action: string, value: string) => {
    const changesPanel = action === 'issue-panel' || action === 'apply'
    const message = changesPanel
      ? (fa ? `گواهی ${value} روی کل پنل اعمال شود؟ اتصال ممکن است موقتاً قطع شود.` : `Apply the certificate for ${value} to the whole panel? The connection may briefly drop.`)
      : action === 'reinstall'
        ? (fa ? `پس از گرفتن بکاپ، نسخهٔ ${value} دوباره نصب شود؟ پنل ممکن است موقتاً قطع شود.` : `Back up and reinstall version ${value}? The panel may briefly disconnect.`)
        : (fa ? `عملیات «${action}» برای ${value} اجرا شود؟` : `Run ${action} for ${value}?`)
    if (canRun && (fullPanel || selectedAdmin) && window.confirm(message)) {
      const args = action === 'issue' ? ` ${contact} ${selectedAdmin?.id}` : action === 'issue-panel' ? ` ${contact}` : ''
      onRun(`fars-panel web-job ${action} ${value}${args}`)
    }
  }

  return (
    <Card className={tool === 'certificates' ? 'fars-ssl-panel' : 'fars-updates'}>
      <style>{managementCardStyles}{sslLayoutStyles}{tool === 'releases' && releaseLayoutStyles}{referenceLayoutStyles}{tool === 'releases' ? suppliedUpdatesStyles : suppliedSslStyles}</style>
      {tool === 'releases' ? (
        <CardHeader className="fars-updates-heading">
          <div>
            <CardTitle className="fars-updates-title">{fa ? 'آپدیت پنل' : 'Panel updates'}</CardTitle>
            <CardDescription className="fars-updates-description">{fa ? 'نتیجهٔ عملیات از بخش گزارش قابل مشاهده است.' : 'Use the job log to follow progress and view the result.'}</CardDescription>
          </div>
          <button type="button" className="fars-updates-refresh" onClick={() => { void installed.refetch(); void releases.refetch() }}><ServerToolIcon mark="↻" />{fa ? 'بازخوانی نسخه‌ها' : 'Refresh releases'}</button>
        </CardHeader>
      ) : <h1 className="sr-only">{t('serverTerminal.certificates')}</h1>}
      <CardContent className="fars-management-content">
        {tool === 'releases' && !canRun && <p className="fars-updates-note" role="status"><span aria-hidden="true">ⓘ</span>{fa ? 'ترمینال مالک باید از طریق HTTPS در دسترس باشد.' : 'The owner terminal must be available over HTTPS.'}</p>}
        {tool === 'certificates' ? (
          <>
            <CertificateSummary certificate={status.data?.certificate} failed={status.isError || status.isPending || status.data?.unreadable === true} inputValid={validDomain && validEmail} fa={fa} />
            {!canRun && <p className="fars-updates-note" role="status">{fa ? 'ترمینال مالک باید از طریق HTTPS در دسترس باشد.' : 'The owner terminal must be available over HTTPS.'}</p>}
            <div className="fars-ssl-fields">
              <label className="grid gap-1 text-sm">
                {fa ? 'دامنه' : 'Domain'}
                <input className="bg-background rounded-md border p-2" dir="ltr" inputMode="url" autoComplete="off" placeholder="panel.example.com" value={domain} onChange={event => setDomain(event.target.value)} />
              </label>
              <label className="grid gap-1 text-sm">
                {fa ? 'ایمیل صدور گواهی' : 'Certificate contact email'}
                <input className="bg-background rounded-md border p-2" dir="ltr" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={event => setEmail(event.target.value)} />
              </label>
            <label className="grid gap-1 text-sm">
              {fa ? 'کاربرد گواهی' : 'Certificate scope'}
              <select className="bg-background rounded-md border p-2" value={adminId} onChange={event => setAdminId(event.target.value)}>
                <option value="">{fa ? 'SSL کل پنل' : 'Whole-panel SSL'}</option>
                {admins.data?.admins.map(admin => <option key={admin.id} value={admin.id}>{admin.username}</option>)}
              </select>
            </label>
            </div>
            {admins.isError && <p role="alert">{fa ? 'دریافت فهرست ادمین‌ها ناموفق بود.' : 'Could not load administrators.'}</p>}
            {selectedAdmin && <p className="text-muted-foreground text-sm">{fa ? 'برای این ادمین یک دامنهٔ جدا وارد کنید. گواهی برای استفاده در TLS اینباند آماده می‌شود.' : 'Use a separate domain for this administrator. The certificate will be available for inbound TLS.'}</p>}
            <p className="text-muted-foreground text-sm">{fa ? 'برای اعتبارسنجی دامنه، پورت TCP ۸۰ باید در دسترس باشد.' : 'Domain validation uses public TCP port 80.'}</p>
            <div className="fars-ssl-actions">
              <ManagementAction mark="shield" primary disabled={!canRun || !validDomain || !validEmail || (!fullPanel && !selectedAdmin)} onClick={() => queue(fullPanel ? 'issue-panel' : 'issue', name)}>
                {fullPanel ? (fa ? 'صدور و فعال‌سازی SSL کل پنل' : 'Issue and activate whole-panel SSL') : (fa ? 'صدور گواهی برای ادمین' : 'Issue administrator certificate')}
              </ManagementAction>
              {fullPanel && <ManagementAction mark="✓" disabled={!canRun || !validDomain} onClick={() => queue('apply', name)}>{fa ? 'اعمال گواهی موجود روی کل پنل' : 'Apply an existing certificate to the whole panel'}</ManagementAction>}
              <ManagementAction mark="↻" disabled={!canRun || !validDomain} onClick={() => queue('renew', name)}>{fa ? 'تمدید گواهی' : 'Renew certificate'}</ManagementAction>
              <ManagementAction mark="⇥" disabled={!canRun || !validDomain} onClick={() => queue('publish', name)}>{fa ? 'آماده‌سازی برای اینباند' : 'Make available to inbounds'}</ManagementAction>
              <ManagementAction mark="≡" disabled={!canRun} onClick={() => onRun('fars-panel ssl-status')}>{t('serverTerminal.showCertificates')}</ManagementAction>
            </div>
          </>
        ) : (
          <div className="fars-updates-body">
            {releases.isError && <p role="alert">{fa ? 'دریافت نسخه‌ها از گیت‌هاب ناموفق بود.' : 'Could not load GitHub releases.'}</p>}
            <section className="fars-updates-summary">
              <div className="fars-updates-emblem" aria-hidden="true"><span><ServerToolIcon mark="cube" /></span></div>
              <div className="fars-updates-version">
                <span className="text-muted-foreground text-sm">{fa ? 'نسخهٔ فعلی' : 'Installed version'}</span>
                <strong dir="ltr">{version || '—'}</strong>
                <span className="text-muted-foreground text-sm">{fa ? 'همین نسخه را با فایل‌های انتشار دوباره نصب کنید.' : 'Update this version again with its release files.'}</span>
              </div>
            </section>
            <div className="fars-updates-track" aria-label={fa ? 'نسخه‌ها' : 'Release versions'}>
              <bdi dir="ltr" data-missing={!older || undefined}>{older || '—'}</bdi>
              <span aria-hidden="true">◂</span>
              <bdi dir="ltr">{version || '—'} <span aria-hidden="true">⟳</span></bdi>
              <span aria-hidden="true">▸</span>
              <bdi dir="ltr" data-missing={!newer || undefined}>{newer || (fa ? 'جدیدترین —' : 'latest —')}</bdi>
            </div>
            <div className="fars-updates-actions">
              <ManagementAction mark="↻" primary disabled={!canRun || !installedTag} onClick={() => { if (installedTag) queue('reinstall', installedTag) }}>
                <span className="fars-management-install-label">
                  <span>{fa ? `آپدیت مجدد ${version || ''}` : `Update ${version || 'installed version'} again`}</span>
                  <span className="fars-management-install-caption">{installedTag ? (fa ? 'نصب مجدد همین نسخه' : 'Reinstall this version') : (fa ? 'بستهٔ نصب مجدد در دسترس نیست' : 'Reinstall package unavailable')}</span>
                </span>
              </ManagementAction>
              <ManagementAction mark="↓" disabled={!canRun || !older} onClick={() => { if (older) queue('update', older) }}>
                <span className="fars-management-install-label"><span>{t('serverTerminal.previousRelease')}</span><bdi dir="ltr">{older || (fa ? 'در دسترس نیست' : 'Unavailable')}</bdi></span>
              </ManagementAction>
              <ManagementAction mark="↑" disabled={!canRun || !newer} onClick={() => { if (newer) queue('update', newer) }}>
                <span className="fars-management-install-label"><span>{t('serverTerminal.latestRelease')}</span><bdi dir="ltr">{newer || (fa ? 'در دسترس نیست' : 'Unavailable')}</bdi></span>
              </ManagementAction>
            </div>
            <p className="fars-updates-warning"><span aria-hidden="true">⚠</span>{fa ? 'بازگشت به نسخهٔ قبلی ممکن است پس از ارتقای دیتابیس امکان‌پذیر نباشد. قبل از بازگشت بکاپ بگیرید.' : 'Going back can fail after a database upgrade. Back up the database first.'}</p>
          </div>
        )}
        <div className="fars-ssl-log">
          <ManagementAction mark="log" disabled={!canRun} onClick={() => onRun('journalctl --no-pager -n 80 -u fars-panel-web-maintenance.service')}>
            {fa ? 'گزارش آخرین عملیات' : 'View job log'}
          </ManagementAction>
          {jobOutput && <pre dir="ltr" aria-live="polite" className="text-sm">{jobOutput}</pre>}
        </div>
      </CardContent>
    </Card>
  )
}
