import PageHeader from '@/components/layout/page-header'
import PageTransition from '@/components/layout/page-transition'
import { useAdmin } from '@/hooks/use-admin'
import { getDocsUrl } from '@/utils/docs-url'
import { hasPermission } from '@/utils/rbac'
import { Plus } from 'lucide-react'
import { createElement, useCallback } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { useCommandCreate } from '@/hooks/use-command-create'

const Settings = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { admin } = useAdmin()
  const canCreateNodes = hasPermission(admin, 'nodes', 'create')
  const canCreateCores = hasPermission(admin, 'cores', 'create')
  const isCoreEditorPage = /^\/nodes\/cores\/[^/]+$/.test(location.pathname)

  const handleCreateNode = useCallback(() => {
    if (!canCreateNodes) return
    window.dispatchEvent(new CustomEvent('openNodeDialog'))
  }, [canCreateNodes])

  const handleCreateCore = useCallback(() => {
    if (!canCreateCores) return
    navigate('/nodes/cores/new')
  }, [canCreateCores, navigate])

  useCommandCreate('node', handleCreateNode)
  useCommandCreate('core', handleCreateCore)

  const getPageHeaderProps = () => {
    if (location.pathname.startsWith('/nodes/cores')) {
      return {
        title: 'settings.cores.title',
        description: 'settings.cores.description',
        buttonIcon: canCreateCores ? Plus : undefined,
        buttonText: canCreateCores ? 'settings.cores.addCore' : undefined,
        onButtonClick: canCreateCores
          ? () => {
              navigate('/nodes/cores/new')
            }
          : undefined,
      }
    }
    if (location.pathname === '/nodes/wireguard') {
      return {
        title: 'nodes.wireguard.title',
        description: 'nodes.wireguard.description',
        buttonIcon: undefined,
        buttonText: undefined,
        onButtonClick: undefined,
      }
    }

    return {
      title: 'nodes.title',
      description: 'manageNodes',
      buttonIcon: canCreateNodes ? Plus : undefined,
      buttonText: canCreateNodes && !admin?.role?.is_owner ? 'nodes.addNode' : undefined,
      onButtonClick: canCreateNodes
        ? () => {
            const event = new CustomEvent('openNodeDialog')
            window.dispatchEvent(event)
          }
        : undefined,
    }
  }

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-start gap-0">
      {!isCoreEditorPage && (
        <PageTransition isContentTransition={true}>
          <PageHeader {...getPageHeaderProps()} tutorialUrl={getDocsUrl(location.pathname)} />
        </PageTransition>
      )}
      {admin?.role?.is_owner && location.pathname.replace(/\/$/, '') === '/nodes' && createElement('fars-node-actions')}
      <div className="flex min-h-0 w-full flex-1 flex-col">
        <PageTransition isContentTransition={true} className="flex min-h-0 flex-1 flex-col">
          <Outlet />
        </PageTransition>
      </div>
    </div>
  )
}

export default Settings
