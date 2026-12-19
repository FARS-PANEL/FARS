import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Archive, ArchiveRestore, ArrowRightLeft, Check, Copy, Activity, Radio, CircleAlert, Bug, Info, TriangleAlert, Cpu, ShieldCheck, Save, Database, type LucideIcon } from 'lucide-react'
import type { LogLine } from '@/utils/logsUtils'
import './detail.css'

function useFa() {
  return useTranslation().i18n.language.startsWith('fa')
}
type Metric = [LucideIcon, string, number | string, string]
function Metrics({ items }: { items: Metric[] }) {
  return (
    <div className="fx-metrics">
      {items.map(([Icon, label, value, color]) => (
        <div key={label} style={{ '--fx': color } as React.CSSProperties}>
          <span>
            <Icon size={18} />
          </span>
          <div>
            <small>{label}</small>
            <strong>{value}</strong>
          </div>
        </div>
      ))}
    </div>
  )
}
export function LogOverview({ logs, paused }: { logs: LogLine[]; paused: boolean }) {
  const fa = useFa()
  const counts = { error: 0, warning: 0, info: 0, debug: 0 }
  for (const log of logs) counts[log.type]++
  const items: Metric[] = [
    [CircleAlert, fa ? 'خطا' : 'Errors', counts.error, '#f65a78'],
    [TriangleAlert, fa ? 'هشدار' : 'Warnings', counts.warning, '#ed9915'],
    [Info, fa ? 'اطلاعات' : 'Info', counts.info, '#408cff'],
    [Bug, fa ? 'اشکال‌زدایی' : 'Debug', counts.debug, '#9871ff'],
  ]
  return (
    <section className="fx-log">
      <header>
        <Activity size={18} />
        {fa ? 'گزارش‌های فیلترشده' : 'Filtered logs'} · {logs.length}
        {paused && <small>{fa ? 'متوقف' : 'Paused'}</small>}
      </header>
      <Metrics items={items} />
      <div aria-hidden className="fx-stack">
        {items.map(([, label, n, color]) => (Number(n) > 0 ? <i key={label} style={{ flex: Number(n), background: color }} /> : null))}
      </div>
    </section>
  )
}
export function CoresOverview({ types }: { types: (string | null | undefined)[] }) {
  const fa = useFa()
  return (
    <Metrics
      items={[
        [Database, fa ? 'پیکربندی‌ها' : 'Configurations', types.length, '#8b67f9'],
        [Cpu, 'Xray', types.filter(x => x == null || x === 'xray').length, '#448cff'],
        [ShieldCheck, 'WireGuard', types.filter(x => x === 'wg').length, '#0eb98a'],
      ]}
    />
  )
}
export function DraftStatus({ dirty, saving }: { dirty: boolean; saving: boolean }) {
  const fa = useFa()
  return (
    <span className="fx-draft" role="status" data-dirty={dirty}>
      <Save size={14} />
      {saving ? (fa ? 'در حال ذخیره' : 'Saving') : dirty ? (fa ? 'تغییرات ذخیره نشده' : 'Unsaved changes') : fa ? 'بدون تغییر' : 'No changes'}
    </span>
  )
}
export function RecoveryGuide() {
  const fa = useFa()
  const [copied, set] = useState('')
  const commands: [LucideIcon, string, string, string][] = [
    [Archive, fa ? 'پشتیبان‌گیری' : 'Back up', fa ? 'هنگام اجرا سرویس‌ها موقتاً متوقف می‌شوند.' : 'Running this briefly stops services.', 'backup'],
    [ArchiveRestore, fa ? 'بررسی بازیابی' : 'Check restore', fa ? 'مسیر نمونه را با مسیر بکاپ عوض کنید.' : 'Replace the example path with your backup path.', 'restore /path/to/backup.zip --check'],
    [
      ArrowRightLeft,
      fa ? 'بررسی مهاجرت پاسارگارد' : 'Check PasarGuard migration',
      fa ? 'فقط بررسی قالب فایل با مسیر دلخواه' : 'Use your own file path for format validation only.',
      'migrate-pasarguard /path/to/backup.zip --check',
    ],
  ]
  return (
    <details className="fx-guide">
      <summary>
        <Radio size={17} />
        {fa ? 'راهنمای بکاپ، بازیابی و مهاجرت' : 'Backup, restore & migration guide'}
      </summary>
      <div>
        {commands.map(([Icon, title, note, cmd]) => {
          const text = 'sudo fars-panel ' + cmd
          return (
            <article key={cmd}>
              <Icon size={21} />
              <b>{title}</b>
              <p>{note}</p>
              <code dir="ltr">{text}</code>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(text)
                    set(cmd)
                  } catch {
                    set('!' + cmd)
                  }
                }}
              >
                {copied === cmd ? <Check size={15} /> : <Copy size={15} />}
                {copied === cmd ? (fa ? 'کپی شد' : 'Copied') : copied === '!' + cmd ? (fa ? 'دستی کپی کنید' : 'Copy manually') : fa ? 'کپی دستور' : 'Copy command'}
              </button>
            </article>
          )
        })}
      </div>
    </details>
  )
}
