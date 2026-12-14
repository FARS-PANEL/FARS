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
  const { t } = useTranslation()
  const { admin } = useAdmin()
  const allowed = canAccessServerTool(admin, 'terminal')
  const [params] = useSearchParams()
  const tool = params.get('tool')
  const management = tool === 'certificates' || tool === 'releases'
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
    const terminal = new Xterm({ disableStdin: management, cursorBlink: !management, fontSize: 14, scrollback: 1000, theme: { background: '#101318', foreground: '#e8eef5' } })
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
      if (rootOperation && !commandSent) {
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
    <div className="space-y-4 p-4 sm:p-6">
      {management ? (
        <>
          <ServerManagement key={tool} tool={tool} jobOutput={output || (rootOperation ? t(`serverTerminal.${state}`) : '')}
            canRun={enabled && data?.root === true} onRun={command => {
            setOutput('')
            setOperation({ command, tool })
            setRequested(true)
          }} />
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
                    setOperation(undefined)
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

function ManagementAction({ mark, primary, disabled, onClick, children }: {
  mark: string
  primary?: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button type="button" className="fars-management-action" data-mark={mark} data-primary={primary || undefined} disabled={disabled} onClick={onClick}>
      <span className="fars-management-action-mark" aria-hidden="true">{mark}</span>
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

function CertificateSummary({ certificate, failed, inputValid, fa }: {
  certificate?: PanelCertificate | null
  failed: boolean
  inputValid: boolean
  fa?: boolean
}) {
  const valid = certificate?.active === true
  const days = certificate ? Math.max(0, Math.ceil((Date.parse(certificate.expiresAt) - Date.now()) / 86_400_000)) : 0
  const lifetime = certificate ? Date.parse(certificate.expiresAt) - Date.parse(certificate.startsAt) : 0
  const degrees = valid && lifetime > 0 ? Math.max(4, Math.min(264, (Date.parse(certificate.expiresAt) - Date.now()) / lifetime * 264)) : 0
  const steps = [
    { label: fa ? 'اعتبار فرم' : 'Validate', done: inputValid },
    { label: fa ? 'صدور گواهی' : 'Issue', done: Boolean(certificate) },
    { label: fa ? 'فعال‌سازی' : 'Activate', done: valid },
  ]
  return (
    <>
      <div className="fars-ssl-summary">
        <div className="fars-ssl-ring" style={{ '--remaining': `${degrees}deg` } as CSSProperties}>
          <div className="fars-ssl-ring-value"><strong dir="ltr">{certificate ? days : '—'}</strong><span>{fa ? 'روز باقی‌مانده' : 'days left'}</span></div>
        </div>
        <div className="fars-ssl-meta">
          <span className="fars-ssl-chip" data-active={valid || undefined}>{valid ? (fa ? 'فعال' : 'Active') : failed ? (fa ? 'وضعیت نامشخص' : 'Status unavailable') : certificate ? (fa ? 'نامعتبر' : 'Inactive') : (fa ? 'فعال نشده' : 'Not configured')}</span>
          {certificate?.domains[0] && <bdi dir="ltr" className="fars-ssl-domain">{certificate.domains[0]}</bdi>}
          {certificate && <span className="text-muted-foreground text-sm">{fa ? 'انقضا' : 'Expires'} <time dateTime={certificate.expiresAt}>{new Date(certificate.expiresAt).toLocaleDateString(fa ? 'fa-IR' : 'en', { dateStyle: 'medium' })}</time></span>}
          <span className="text-muted-foreground text-sm">{fa ? 'SSL کل پنل' : 'Whole-panel SSL'}</span>
        </div>
      </div>
      <ol className="fars-ssl-steps">
        {steps.map(({ label, done }, index) => <li className="fars-ssl-step" data-done={done || undefined} key={label}><span className="fars-ssl-step-icon">{done ? '✓' : index + 1}</span>{label}</li>)}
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
      <style>{managementCardStyles}{sslLayoutStyles}{tool === 'releases' && releaseLayoutStyles}</style>
      <CardHeader className={tool === 'releases' ? 'fars-updates-heading' : undefined}>
        <div>
          <CardTitle>{tool === 'certificates' ? t('serverTerminal.certificates') : fa ? 'آپدیت پنل' : 'Panel updates'}</CardTitle>
          <CardDescription>{fa ? 'نتیجهٔ عملیات از بخش گزارش قابل مشاهده است.' : 'Use the job log to follow progress and view the result.'}</CardDescription>
        </div>
        {tool === 'releases' && <button type="button" onClick={() => { void installed.refetch(); void releases.refetch() }}><span aria-hidden="true">↻ </span>{fa ? 'بازخوانی نسخه‌ها' : 'Refresh releases'}</button>}
      </CardHeader>
      <CardContent className="space-y-3">
        {!canRun && <p className="fars-updates-note" role="status">{fa ? 'ترمینال مالک باید از طریق HTTPS در دسترس باشد.' : 'The owner terminal must be available over HTTPS.'}</p>}
        {tool === 'certificates' ? (
          <>
            <CertificateSummary certificate={status.data?.certificate} failed={status.isError || status.isPending || status.data?.unreadable === true} inputValid={validDomain && validEmail} fa={fa} />
            <div className="fars-ssl-fields">
              <label className="grid gap-1 text-sm">
                {fa ? 'دامنه' : 'Domain'}
                <input className="bg-background rounded-md border p-2" dir="ltr" value={domain} onChange={event => setDomain(event.target.value)} />
              </label>
              <label className="grid gap-1 text-sm">
                {fa ? 'ایمیل صدور گواهی' : 'Certificate contact email'}
                <input className="bg-background rounded-md border p-2" dir="ltr" type="email" value={email} onChange={event => setEmail(event.target.value)} />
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
              <ManagementAction mark="◇" primary disabled={!canRun || !validDomain || !validEmail || (!fullPanel && !selectedAdmin)} onClick={() => queue(fullPanel ? 'issue-panel' : 'issue', name)}>
                {fullPanel ? (fa ? 'صدور و فعال‌سازی SSL کل پنل' : 'Issue and activate whole-panel SSL') : (fa ? 'صدور گواهی برای ادمین' : 'Issue administrator certificate')}
              </ManagementAction>
              {fullPanel && <ManagementAction mark="✓" disabled={!canRun || !validDomain} onClick={() => queue('apply', name)}>{fa ? 'اعمال گواهی موجود روی کل پنل' : 'Apply an existing certificate to the whole panel'}</ManagementAction>}
              <ManagementAction mark="↻" disabled={!canRun || !validDomain} onClick={() => queue('renew', name)}>{fa ? 'تمدید گواهی' : 'Renew certificate'}</ManagementAction>
              <ManagementAction mark="⇥" disabled={!canRun || !validDomain} onClick={() => queue('publish', name)}>{fa ? 'آماده‌سازی برای اینباند' : 'Make available to inbounds'}</ManagementAction>
              <ManagementAction mark="≡" disabled={!canRun} onClick={() => onRun('fars-panel ssl-status')}>{t('serverTerminal.showCertificates')}</ManagementAction>
            </div>
          </>
        ) : (
          <div className="grid gap-3">
            {releases.isError && <p role="alert">{fa ? 'دریافت نسخه‌ها از گیت‌هاب ناموفق بود.' : 'Could not load GitHub releases.'}</p>}
            <section className="fars-updates-summary">
              <div className="fars-updates-emblem" aria-hidden="true"><span>◇</span></div>
              <div className="fars-updates-version">
                <span className="text-muted-foreground text-sm">{fa ? 'نسخهٔ فعلی' : 'Installed version'}</span>
                <strong dir="ltr">{version || '—'}</strong>
                <span className="text-muted-foreground text-sm">{fa ? 'همین نسخه را با فایل‌های انتشار دوباره نصب کنید.' : 'Update this version again with its release files.'}</span>
              </div>
            </section>
            <div className="fars-updates-track" aria-label={fa ? 'نسخه‌ها' : 'Release versions'}>
              <bdi dir="ltr" data-missing={!older || undefined}>{older || '—'}</bdi>
              <span aria-hidden="true">·</span>
              <bdi dir="ltr">{version || '—'}</bdi>
              <span aria-hidden="true">·</span>
              <bdi dir="ltr" data-missing={!newer || undefined}>{newer || '—'}</bdi>
            </div>
            <div className="fars-updates-actions">
              <ManagementAction mark="↻" primary disabled={!canRun || !installedTag} onClick={() => { if (installedTag) queue('reinstall', installedTag) }}>
                <span className="fars-management-install-label">
                  <span>{fa ? 'آپدیت مجدد نسخهٔ فعلی' : 'Update installed version again'} {version && <bdi dir="ltr">{version}</bdi>}</span>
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
            <p className="fars-updates-warning">{fa ? '⚠ بازگشت به نسخهٔ قبلی ممکن است پس از ارتقای دیتابیس امکان‌پذیر نباشد. قبل از بازگشت بکاپ بگیرید.' : '⚠ Going back can fail after a database upgrade. Back up the database first.'}</p>
          </div>
        )}
        <div className="fars-ssl-log">
          <ManagementAction mark="≡" disabled={!canRun} onClick={() => onRun('journalctl --no-pager -n 80 -u fars-panel-web-maintenance.service')}>
            {fa ? 'گزارش آخرین عملیات' : 'View job log'}
          </ManagementAction>
          {jobOutput && <pre dir="ltr" aria-live="polite" className="text-sm">{jobOutput}</pre>}
        </div>
      </CardContent>
    </Card>
  )
}
