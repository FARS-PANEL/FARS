import { useTranslation } from 'react-i18next'
import { Cable, Globe, Network, SlidersHorizontal, Smartphone, Shield, WifiOff,  Monitor, Boxes, LockKeyhole } from 'lucide-react'
const symbols = {
  protocol: Cable,
  transport: Network,
  security: LockKeyhole,
  devices: Smartphone,
  systems: Monitor,
  addresses: Globe,
  nodes: Network,
  filters: SlidersHorizontal,
  groups: Boxes,
  admins: Shield,
}
export function Insights({ items }: { items: Partial<Record<keyof typeof symbols, string | number>> }) {
  const { t } = useTranslation()
  return (
    <div className="insights">
      {Object.entries(items).map(([k, v]) => {
        const Icon = symbols[k as keyof typeof symbols]
        return (
          <div key={k}>
            <Icon aria-hidden />
            <span>
              {t('polish.' + k)}
              <strong dir="auto">{v}</strong>
            </span>
          </div>
        )
      })}
    </div>
  )
}
export function Offline({ text }: { text: string }) {
  return (
    <div role="alert" className="offline134">
      <WifiOff aria-hidden size={21} />
      <span>{text}</span>
    </div>
  )
}
