import { useAdvertising } from '@/hooks/use-advertising'
import { Play } from 'lucide-react'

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
  const { title, message, url, html } = useAdvertising()

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${title}، ${message}`}
      dir="rtl"
      lang="fa"
      className="relative mx-3 block aspect-square shrink-0 overflow-hidden rounded-xl border border-sky-300/25 bg-blue-950 text-white focus-visible:outline-2 focus-visible:outline-sky-300"
    >
      {html ? (
        <AdvertisingFrame title={title} html={html} />
      ) : (
        <span className="grid size-full place-content-center justify-items-center gap-2 p-4 text-center">
          <Play className="size-6 fill-current" aria-hidden="true" />
          <span className="font-semibold">{title}</span>
          <span className="text-sm">{message}</span>
        </span>
      )}
    </a>
  )
}
