import './dashboard.css'
import { Skeleton } from '@/components/ui/skeleton'
import useDirDetection from '@/hooks/use-dir-detection'
import { cn } from '@/lib/utils'
import { SystemResourceStats, SystemUsersStats } from '@/service/api'
import { formatBytes } from '@/utils/formatByte'
import { formatDuration } from '@/utils/formatDuration'
import { Clock3, Cpu, Database, Download, HardDrive, MemoryStick, Upload, UserCheck, Users, Wifi } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent } from '@/components/ui/card'

const DashboardStatistics = ({ resourceData, usersData, systemOnly=false, speed=false }: { systemOnly?:boolean; speed?:boolean; resourceData: SystemResourceStats | undefined; usersData: SystemUsersStats | undefined }) => {
  const { t } = useTranslation()
  const dir = useDirDetection()

  // Show skeleton loader while data is being fetched
  if (!resourceData && !usersData) {
    return (
      <div className={cn('dashboard-summary grid h-full w-full gap-3 sm:gap-4 lg:gap-6', 'grid-cols-1 sm:grid-cols-2', dir === 'rtl' && 'lg:grid-flow-col-reverse')}>
        {[...Array(6)].map((_, i) => (
          <Card key={i} className={cn('h-full overflow-hidden border', (i === 4 || i === 5) && 'sm:col-span-2')}>
            <CardContent className="flex h-full flex-col justify-between p-4 sm:p-5 lg:p-6">
              <div className="mb-2 flex items-start justify-between sm:mb-3">
                <div className="flex items-center gap-2 sm:gap-3">
                  <Skeleton className="h-7 w-7 rounded-lg sm:h-9 sm:w-9" />
                  <Skeleton className="h-4 w-24 sm:h-5" />
                </div>
              </div>
              {i === 5 ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
                  {[...Array(3)].map((_, metricIndex) => (
                    <div key={metricIndex} className="bg-background/60 rounded-lg border p-3 sm:p-4">
                      <Skeleton className="mb-2 h-4 w-24 sm:h-5 sm:w-28" />
                      <Skeleton className="h-8 w-20 sm:h-10 sm:w-24" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-end justify-between gap-2">
                  <Skeleton className="h-8 w-20 sm:h-10 sm:w-32 lg:h-12 lg:w-40" />
                  <Skeleton className="h-6 w-16 sm:h-7 sm:w-20" />
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  const getIncomingBandwidth = () => {
    if (!usersData) return 0
    return Number(usersData.incoming_bandwidth) || 0
  }

  const getOutgoingBandwidth = () => {
    if (!usersData) return 0
    return Number(usersData.outgoing_bandwidth) || 0
  }

  const getMemoryUsage = () => {
    if (!resourceData) return { used: 0, total: 0, percentage: 0 }

    const memUsed = Number(resourceData.mem_used) || 0
    const memTotal = Number(resourceData.mem_total) || 0
    const percentage = memTotal > 0 ? (memUsed / memTotal) * 100 : 0

    return { used: memUsed, total: memTotal, percentage }
  }

  const getDiskUsage = () => {
    if (!resourceData) return { used: 0, total: 0, percentage: 0 }

    const diskUsed = Number(resourceData.disk_used) || 0
    const diskTotal = Number(resourceData.disk_total) || 0
    const percentage = diskTotal > 0 ? (diskUsed / diskTotal) * 100 : 0

    return { used: diskUsed, total: diskTotal, percentage }
  }

  const getCpuInfo = () => {
    if (!resourceData) return { usage: 0, cores: 0 }

    let cpuUsage = Number(resourceData.cpu_usage) || 0
    const cpuCores = Number(resourceData.cpu_cores) || 0

    // CPU usage is already in percentage (0-100), no need to multiply
    // Just ensure it's within reasonable bounds
    cpuUsage = Math.min(Math.max(cpuUsage, 0), 100)

    return { usage: Math.round(cpuUsage * 10) / 10, cores: cpuCores } // Round to 1 decimal place
  }

  const memory = getMemoryUsage()
  const disk = getDiskUsage()
  const cpu = getCpuInfo()
  const memoryPercent = Math.min(Math.max(memory.percentage, 0), 100)
  const diskPercent = Math.min(Math.max(disk.percentage, 0), 100)
  const totalUsers = Number(usersData?.total_user) || 0
  const activeUsers = Number(usersData?.active_users) || 0
  const onlineUsers = Number(usersData?.online_users) || 0
  const activeUsersPercent = totalUsers > 0 ? Math.min(Math.max((activeUsers / totalUsers) * 100, 0), 100) : 0
  const onlineUsersPercent = activeUsers > 0 ? Math.min(Math.max((onlineUsers / activeUsers) * 100, 0), 100) : 0
  const uptime = resourceData ? formatDuration(resourceData.uptime_seconds, t) : null
  const down = getIncomingBandwidth(),
    up = getOutgoingBandwidth(),
    total = down + up
  const capacity = ({ used, total }: typeof memory) => {
    const [amount, unit] = formatBytes(total, 1, true, true)
    return formatBytes(used, 1, false, false, unit) + '/' + amount + ' ' + unit
  }
  const resources = [
    { icon: Cpu, label: t('statistics.cpuUsage'), text: cpu.cores ? cpu.cores + ' ' + t('statistics.cores') : '—', pct: cpu.usage },
    { icon: MemoryStick, label: t('statistics.ramUsage'), text: capacity(memory), pct: memoryPercent },
    { icon: HardDrive, label: t('statistics.diskUsage'), text: capacity(disk), pct: diskPercent },
  ]
  const people = [
    { icon: Users, label: t('statistics.users'), n: totalUsers, pct: totalUsers ? 100 : 0 },
    { icon: UserCheck, label: t('statistics.activeUsers'), n: activeUsers, pct: activeUsersPercent },
    { icon: Wifi, label: t('statistics.onlineUsers'), n: onlineUsers, pct: onlineUsersPercent },
  ]
  return (
    <div className="fd-grid" dir={dir}>
      {resourceData &&
        resources.slice(0,speed&&!resourceData.disk_total?2:3).map(({ icon: Icon, label, text, pct }) => (
          <section className="fd-panel fd-row" key={label}>
            <div>
              <h3>
                <Icon />
                {label}
              </h3>
              <strong dir="auto">{text}</strong>
            </div>
            <div className="fd-meter">
              <Gauge icon={Icon} value={pct} />
              <small dir="ltr">{pct.toFixed(1)}%</small>
            </div>
          </section>
        ))}
      {usersData && (
        <section className="fd-panel fd-traffic">
          <h3>
            <Database />
            {speed?(dir==='rtl'?'سرعت ترافیک':'Traffic speed'):t('statistics.totalTraffic')}
          </h3>
          <strong dir="ltr">{formatBytes(total, 1)}{speed && "/s"}</strong>
          <div className="fd-flow">
            {[down, up].map((n, i) => (
              <i key={i} style={{ width: (total ? (n / total) * 100 : 0) + '%' }} />
            ))}
          </div>
          <div className="fd-row">
            {[Download, Upload].map((Icon, i) => {
              const n = i ? up : down
              return (
                <b key={i} dir="ltr">
                  <Icon size={16} />
                  {formatBytes(n, 1)}{speed && "/s"} <em>{(total ? (n / total) * 100 : 0).toFixed(1)}%</em>
                </b>
              )
            })}
          </div>
        </section>
      )}
      {resourceData && (
        <section className="fd-panel">
          <div className="fd-row">
            <div>
              <h3>
                <Clock3 />
                {t('statistics.uptime')}
              </h3>
              <strong>{uptime}</strong>
            </div>
            <i className="fd-clock" />
          </div>
          <div className="fd-hours" dir="ltr">
            {Array.from({ length: 24 }, (_, i) => (
              <i key={i}>
                <span style={{ width: Math.max(0, Math.min(1, resourceData.uptime_seconds / 3600 - i)) * 100 + '%' }} />
              </i>
            ))}
          </div>
          <div className="fd-row fd-caption" dir="ltr">
            <span>0h</span>
            {dir === 'rtl' ? 'زمان کارکرد پیوسته تا ۲۴ ساعت' : 'Continuous uptime · 24h scale'}
            <span>24h</span>
          </div>
        </section>
      )}
      {!systemOnly && usersData && (
        <section className="fd-panel fd-people">
          <h3>
            <Users />
            {t('statistics.users')}
          </h3>
          <div>
            {people.map(({ icon, label, n, pct }, i) => (
              <div className="fd-meter" key={label}>
                <Gauge icon={icon} value={pct} summary />
                <span>{label}</span>
                <strong>{n}</strong>
                {i > 0 && <small dir="ltr">{pct.toFixed(1)}%</small>}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
export default DashboardStatistics

export function Gauge({ icon: Icon, value, summary, colors }: { icon: typeof Cpu; value: number; summary?: boolean; colors?: string[] }) {
  const count = colors ? 60 : summary ? 24 : 30
  const hue = Icon === Wifi ? 142 : summary || value < 60 ? 214 : value < 85 ? 38 : 355
  return (
    <svg className="fd-ring" viewBox="0 2 64 54" aria-hidden="true" style={{ color: 'hsl(' + hue + ' 92% 61%)' }}>
      <circle cx="32" cy="32" r="19" fill="var(--fd-inset)" stroke="var(--fd-border)" />
      {Array.from({ length: count }, (_, i) => {
        const lit = colors ? colors[i] : ((i + 0.5) * 100) / count <= value
        const color = colors?.[i] ?? 'hsl(' + (hue + (hue === 214 ? 68 : -24) * (i / count - 0.4)) + ' 90% 60%)'
        return (
          <circle
            key={i}
            cx="32"
            cy="32"
            r="25"
            fill="none"
            strokeWidth="5.5"
            stroke={lit ? color : 'var(--fd-track)'}
            pathLength="360"
            strokeDasharray={270 / count - (colors ? 1 : 1.7) + ' 360'}
            transform={'rotate(' + (135 + ((i + 0.1) * 270) / count) + ' 32 32)'}
            style={lit ? { animationDelay: i * 16 + 'ms', opacity: color === 'transparent' ? 0.15 : 1 } : undefined}
            className={lit ? 'fd-lit' : ''}
          />
        )
      })}
      <Icon x="24" y="24" width="16" height="16" />
    </svg>
  )
}
