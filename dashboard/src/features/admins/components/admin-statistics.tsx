import { useTranslation } from 'react-i18next'
import { CountUp } from '@/components/ui/count-up'
import './admin-cards.css'

export default function AdminStatistics({ counts }: { counts: Record<'total' | 'active' | 'disabled' | 'limited', number> | null }) {
  const { t } = useTranslation()
  const pct = counts?.total ? (100 * counts.active) / counts.total : 0
  const names = [t('admins.total'), t('admins.active'), t('admins.disable'), t('admins.limited')]
  return (
    <section className="fa-stats">
      <svg viewBox="0 2 64 56" width="112" role="img" aria-label={names[1] + ' ' + Math.round(pct) + '%'} direction="ltr">
        <circle cx="32" cy="32" r="19" fill="var(--inset)" stroke="var(--track)" />
        {Array.from({ length: 40 }, (_, i) => (
          <circle
            key={i}
            cx="32"
            cy="32"
            r="26"
            fill="none"
            strokeWidth="5"
            strokeDasharray="5.25 360"
            pathLength="360"
            transform={'rotate(' + (136 + i * 6.75) + ' 32 32)'}
            stroke={i + 0.5 <= pct * 0.4 ? 'hsl(' + (188 + i * 1.8) + ' 92% 61%)' : 'var(--track)'}
            style={{ animationDelay: i * 25 + 'ms' }}
          />
        ))}
        <text x="32" y="33" textAnchor="middle" fill="currentColor" fontWeight="700" fontSize={Math.round(pct) >= 100 ? 10 : 12} textLength={Math.round(pct) >= 100 ? 29 : undefined} lengthAdjust="spacingAndGlyphs">
          {Math.round(pct)}%
        </text>
        <text x="32" y="41" textAnchor="middle" fill="var(--sub)" fontSize="6.5">
          {t('status.active')}
        </text>
      </svg>
      <div>
        {(['total', 'active', 'disabled', 'limited'] as const).map((key, i) => (
          <div key={key}>
            <i />
            {names[i]}
            <b>{counts ? <CountUp end={counts[key]} duration={1200} /> : '—'}</b>
          </div>
        ))}
      </div>
    </section>
  )
}
