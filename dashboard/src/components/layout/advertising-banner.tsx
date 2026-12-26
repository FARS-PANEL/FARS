import { AdvertisingFrame } from '@/components/layout/sidebar-advertising'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useAdvertising } from '@/hooks/use-advertising'
import { ArrowUpRight, Play } from 'lucide-react'

export function AdvertisingBanner() {
  const ad = useAdvertising()
  if (!ad) return null
  const { title, message, url, html } = ad

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button lang="fa" dir="rtl" type="button" variant="outline" size="sm" className="gap-1.5 rounded-full px-2.5">
          <Play className="size-3.5 fill-current" aria-hidden="true" />
          {title}
        </Button>
      </PopoverTrigger>
      <PopoverContent lang="fa" dir="rtl" aria-label={title} align="center" side="bottom" sideOffset={10} className="w-80 max-w-[calc(100vw-1.5rem)] p-2">
        <a
          href={url}
          aria-label={`${title}، ${message}`}
          target="_blank"
          rel="noopener noreferrer"
          className="group relative grid aspect-video place-items-center overflow-hidden rounded-md bg-linear-to-br from-slate-950 via-slate-800 to-blue-950 p-4 text-center text-white outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {html ? (
            <AdvertisingFrame title={title} html={html} />
          ) : (
            <>
              <ArrowUpRight className="absolute end-3 top-3 size-4 text-slate-300" aria-hidden="true" />
              <span className="flex flex-col items-center gap-2.5">
                <span className="grid size-11 place-items-center rounded-full border border-white/40 bg-white/15 transition-colors group-hover:bg-white/30">
                  <Play className="size-5 fill-current" aria-hidden="true" />
                </span>
                <span className="max-w-56 text-sm font-medium">{message}</span>
                <span className="text-xs text-slate-300">Telegram</span>
              </span>
            </>
          )}
        </a>
      </PopoverContent>
    </Popover>
  )
}
