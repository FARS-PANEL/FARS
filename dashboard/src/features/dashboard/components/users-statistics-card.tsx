import { Users } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SystemUsersStats } from '@/service/api'
import { Gauge } from './dashboard-statistics'

export default function UserStatisticsCard({ data }: { data: SystemUsersStats | undefined }) {
  const { t, i18n } = useTranslation()
  const [selected, select] = useState(-1)
  const total = data?.total_user ?? 0,
    active = data?.active_users ?? 0,
    online = data?.online_users ?? 0
  const rows = [
    { label: t('statistics.onlineUsers'), n: online, color: '#22c55e' },
    { label: t('statistics.activeUsers'), n: active, color: '#3b82f6' },
    { label: t('statistics.expiredUsers'), n: data?.expired_users ?? 0, color: '#f97316' },
    { label: t('statistics.limitedUsers'), n: data?.limited_users ?? 0, color: '#ef4444' },
    { label: t('statistics.onHoldUsers'), n: data?.on_hold_users ?? 0, color: '#a855f7' },
    { label: t('statistics.disabledUsers'), n: data?.disabled_users ?? 0, color: '#64748b' },
  ]
  // Use cumulative rounding so online users only occupy part of the active arc.
  let sum = 0
  const colors: string[] = []
  rows.forEach(({ n, color }, i) => {
    sum += i === 1 ? Math.max(0, n - online) : n
    const end = total ? Math.min(60, Math.round((sum * 60) / total)) : 0
    while (colors.length < end) colors.push(selected < 0 || selected === i || (selected === 1 && i === 0) ? color : color + '33')
  })
  return (
    <section className="fd-panel fd-status">
      <h2>{t('statistics.users')}</h2>
      <p>{t('monitorUsers')}</p>
      <div className="fd-total">
        <Gauge icon={Users} value={100} colors={colors} />
        <div>
          {i18n.dir() === 'rtl' ? 'کل کاربران' : 'Total users'}
          <strong>{total.toLocaleString()}</strong>
          {i18n.dir() === 'rtl' ? 'برای برجسته‌سازی روی ردیف بزنید' : 'Tap a row to highlight it'}
        </div>
      </div>
      {rows.map(({ label, n, color }, i) => {
        const base = i ? total : active
        const pct = base ? Math.min(100, Math.round((n * 100) / base)) : 0
        return (
          <button type="button" key={label} aria-pressed={selected === i} onClick={() => select(selected === i ? -1 : i)} style={{ borderColor: selected === i ? color : undefined }}>
            <i style={{ background: color, color }} />
            {label}
            <small dir="ltr">{pct}%</small>
            <b>{n}</b>
            <span style={{ width: pct + '%', background: color }} />
          </button>
        )
      })}
    </section>
  )
}
