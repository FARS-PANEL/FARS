import { Language } from '@/components/common/language'
import { ThemeToggle } from '@/components/common/theme-toggle'
import { NavMain } from '@/components/layout/nav-main'
import { getPlatformNavigation } from '@/components/layout/platform-navigation'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useSidebar } from '@/components/ui/sidebar'
import { useAdmin } from '@/hooks/use-admin'
import { cn } from '@/lib/utils'
import { canReadResourcePage, hasPermission } from '@/utils/rbac'
import { Bell, createLucideIcon, House, Settings, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'

const AdminGroup = createLucideIcon('AdminGroup', [
  ['circle', { cx: '12', cy: '8', r: '3', key: 'main-head' }],
  ['path', { d: 'M6 20v-1a6 6 0 0 1 12 0v1', key: 'main-body' }],
  ['path', { d: 'M5.5 5.5a2.5 2.5 0 1 0 0 5', key: 'left-head' }],
  ['path', { d: 'M18.5 5.5a2.5 2.5 0 1 1 0 5', key: 'right-head' }],
  ['path', { d: 'M2 18v-1a4 4 0 0 1 3-4', key: 'left-body' }],
  ['path', { d: 'M22 18v-1a4 4 0 0 0-3-4', key: 'right-body' }],
])

const itemClass =
  'flex min-h-12 min-w-0 w-full flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[10px] leading-tight text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:text-primary'
const iconClass = 'size-5 shrink-0'

export function MobileBottomNav() {
  const { isMobile } = useSidebar()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const { admin } = useAdmin()
  const { t } = useTranslation()
  const { pathname } = useLocation()
  if (!admin || !isMobile) return null

  return (
    <nav
      aria-label={t('mobileNav.label')}
      className="fixed inset-x-3 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md items-stretch gap-1 rounded-[1.65rem] border border-border/80 bg-card/95 p-1.5 shadow-lg backdrop-blur-md lg:hidden"
    >
      {[
        { to: '/users', label: 'users', icon: UsersRound, visible: hasPermission(admin, 'users', 'read') },
        { to: '/notifications', label: 'settings.notifications.title', icon: Bell, visible: admin.id != null },
        { to: '/', label: 'dashboard', icon: House, visible: hasPermission(admin, 'system', 'read') },
        { to: '/admins', label: 'mobileNav.account', icon: AdminGroup, visible: canReadResourcePage(admin, 'admins') },
      ].filter(item => item.visible).map(({ to, label, icon: Icon }) => (
        <Link key={to} to={to} aria-current={pathname === to ? 'page' : undefined} className={cn(itemClass, pathname === to && 'bg-primary/15 font-medium text-primary')}>
          <Icon className={iconClass} aria-hidden="true" />
          <span className="max-w-full truncate">{t(label)}</span>
        </Link>
      ))}
      <Popover open={settingsOpen && isMobile} onOpenChange={setSettingsOpen}>
        <PopoverTrigger asChild>
          <button type="button" className={cn(itemClass, 'data-[state=open]:bg-primary/15 data-[state=open]:font-medium')}>
            <Settings className={iconClass} aria-hidden="true" />
            <span className="max-w-full truncate">{t('settings.title')}</span>
          </button>
        </PopoverTrigger>
        <PopoverContent
          aria-label={t('settings.title')}
          dir={document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr'}
          side="top"
          align="end"
          sideOffset={14}
          collisionPadding={12}
          className="aspect-square w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border-foreground/25 bg-popover/85 p-0 shadow-2xl supports-[backdrop-filter]:bg-popover/45 supports-[backdrop-filter]:backdrop-blur-lg supports-[backdrop-filter]:backdrop-saturate-150 before:pointer-events-none before:absolute before:inset-0 before:bg-linear-to-br before:from-foreground/10 before:to-transparent lg:hidden"
        >
          <div className="flex h-full flex-col overflow-hidden">
            <h2 className="shrink-0 border-b px-4 py-2.5 text-sm font-semibold">{t('settings.title')}</h2>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <NavMain
                items={getPlatformNavigation(admin)
                  .filter(item => item.groupOnly || (item.url !== '/' && item.url !== '/users' && item.url !== '/admins' && item.url !== '/notifications'))}
                onNavigate={() => setSettingsOpen(false)}
                showLabel={false}
              />
            </div>
            <div className="flex shrink-0 justify-end gap-2 border-t px-3 py-1.5">
              <Language abovePopover />
              <ThemeToggle abovePopover />
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </nav>
  )
}
