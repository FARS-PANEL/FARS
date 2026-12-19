import { useTranslation } from 'react-i18next'
import { Activity, AppWindow, Boxes, CircleUser, Database, Globe, KeyRound, ListChecks, Network, Server, ShieldCheck, Timer, Users, Variable, ArrowRightLeft, Bell, HardDrive, Cpu } from 'lucide-react'
import './finish.css'
const defs = {
  inbound: [Network, 'Inbound', 'ورودی'],
  security: [ShieldCheck, 'Security', 'امنیت'],
  fingerprint: [KeyRound, 'Fingerprint', 'اثر انگشت'],
  hosts: [Globe, 'Hosts', 'میزبان‌ها'],
  custom: [ListChecks, 'Custom names', 'نام‌های سفارشی'],
  original: [Server, 'Original', 'اصلی'],
  apps: [AppWindow, 'Applications', 'برنامه‌ها'],
  rules: [ListChecks, 'Rules', 'قوانین'],
  vars: [Variable, 'Variables', 'متغیرها'],
  role: [ShieldCheck, 'Role', 'نقش'],
  account: [CircleUser, 'Account', 'حساب'],
  status: [Activity, 'Status', 'وضعیت'],
  mode: [Network, 'Mode', 'حالت'],
  access: [KeyRound, 'Access', 'دسترسی'],
  from: [Users, 'Current owner', 'مالک فعلی'],
  to: [ArrowRightLeft, 'New owner', 'مالک جدید'],
  capacity: [HardDrive, 'Capacity', 'ظرفیت'],
  used: [Cpu, 'Used IPs', 'آی‌پی مصرفی'],
  free: [Network, 'Free IPs', 'آی‌پی آزاد'],
  selected: [ListChecks, 'Selected', 'انتخاب‌شده'],
  admins: [ShieldCheck, 'Admins', 'مدیرها'],
  users: [Users, 'Users', 'کاربران'],
  groups: [Boxes, 'Groups', 'گروه‌ها'],
  channels: [Bell, 'Channels', 'کانال‌ها'],
  interval: [Timer, 'Interval', 'بازه'],
  db: [Database, 'Database', 'پایگاه داده'],
} as const
export function Summary({ values }: { values: Partial<Record<keyof typeof defs, string | number | boolean | null | undefined>> }) {
  const fa = useTranslation().i18n.language.startsWith('fa')
  return (
    <div className="fs-summary">
      {Object.entries(values).map(([k, v]) => {
        const [Icon, en, ir] = defs[k as keyof typeof defs]
        return (
          <div key={k} data-off={v === false}>
            <span>
              <Icon size={17} />
            </span>
            <div>
              <small>{fa ? ir : en}</small>
              <b dir="auto">{typeof v === 'boolean' ? (v ? (fa ? 'فعال' : 'Enabled') : fa ? 'غیرفعال' : 'Disabled') : v == null || v === '' ? '—' : v}</b>
            </div>
          </div>
        )
      })}
    </div>
  )
}
