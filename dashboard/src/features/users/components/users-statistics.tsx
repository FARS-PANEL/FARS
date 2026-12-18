import type { CSSProperties } from 'react'
import type { SystemUsersStats } from '@/service/api'
import { useTranslation } from 'react-i18next'

export default function UsersStatistics({ data }: { data?: SystemUsersStats }) {
  const { t, i18n } = useTranslation()
  const number = new Intl.NumberFormat(i18n.resolvedLanguage)
  const percent = data?.total_user ? Math.min(100, Math.round(100 * data.active_users / data.total_user)) : 0
  const metrics = [
    { label: 'statistics.onlineUsers', value: data?.online_users, live: true },
    { label: 'statistics.activeUsers', value: data?.active_users },
    { label: 'statistics.users', value: data?.total_user },
  ]

  return (
    <section className="users-summary" aria-label={t('statistics.title', { defaultValue: 'Statistics' })}>
      <div className="users-summary-gauge" role="img" aria-label={`${t('statistics.activeUsers')} ${number.format(percent)}%`} style={{ '--users-arc': `${percent * 2.7}deg` } as CSSProperties}>
        <div className="users-summary-gauge-face" aria-hidden="true">
          <strong>{data ? `${number.format(percent)}%` : '—'}</strong>
          <span>{t('status.active')}</span>
        </div>
      </div>
      <dl className="users-summary-metrics">
        {metrics.map(({ label, value, live }) => (
          <div className="users-summary-metric" key={label}>
            <dt>
              {live && <span className="users-live-dot" aria-hidden="true" />}
              {t(label)}
              {live && <span className="users-live-wave" aria-hidden="true">{[2, 5, 3, 7, 4, 6, 3].map((height, index) => <i key={index} style={{ height: `${height * 2}px`, animationDelay: `${index * 85}ms` }} />)}</span>}
            </dt>
            <dd>{value == null ? '—' : number.format(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
