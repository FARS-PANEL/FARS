import type { AdminDetails } from '@/service/api'
import { canManageMyHosts, canAccessServerTool, canReadResourcePage, hasPermission, hasScopeAll, isOwner } from '@/utils/rbac'
import { ArrowUpDown, Bell, Calendar, Cpu, Database, FileCode2, FileUser, Fingerprint, Group, Key, Layers, LayoutDashboardIcon, LayoutTemplate, ListTodo, Lock, Logs, Network, Palette, PieChart, Send, Settings, Settings2, Share2Icon, Terminal, UserCog, UserKey, UserPlus, UsersIcon, Webhook } from 'lucide-react'

export function getPlatformNavigation(admin: AdminDetails | null) {
  const canReadSystem = hasPermission(admin, 'system', 'read')
  const canReadHosts = canReadResourcePage(admin, 'hosts')
  const canReadGroups = canReadResourcePage(admin, 'groups')
  const canReadAdmins = canReadResourcePage(admin, 'admins')
  const canReadApiKeys = canReadResourcePage(admin, 'api_keys')
  const canReadNodes = canReadResourcePage(admin, 'nodes')
  const canReadCores = canReadResourcePage(admin, 'cores')
  const canReadTemplates = canReadResourcePage(admin, 'templates')
  const canReadClientTemplates = canReadResourcePage(admin, 'client_templates')
  const canReadNodeLogs = hasPermission(admin, 'nodes', 'logs')
  const canBulkCreateFromTemplate = hasPermission(admin, 'users', 'create') && canReadTemplates
  const canBulkUpdateUsers = hasScopeAll(admin, 'users', 'update')
  const nodeNavItems = [
    ...(canReadNodes
      ? [
          {
            title: 'nodes.title',
            url: '/nodes',
            icon: Share2Icon,
          },
        ]
      : []),
    ...(canReadNodeLogs
      ? [
          {
            title: 'nodes.logs.title',
            url: '/nodes/logs',
            icon: Logs,
          },
        ]
      : []),
  ]
  const templateNavItems = [
    ...(canReadTemplates
      ? [
          {
            title: 'templates.userTemplates',
            url: '/templates/user',
            icon: FileUser,
          },
        ]
      : []),
    ...(canReadClientTemplates
      ? [
          {
            title: 'templates.clientTemplates',
            url: '/templates/client',
            icon: FileCode2,
          },
        ]
      : []),
  ]
  const personalNavItems = [
    ...(canManageMyHosts(admin) ? [{ title: 'myHosts.title', url: '/my-hosts', icon: ListTodo }] : []),
    ...(admin?.id != null ? [{ title: 'mobileNav.personalNotifications', url: '/notifications', icon: Bell }] : []),
  ]
  const serverNavItems = [
    ...(isOwner(admin) && canAccessServerTool(admin, 'terminal')
      ? [
          { title: 'serverTerminal.certificates', url: '/terminal?tool=certificates', icon: Lock },
          { title: 'serverTerminal.releases', url: '/terminal?tool=releases', icon: ArrowUpDown },
        ]
      : []),
    ...(canAccessServerTool(admin, 'terminal') ? [{ title: 'serverTerminal.title', url: '/terminal', icon: Terminal }] : []),
    ...(canAccessServerTool(admin, 'phpmyadmin') ? [{ title: 'phpMyAdmin.title', url: '/phpmyadmin', icon: Database }] : []),
  ]
  return [
    ...(canReadSystem
      ? [
          {
            title: 'dashboard',
            url: '/',
            icon: LayoutDashboardIcon,
          },
        ]
      : []),
    ...(hasPermission(admin, 'users', 'read')
      ? [
          {
            title: 'users',
            url: '/users',
            icon: UsersIcon,
          },
        ]
      : []),
    ...(hasPermission(admin, 'nodes', 'stats')
      ? [
          {
            title: 'statistics',
            url: '/statistics',
            icon: PieChart,
          },
        ]
      : []),
    ...(canReadHosts
      ? [
          {
            title: 'mobileNav.inboundsAndHosts',
            url: '/hosts',
            icon: ListTodo,
          },
        ]
      : []),
    ...(personalNavItems.length ? [{ title: 'mobileNav.personalTools', url: personalNavItems[0].url, icon: Bell, items: personalNavItems, groupOnly: true }] : []),
    ...(canReadGroups
      ? [
          {
            title: 'groups',
            url: '/groups',
            icon: Group,
          },
        ]
      : []),
    ...(canReadAdmins
      ? [
          {
            title: 'admins.title',
            url: '/admins',
            icon: UserCog,
          },
        ]
      : []),
    ...(isOwner(admin)
      ? [
          {
            title: 'adminRoles.title',
            url: '/admin-roles',
            icon: UserKey,
          },
        ]
      : []),
    ...(canReadApiKeys
      ? [{
          title: 'apiKeys.title',
          url: '/api-keys',
          icon: Key,
        }]
      : []),
    ...(nodeNavItems.length > 0
      ? [
          {
            title: 'nodes.title',
            url: nodeNavItems[0].url,
            icon: Share2Icon,
            items: nodeNavItems,
          },
        ]
      : []),
    ...(canReadCores ? [{
      title: 'mobileNav.coreSettings',
      url: '/core-settings/xray',
      icon: Cpu,
      groupOnly: true,
      items: [
        { title: 'mobileNav.xraySettings', url: '/core-settings/xray', icon: Cpu, matchPrefix: true },
        { title: 'mobileNav.wireGuardSettings', url: '/core-settings/wireguard', icon: Network, matchPrefix: true },
      ],
    }] : []),
    ...(serverNavItems.length ? [{ title: 'mobileNav.serverTools', url: serverNavItems[0].url, icon: Terminal, items: serverNavItems, groupOnly: true }] : []),
    ...(templateNavItems.length > 0
      ? [
          {
            title: 'templates.title',
            url: templateNavItems[0].url,
            icon: LayoutTemplate,
            items: templateNavItems,
          },
        ]
      : []),
    ...(canBulkCreateFromTemplate || canBulkUpdateUsers
      ? [
          {
            title: 'bulk.title',
            url: '/bulk',
            icon: Layers,
            items: [
              ...(canBulkCreateFromTemplate
                ? [
                    {
                      title: 'bulk.createUsers',
                      url: '/bulk',
                      icon: UserPlus,
                    },
                  ]
                : []),
              ...(canBulkUpdateUsers
                ? [
                    {
                      title: 'bulk.groups',
                      url: '/bulk/groups',
                      icon: Group,
                    },
                    {
                      title: 'bulk.expireDate',
                      url: '/bulk/expire',
                      icon: Calendar,
                    },
                    {
                      title: 'bulk.dataLimit',
                      url: '/bulk/data',
                      icon: ArrowUpDown,
                    },
                    {
                      title: 'bulk.proxySettings',
                      url: '/bulk/proxy',
                      icon: Lock,
                    },
                  ]
                : []),
            ],
          },
        ]
      : []),
    {
      title: 'settings.title',
      url: '/settings',
      icon: Settings2,
      items: [
        ...(hasPermission(admin, 'settings', 'read_general') && hasPermission(admin, 'settings', 'update')
          ? [
              {
                title: 'settings.general.title',
                url: '/settings/general',
                icon: Settings,
              },
            ]
          : []),
        ...(hasPermission(admin, 'settings', 'read') && hasPermission(admin, 'settings', 'update')
          ? [
              {
                title: 'settings.notifications.title',
                url: '/settings/notifications',
                icon: Bell,
              },
              {
                title: 'settings.subscriptions.title',
                url: '/settings/subscriptions',
                icon: ListTodo,
              },
              {
                title: 'settings.hwid.title',
                url: '/settings/hwid',
                icon: Fingerprint,
              },
              {
                title: 'settings.telegram.title',
                url: '/settings/telegram',
                icon: Send,
              },
              {
                title: 'settings.webhook.title',
                url: '/settings/webhook',
                icon: Webhook,
              },
              {
                title: 'settings.cleanup.title',
                url: '/settings/cleanup',
                icon: Database,
              },
            ]
          : []),
        {
          title: 'theme.title',
          url: '/settings/theme',
          icon: Palette,
        },
      ],
    },
  ]
}
