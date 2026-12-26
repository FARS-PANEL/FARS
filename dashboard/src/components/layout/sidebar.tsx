import './drawer.css'
import { useQuery } from '@tanstack/react-query'
import Snowfall from '@/components/common/snowfall'
import { useTheme } from '@/app/providers/theme-provider'
import { getPlatformNavigation } from '@/components/layout/platform-navigation'
import { NavMain } from '@/components/layout/nav-main'
import { NavUser } from '@/components/layout/nav-user'
import { AdvertisingFrame, SidebarAdvertising } from '@/components/layout/sidebar-advertising'
import { SidebarTriggerWithBadge } from '@/components/layout/sidebar-trigger-with-badge'
import { VersionBadge } from '@/components/layout/version-badge'
import { Button } from '@/components/ui/button'
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarRail, useSidebar } from '@/components/ui/sidebar'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { REPO_URL, REPO_SLUG, TELEGRAM_GROUP_URL } from '@/constants/Project'
import { useAdvertising } from '@/hooks/use-advertising'
import { useAdmin } from '@/hooks/use-admin'
import useDirDetection from '@/hooks/use-dir-detection'
import { useSystemVersion } from '@/hooks/use-system-version'
import { useVersionCheck } from '@/hooks/use-version-check'
import { cn } from '@/lib/utils'
import { hasPermission, isOwner } from '@/utils/rbac'
import { ChevronsLeft, ChevronsRight, GithubIcon, Play, Send, Star, Moon, Sun } from 'lucide-react'
import * as React from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const isRTL = useDirDetection() === 'rtl'
  const { t } = useTranslation()
  const { admin } = useAdmin()
  const advertising = useAdvertising()
  const canReadSystem = hasPermission(admin, 'system', 'read')
  const { currentVersion: systemVersion } = useSystemVersion({ enabled: canReadSystem })
  const { setOpenMobile, openMobile, state, isMobile, toggleSidebar } = useSidebar()
  const { resolvedTheme } = useTheme()
  const [showCollapseButton, setShowCollapseButton] = useState(false)
  const normalizedVersion = canReadSystem && systemVersion ? systemVersion.replace(/[^0-9.]/g, '') : null
  const displayVersion = canReadSystem && normalizedVersion ? `(v${normalizedVersion})` : ''
  const { hasUpdate } = useVersionCheck(normalizedVersion, { enabled: canReadSystem })
  const touchStartX = useRef<number | null>(null)
  const touchEndX = useRef<number | null>(null)
  const minSwipeDistance = 50
  const edgeThreshold = 50 // Distance from edge to detect edge swipe

  const handleTouchStart = (e: TouchEvent) => {
    touchEndX.current = null
    touchStartX.current = e.touches[0].clientX
  }

  const handleTouchMove = (e: TouchEvent) => {
    touchEndX.current = e.touches[0].clientX
  }

  const handleTouchEnd = useCallback(() => {
    if (!touchStartX.current || !touchEndX.current) return

    const distance = touchStartX.current - touchEndX.current
    const isLeftSwipe = distance > minSwipeDistance
    const isRightSwipe = distance < -minSwipeDistance
    const isFromRightEdge = touchStartX.current > window.innerWidth - edgeThreshold

    // Only handle swipes that start from the right edge
    if (isFromRightEdge) {
      if (isLeftSwipe && !openMobile) {
        setOpenMobile(true)
      } else if (isRightSwipe && openMobile) {
        setOpenMobile(false)
      }
    }

    // Reset touch positions
    touchStartX.current = null
    touchEndX.current = null
  }, [openMobile, setOpenMobile])

  useEffect(() => {
    // Add touch event listeners to the document
    document.addEventListener('touchstart', handleTouchStart, { passive: true })
    document.addEventListener('touchmove', handleTouchMove, { passive: true })
    document.addEventListener('touchend', handleTouchEnd)

    // Cleanup
    return () => {
      document.removeEventListener('touchstart', handleTouchStart)
      document.removeEventListener('touchmove', handleTouchMove)
      document.removeEventListener('touchend', handleTouchEnd)
    }
  }, [handleTouchEnd])

  const data = {
    user: {
      name: admin?.username || 'Admin',
    },
  }

  return (
    <>
      <header className="sticky top-0 z-30 shrink-0 px-3 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 lg:hidden">
        <div className="border-foreground/15 bg-card/95 supports-[backdrop-filter]:bg-card/65 mx-auto flex max-w-md items-center gap-2 rounded-2xl border p-1.5 shadow-lg supports-[backdrop-filter]:backdrop-blur-lg supports-[backdrop-filter]:backdrop-saturate-150">
          <SidebarTriggerWithBadge showUpdateBadge={canReadSystem && hasUpdate} className="border-foreground/10 bg-foreground/5 size-10 rounded-full border" />
          {!advertising ? <span className="flex-1" /> : <a
            href={advertising.url}
            aria-label={`${advertising.title}، ${advertising.message}`}
            lang="fa"
            dir="rtl"
            target="_blank"
            rel="noopener noreferrer"
            className="relative flex h-10 min-w-0 flex-1 items-center gap-2 overflow-hidden rounded-xl border border-sky-300/25 bg-linear-to-br from-slate-950 via-blue-950 to-slate-800 px-2 text-white hover:border-sky-300/60 focus-visible:outline-2 focus-visible:outline-sky-300"
          >
            {advertising.html ? (
              <AdvertisingFrame title={advertising.title} html={advertising.html} />
            ) : (
              <>
                <Play className="size-4 shrink-0 fill-current text-sky-200" aria-hidden="true" />
                <span className="min-w-0 leading-tight">
                  <span className="block text-xs font-semibold">{advertising.title}</span>
                  <span className="block truncate text-[10px] text-sky-100">{advertising.message}</span>
                </span>
              </>
            )}
          </a>}
          <Button asChild variant="ghost" size="icon" className="border-foreground/10 bg-foreground/5 size-10 shrink-0 rounded-full border">
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
              <GithubIcon className="size-5" aria-hidden="true" />
            </a>
          </Button>
          <NavUser admin={admin} username={data.user} iconOnly />
        </div>
      </header>
      <Sidebar variant="sidebar" collapsible="icon" {...props} className="border-sidebar-border p-0" side={isRTL ? 'right' : 'left'}>
        <Snowfall className="snowfall--sidebar" />
        <SidebarRail />
        <div className={isMobile || state !== 'collapsed' ? 'fars-drawer' : 'contents'} data-theme={resolvedTheme}>
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                {state === 'collapsed' && !isMobile ? (
                  <div className="group relative" onMouseEnter={() => setShowCollapseButton(true)} onMouseLeave={() => setShowCollapseButton(false)}>
                    {/* Badge - always visible, positioned on top layer */}
                    {canReadSystem && (
                      <div className="pointer-events-none absolute inset-0 z-30">
                        <div className="relative h-full w-full">
                          <VersionBadge currentVersion={normalizedVersion} />
                        </div>
                      </div>
                    )}
                    {/* Logo - fades out on hover */}
                    <SidebarMenuButton
                      size="lg"
                      asChild
                      className={cn('relative w-full justify-center !gap-0 transition-opacity duration-200 ease-in-out', showCollapseButton ? 'pointer-events-none opacity-0' : 'opacity-100')}
                    >
                      <a href={REPO_URL} target="_blank">
                        <img src="/statics/favicon/fars.svg?v=gated7" alt="FARS PANEL Logo" className="h-6 w-6 flex-shrink-0 object-contain" />
                      </a>
                    </SidebarMenuButton>
                    {/* Expand button - fades in on hover */}
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <SidebarMenuButton
                            size="lg"
                            className={cn(
                              'hover:bg-sidebar-accent/70 absolute inset-0 w-full cursor-pointer justify-center !gap-0 rounded-full transition-opacity duration-200 ease-in-out',
                              showCollapseButton ? 'opacity-100' : 'pointer-events-none opacity-0',
                            )}
                            onClick={toggleSidebar}
                          >
                            <ChevronsRight className={cn('h-5 w-5 flex-shrink-0', isRTL && 'scale-x-[-1]')} />
                            <span className="sr-only">Expand Sidebar</span>
                          </SidebarMenuButton>
                        </TooltipTrigger>
                        <TooltipContent side={isRTL ? 'left' : 'right'}>
                          <p>{t('sidebar.expand')}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                ) : (
                  <div className={cn('relative flex h-10 items-center gap-2 px-1', !isMobile && (isRTL ? 'pl-10' : 'pr-10'))}>
                    <a href={REPO_URL} target="_blank" rel="noopener noreferrer" aria-label="FARS PANEL">
                      <img className="drawer-logo" src="/statics/favicon/fars.svg?v=gated7" alt="" />
                    </a>
                    <div className="min-w-0 flex-1">
                      <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="block truncate text-sm font-semibold">
                        {t('fars-panel')}
                      </a>
                      {canReadSystem && (
                        <div className="flex flex-wrap items-center gap-1 leading-none">
                          <span dir="ltr" className="text-xs opacity-70">
                            {displayVersion}
                          </span>
                          <TooltipProvider>
                            <VersionBadge currentVersion={normalizedVersion} className="leading-none" />
                          </TooltipProvider>
                        </div>
                      )}
                    </div>
                    {!isMobile && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className={cn(
                                'hover:border-sidebar-border hover:bg-sidebar-accent/70 absolute top-1/2 z-10 h-8 w-8 shrink-0 -translate-y-1/2 cursor-pointer rounded-full border border-transparent transition-colors',
                                isRTL ? 'left-2' : 'right-2',
                              )}
                              onClick={e => {
                                e.preventDefault()
                                e.stopPropagation()
                                toggleSidebar()
                              }}
                            >
                              <ChevronsLeft className={cn('h-4 w-4', isRTL && 'scale-x-[-1]')} />
                              <span className="sr-only">Collapse Sidebar</span>
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent side={isRTL ? 'left' : 'right'}>
                            <p>{t('sidebar.collapse')}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                  </div>
                )}
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
          <SidebarContent>
            <NavMain showLabel={false} items={getPlatformNavigation(admin)} />
          </SidebarContent>
          <SidebarFooter>
            {(isMobile || state !== 'collapsed') && (
              <>
                <DrawerControls owner={isOwner(admin)} />
                <SidebarAdvertising />
              </>
            )}
            <NavUser admin={admin} username={data.user} />
          </SidebarFooter>
        </div>
      </Sidebar>
    </>
  )
}
function DrawerControls({ owner }: { owner: boolean }) {
  const { i18n, t } = useTranslation()
  const { resolvedTheme, setTheme } = useTheme()
  const { data: stars } = useQuery({
    queryKey: ['github-stars', REPO_SLUG],
    queryFn: async () => {
      const response = await fetch(`https://api.github.com/repos/${REPO_SLUG}`, { credentials: 'omit' })
      if (!response.ok) throw new Error('GitHub unavailable')
      return (await response.json()).stargazers_count as number
    },
    staleTime: 3600000,
    retry: false,
  })
  const changeLanguage = async (lang: string) => {
    await i18n.changeLanguage(lang)
    document.documentElement.lang = lang
    document.documentElement.dir = i18n.dir()
  }
  return (
    <div className="drawer-controls" dir="ltr">
      {owner && (
        <a className="telegram" href={TELEGRAM_GROUP_URL} target="_blank" rel="noopener noreferrer">
          <Send size={17} />
          Telegram
        </a>
      )}
      <a className="stars" style={{ gridColumn: owner ? undefined : '1 / -1' }} href={REPO_URL} target="_blank" rel="noopener noreferrer" aria-label={t('github.starOnGitHub')}>
        <Star size={15} fill="#f59e0b" color="#f59e0b" />
        Star{stars != null && <b>{stars}</b>}
      </a>
      <div className="switches">
        {['fa', 'en'].map(lang => (
          <button type="button" key={lang} aria-pressed={i18n.language.startsWith(lang)} onClick={() => changeLanguage(lang)}>
            {lang.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="switches">
        {(['light', 'dark'] as const).map(mode => (
          <button type="button" key={mode} aria-label={t('theme.' + mode, mode)} aria-pressed={resolvedTheme === mode} onClick={() => setTheme(mode)}>
            {mode === 'light' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        ))}
      </div>
    </div>
  )
}
