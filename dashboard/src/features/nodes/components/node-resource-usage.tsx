import { useTranslation } from 'react-i18next'
import type { NodeRealtimeStats } from '@/service/api'
import { formatBytes } from '@/utils/formatByte'

export default function NodeResourceUsage({ stats }: { stats?: NodeRealtimeStats | null }) {
  const { t, i18n } = useTranslation()
  const formatPercent = new Intl.NumberFormat(i18n.resolvedLanguage, { style: 'percent', maximumFractionDigits: 1 })
  const percent = (value: number) => Number.isFinite(value) ? formatPercent.format(Math.min(100, Math.max(0, value)) / 100) : '—'
  const hasMemory = !!stats && Number.isFinite(stats.mem_used) && stats.mem_used >= 0 && stats.mem_total > 0

  return (
    <dl className="fp-resources text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums">
      <div className="flex items-center gap-1">
        <dt><Meter percent={stats?.cpu_usage} />{t('nodes.resources.cpu')}</dt>
        <dd className="text-foreground">{stats ? percent(stats.cpu_usage) : '—'}</dd>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <dt><Meter percent={hasMemory ? stats.mem_used * 100 / stats.mem_total : undefined}/>{t('nodes.resources.ram')}</dt>
        <dd className="text-foreground">
          {hasMemory ? (
            <span dir="ltr">
              {formatBytes(stats.mem_used, 1)} / {formatBytes(stats.mem_total, 1)} ({percent(stats.mem_used * 100 / stats.mem_total)})
            </span>
          ) : '—'}
        </dd>
      </div>
    </dl>
  )
}

function Meter({percent}:{percent?:number}){
 const value=typeof percent==='number' && Number.isFinite(percent) ? Math.min(100,Math.max(0,percent)):0
 return <svg aria-hidden width="28" height="28" viewBox="0 0 28 28" fill="none" strokeWidth="3" strokeLinecap="round">
 <circle cx="14" cy="14" r="11" stroke="var(--fp-track)" />
 {value>0 && <circle cx="14" cy="14" r="11" transform="rotate(-90 14 14)" pathLength="100" strokeDasharray={`${value} 100`} stroke={value>85?'#fb7185':value>65?'#f59e0b':'var(--fp-tone)'}/>}
 </svg>
}
