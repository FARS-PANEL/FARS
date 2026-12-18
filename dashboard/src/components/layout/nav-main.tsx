import { ChevronRight, type LucideIcon } from 'lucide-react'

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { NavLink, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'

export function NavMain({
  items,
  onNavigate,
  showLabel = true,
}: {
  onNavigate?: () => void
  showLabel?: boolean
  items: {
    title: string
    url: string
    icon: LucideIcon
    isActive?: boolean
    groupOnly?: boolean
    items?: {
      title: string
      url: string
      icon: LucideIcon
      /** When true, highlight for paths under `url` (e.g. /nodes/cores/123). */
      matchPrefix?: boolean
    }[]
  }[]
}) {
  const location = useLocation()
  const { t } = useTranslation()
  const activeLocation = location.pathname + location.search
  const isSubItemActive = (subItem: { url: string; matchPrefix?: boolean }) => {
    const base = subItem.url.replace(/\/$/, '')
    return activeLocation === subItem.url || (subItem.matchPrefix && (location.pathname === base || location.pathname.startsWith(`${base}/`)))
  }
  const { setOpenMobile } = useSidebar()

  const handleNavigation = () => {
    if (onNavigate) onNavigate()
    else setOpenMobile(false)
  }

  return (
    <SidebarGroup>
      {showLabel && <SidebarGroupLabel>{t('platform')}</SidebarGroupLabel>}
      <SidebarMenu>
        {items.map(item => (
          <Collapsible key={item.title} defaultOpen={item.isActive || (item.groupOnly ? item.items?.some(isSubItemActive) : location.pathname.startsWith(item.url))}>
            <SidebarMenuItem data-section={item.title}>
              {item.groupOnly ? (
                <CollapsibleTrigger asChild>
                  <SidebarMenuButton type="button" tooltip={t(item.title)} isActive={item.items?.some(isSubItemActive)}>
                    <item.icon />
                    <span>{t(item.title)}</span>
                  </SidebarMenuButton>
                </CollapsibleTrigger>
              ) : (
                <SidebarMenuButton asChild tooltip={t(item.title)} isActive={location.pathname === item.url || (item.url !== '/' && location.pathname.startsWith(item.url + '/'))}>
                  <NavLink to={item.url} onClick={handleNavigation}>
                    <item.icon />
                    <span>{t(item.title)}</span>
                  </NavLink>
                </SidebarMenuButton>
              )}
              {item.items?.length ? (
                <>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuAction className="rtl: data-[state=open]:rotate-90 data-[state=open]:rtl:-rotate-90">
                      <ChevronRight className="rtl:rotate-180" />
                      <span className="sr-only">Toggle</span>
                    </SidebarMenuAction>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      {item.items?.map(subItem => {
                        const subActive = isSubItemActive(subItem)
                        return (
                          <SidebarMenuSubItem key={subItem.title}>
                            <SidebarMenuSubButton asChild className="flex h-8 items-center gap-2" isActive={subActive}>
                              <NavLink to={subItem.url} end={!subItem.matchPrefix} onClick={handleNavigation}>
                                <subItem.icon />
                                <span>{t(subItem.title)}</span>
                              </NavLink>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        )
                      })}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </>
              ) : null}
            </SidebarMenuItem>
          </Collapsible>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  )
}
