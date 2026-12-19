import { useEffect, useState } from 'react'
import { WifiOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLocation as useVisualLocation } from 'react-router'
import { sectionName } from '@/components/layout/visuals'
import { AdvertisingBanner } from '@/components/layout/advertising-banner'
import { MobileBottomNav } from '@/components/layout/mobile-bottom-nav'
import { Footer } from '@/components/layout/footer'
import { AppSidebar } from '@/components/layout/sidebar'
import PageTransition from '@/components/layout/page-transition'
import RouteGuard from '@/components/layout/route-guard'
import { TopLoadingBar } from '@/components/layout/top-loading-bar'
import { VersionUpdateBanner } from '@/components/layout/version-update-banner'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { getCurrentAdmin } from '@/service/api'
import { isAuthenticationError } from '@/utils/error-utils'
import { Outlet } from 'react-router'
import { CommandPalette } from '@/components/layout/command-palette'

export const clientLoader = async (): Promise<any> => {
  try {
    const response = await getCurrentAdmin()
    return response
  } catch (error) {
    if (isAuthenticationError(error)) {
      throw Response.redirect('/login')
    }

    throw error
  }
}

function ConnectionNotice() {
  const { i18n } = useTranslation()
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine)
  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine)
    window.addEventListener('online', sync)
    window.addEventListener('offline', sync)
    return () => {
      window.removeEventListener('online', sync)
      window.removeEventListener('offline', sync)
    }
  }, [])
  return offline ? <div className="fp-network" role="status"><WifiOff size={17} />{i18n.language.startsWith('fa') ? 'اتصال شبکه قطع است' : 'Network offline'}</div> : null
}

export default function DashboardLayout() {
  const visualPath = useVisualLocation().pathname
  return (
    <SidebarProvider>
      <RouteGuard>
        <TopLoadingBar />
        <CommandPalette />
        <div className="flex w-full flex-col lg:flex-row">
          <AppSidebar />
          <SidebarInset data-page={sectionName(visualPath)} className="dashboard-scroll scroll-smooth pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-0">
            <div className="hidden justify-center border-b bg-sidebar/80 px-4 py-2 lg:flex">
              <AdvertisingBanner />
            </div>
            <VersionUpdateBanner />
            <ConnectionNotice />
            <div className="flex min-h-0 w-full flex-1 flex-col justify-between gap-y-4">
              <PageTransition duration={250} className="flex min-h-0 flex-1 flex-col">
                <Outlet />
              </PageTransition>
              <Footer />
            </div>
          </SidebarInset>
          <MobileBottomNav />
        </div>
      </RouteGuard>
    </SidebarProvider>
  )
}
