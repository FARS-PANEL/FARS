import { Language } from '@/components/common/language'
import Snowfall from '@/components/common/snowfall'
import { useTheme } from '@/app/providers/theme-provider'
import { ThemeToggle } from '@/components/common/theme-toggle'
import { GithubStar } from '@/components/layout/github-star'
import { getPlatformNavigation } from '@/components/layout/platform-navigation'
import { NavMain } from '@/components/layout/nav-main'
import { NavSecondary } from '@/components/layout/nav-secondary'
import { NavUser } from '@/components/layout/nav-user'
import { SidebarTriggerWithBadge } from '@/components/layout/sidebar-trigger-with-badge'
import { VersionBadge } from '@/components/layout/version-badge'
import { Button } from '@/components/ui/button'
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarRail, useSidebar } from '@/components/ui/sidebar'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { DOCUMENTATION, REPO_URL, TELEGRAM_GROUP_URL } from '@/constants/Project'
import { useAdmin } from '@/hooks/use-admin'
import useDirDetection from '@/hooks/use-dir-detection'
import { useSystemVersion } from '@/hooks/use-system-version'
import { useVersionCheck } from '@/hooks/use-version-check'
import { cn } from '@/lib/utils'
import { hasPermission, isOwner } from '@/utils/rbac'
import { BookOpen, ChevronsLeft, ChevronsRight, GithubIcon, Send } from 'lucide-react'
import * as React from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const isRTL = useDirDetection() === 'rtl'
  const { t } = useTranslation()
  const { admin } = useAdmin()
  const canReadSystem = hasPermission(admin, 'system', 'read')
  const { currentVersion: systemVersion } = useSystemVersion({ enabled: canReadSystem })
  const { setOpenMobile, openMobile, state, isMobile, toggleSidebar } = useSidebar()
  const { resolvedTheme } = useTheme()
  const [showCollapseButton, setShowCollapseButton] = useState(false)
  const normalizedVersion = canReadSystem && systemVersion ? systemVersion.replace(/[^0-9.]/g, '') : null
  const displayVersion = canReadSystem && systemVersion ? `(v${systemVersion})` : ''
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
    community: [
      {
        title: 'documentation',
        url: DOCUMENTATION,
        icon: BookOpen,
        target: '_blank',
      },
      {
        title: 'telegramGroup',
        url: TELEGRAM_GROUP_URL,
        icon: Send,
        target: '_blank',
      },
      {
        title: 'github',
        url: REPO_URL,
        icon: GithubIcon,
        target: '_blank',
      },
    ],
  }

  return (
    <>
      <div className="sticky top-0 z-30 shrink-0 lg:hidden">
        <div className="bg-sidebar h-[env(safe-area-inset-top)]" />
        <div className="border-sidebar-border bg-sidebar/80 supports-[backdrop-filter]:bg-sidebar/65 flex items-center justify-between border-b px-4 py-3 backdrop-blur-md">
          <Link to="/" className="flex items-center gap-2">
            <img
              src={resolvedTheme === 'dark' ? window.location.pathname + 'statics/favicon/logo.png' : window.location.pathname + 'statics/favicon/logo-dark.png'}
              alt="FARS PANEL Logo"
              className="h-8 w-8 object-contain"
            />
            <span dir={isRTL ? 'rtl' : 'ltr'} className="text-sm font-bold">
              {t('fars-panel')}
            </span>
          </Link>
          <SidebarTriggerWithBadge showUpdateBadge={canReadSystem && hasUpdate} />
        </div>
      </div>
      <Sidebar variant="sidebar" collapsible="icon" {...props} className="border-sidebar-border p-0" side={isRTL ? 'right' : 'left'}>
        <Snowfall className="snowfall--sidebar" />
        <SidebarRail />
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
                      <img
                        src={resolvedTheme === 'dark' ? window.location.pathname + 'statics/favicon/logo.png' : window.location.pathname + 'statics/favicon/logo-dark.png'}
                        alt="FARS PANEL Logo"
                        className="h-6 w-6 flex-shrink-0 object-contain"
                      />
                      {canReadSystem && hasUpdate && (
                        <TooltipProvider>
                          <VersionBadge currentVersion={normalizedVersion} />
                        </TooltipProvider>
                      )}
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
                          {canReadSystem && hasUpdate && <VersionBadge currentVersion={normalizedVersion} />}
                        </SidebarMenuButton>
                      </TooltipTrigger>
                      <TooltipContent side={isRTL ? 'left' : 'right'}>
                        <p>{t('sidebar.expand')}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              ) : state !== 'collapsed' && !isMobile ? (
                <div className={cn('relative', isRTL ? 'pl-10' : 'pr-10')}>
                  <SidebarMenuButton size="lg" className={cn('w-full !gap-2')}>
                    <a href={REPO_URL} target="_blank" className="flex min-w-0 flex-1 items-center gap-2">
                      <img
                        src={resolvedTheme === 'dark' ? window.location.pathname + 'statics/favicon/logo.png' : window.location.pathname + 'statics/favicon/logo-dark.png'}
                        alt="FARS PANEL Logo"
                        className="h-8 w-8 flex-shrink-0 object-contain"
                      />
                      <div className="flex min-w-0 flex-1 flex-col items-start overflow-hidden">
                        <span className={cn(isRTL ? 'text-right' : 'text-left', 'truncate text-sm leading-tight font-semibold')}>{t('fars-panel')}</span>
                        {canReadSystem && (
                          <div className="flex min-w-0 flex-wrap items-center gap-0.75 leading-none">
                            <span className="max-w-full truncate text-xs leading-none opacity-45">{displayVersion}</span>
                            <div className="max-w-full">
                              <TooltipProvider>
                                <VersionBadge currentVersion={normalizedVersion} className="leading-none" />
                              </TooltipProvider>
                            </div>
                          </div>
                        )}
                      </div>
                    </a>
                  </SidebarMenuButton>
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
                </div>
              ) : (
                <SidebarMenuButton size="lg" asChild className="!gap-2">
                  <a href={REPO_URL} target="_blank">
                    <img
                      src={resolvedTheme === 'dark' ? window.location.pathname + 'statics/favicon/logo.png' : window.location.pathname + 'statics/favicon/logo-dark.png'}
                      alt="FARS PANEL Logo"
                      className="h-8 w-8 flex-shrink-0 object-contain"
                    />
                    <div className="flex min-w-0 flex-col overflow-hidden">
                      <span className={cn(isRTL ? 'text-right' : 'text-left', 'truncate text-sm leading-tight font-semibold')}>{t('fars-panel')}</span>
                      {canReadSystem && (
                        <div className="flex min-w-0 flex-wrap items-center gap-0.75 leading-none">
                          <span className="max-w-full truncate text-xs leading-none opacity-45">{displayVersion}</span>
                          <div className="max-w-full">
                            <TooltipProvider>
                              <VersionBadge currentVersion={normalizedVersion} className="leading-none" />
                            </TooltipProvider>
                          </div>
                        </div>
                      )}
                    </div>
                  </a>
                </SidebarMenuButton>
              )}
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <NavMain items={getPlatformNavigation(admin)} />
          {isOwner(admin) && <NavSecondary items={data.community} label={t('community')} />}
          <div className="flex items-center justify-between px-2 [&>:first-child]:[direction:ltr]">
            {state !== 'collapsed' && <GithubStar />}
            {state !== 'collapsed' && (
              <div className="flex items-start gap-2">
                <Language />
                <ThemeToggle />
              </div>
            )}
            {state === 'collapsed' && isMobile && (
              <>
                <GithubStar />

                <div className="flex items-start gap-2">
                  <Language />
                  <ThemeToggle />
                </div>
              </>
            )}
          </div>
        </SidebarContent>
        <SidebarFooter>
          <NavUser admin={admin} username={data.user} />
        </SidebarFooter>
      </Sidebar>
    </>
  )
}
