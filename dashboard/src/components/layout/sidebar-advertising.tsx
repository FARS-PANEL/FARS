import { useAdvertising } from '@/hooks/use-advertising'
import { Send } from 'lucide-react'

const framePolicy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">`

export function AdvertisingFrame({ title, html }: { title: string; html: string }) {
  return (
    <iframe
      title={title}
      aria-hidden="true"
      tabIndex={-1}
      sandbox=""
      srcDoc={`<!doctype html><html lang="fa" dir="rtl"><head>${framePolicy}</head><body>${html}</body></html>`}
      className="pointer-events-none absolute inset-0 size-full border-0"
    />
  )
}

export function SidebarAdvertising() {
  const ad = useAdvertising()
  if (!ad) return null
  const { title, message, url } = ad

  return (
    <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${title}، ${message}`} dir="rtl" lang="fa" className="drawer-ad">
      <Send size={17} aria-hidden="true" />
      <span>
        <b>{title}</b>
        <small>{message}</small>
      </span>
    </a>
  )
}
