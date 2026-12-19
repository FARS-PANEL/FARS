import { CoresOverview } from '@/components/layout/detail'
import { useCallback, useMemo, useState } from 'react'
import Cores from '@/features/nodes/components/cores/cores-list'
import { useGetAllCores, useDeleteCoreConfig, useCreateCoreConfig } from '@/service/api'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useParams, useSearchParams } from 'react-router'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { LoaderButton } from '@/components/ui/loader-button'
import { useQueryClient } from '@tanstack/react-query'
import { AlertTriangle } from 'lucide-react'
import { useAdmin } from '@/hooks/use-admin'
import { hasPermission } from '@/utils/rbac'
import { translateHtml } from '@/utils/html-translation'

export default function CoresIndexPage() {
  const { admin } = useAdmin()
  const canCreateCores = hasPermission(admin, 'cores', 'create')
  const canUpdateCores = hasPermission(admin, 'cores', 'update')
  const canDeleteCores = hasPermission(admin, 'cores', 'delete')
  const { data: coresData, isLoading, isFetching, refetch } = useGetAllCores({})
  const queryClient = useQueryClient()
  const deleteCoreConfig = useDeleteCoreConfig()
  const createCoreMutation = useCreateCoreConfig()
  const { t } = useTranslation()
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [coreToDelete, setCoreToDelete] = useState<string | null>(null)
  const [coreIdToDelete, setCoreIdToDelete] = useState<number | null>(null)

  const handleDuplicateCore = useCallback(
    (coreId: string | number) => {
      if (!canCreateCores) return

      const numericCoreId = Number(coreId)
      const coreToDuplicate = coresData?.cores?.find(core => core.id === numericCoreId)

      if (!coreToDuplicate) {
        toast.error(t('settings.cores.coreNotFound'))
        return
      }

      try {
        const newCore = {
          ...coreToDuplicate,
          id: undefined,
          name: `${coreToDuplicate.name} (Copy)`,
        }

        createCoreMutation.mutateAsync(
          {
            data: newCore,
          },
          {
            onSuccess: () => {
              toast.success(
                t('settings.cores.duplicateSuccess', {
                  name: coreToDuplicate.name,
                }),
              )
              queryClient.invalidateQueries({ queryKey: ['/api/cores'] })
              queryClient.invalidateQueries({ queryKey: ['/api/cores/simple'] })
            },
            onError: error => {
              toast.error(
                error.message ||
                  t('settings.cores.duplicateFailed', {
                    name: coreToDuplicate.name,
                  }),
              )
            },
          },
        )
      } catch {
        toast.error(
          t('settings.cores.duplicateFailed', {
            name: coreToDuplicate.name,
          }),
        )
      }
    },
    [canCreateCores, coresData?.cores, createCoreMutation, queryClient, t],
  )

  const handleDeleteCore = useCallback(
    (coreName: string, coreId: number) => {
      if (!canDeleteCores) return
      setCoreToDelete(coreName)
      setCoreIdToDelete(coreId)
      setDeleteDialogOpen(true)
    },
    [canDeleteCores],
  )

  const confirmDeleteCore = useCallback(() => {
    if (!canDeleteCores || !coreToDelete || coreIdToDelete === null) return

    deleteCoreConfig.mutate(
      {
        coreId: coreIdToDelete,
        params: { restart_nodes: true },
      },
      {
        onSuccess: () => {
          toast.success(
            t('settings.cores.deleteSuccess', {
              name: `Core ${coreToDelete}`,
            }),
          )
          setDeleteDialogOpen(false)
          setCoreToDelete(null)
          queryClient.invalidateQueries({ queryKey: ['/api/cores'] })
          queryClient.invalidateQueries({ queryKey: ['/api/cores/simple'] })
        },
        onError: (error: any) => {
          let errorMessage = t('settings.cores.deleteFailed', {
            name: `Core ${coreToDelete}`,
          })

          const responseData = error?.response?._data || error?.response?.data || error?.data
          if (responseData?.detail) {
            if (typeof responseData.detail === 'string') {
              errorMessage = responseData.detail
            } else if (Array.isArray(responseData.detail) && responseData.detail.length > 0) {
              errorMessage = responseData.detail[0]?.msg || responseData.detail[0] || errorMessage
            }
          } else if (error?.message) {
            errorMessage = error.message
          }

          toast.error(errorMessage)
          setDeleteDialogOpen(false)
          setCoreToDelete(null)
        },
      },
    )
  }, [canDeleteCores, coreToDelete, coreIdToDelete, deleteCoreConfig, queryClient, t])

  const handleDeleteDialogClose = useCallback(() => {
    setDeleteDialogOpen(false)
    setCoreToDelete(null)
    setCoreIdToDelete(null)
  }, [])

  const [params] = useSearchParams()
  const { protocol } = useParams()
  const type = protocol === 'wireguard' ? 'wg' : protocol === 'xray' ? 'xray' : params.get('type')
  const cores = useMemo(
    () => (coresData?.cores ?? []).filter(core => type === 'wg' ? core.type === 'wg' : type !== 'xray' || core.type == null || core.type === 'xray'),
    [coresData?.cores, type],
  )

  if (protocol && protocol !== 'xray' && protocol !== 'wireguard') return <Navigate to="/core-settings/xray" replace />

  return (
    <div className="flex flex-col px-4">
      {protocol && (
        <div className="flex flex-wrap items-center justify-between gap-3 py-4">
          <h1 className="text-xl font-semibold">{t(protocol === 'xray' ? 'mobileNav.xraySettings' : 'mobileNav.wireGuardSettings')}</h1>
          {canCreateCores && <Link className="rounded-md bg-primary px-4 py-2 text-primary-foreground" to="new">{t('settings.cores.addCore')}</Link>}
        </div>
      )}
      {coresData && <CoresOverview types={(coresData.cores ?? []).map(core=>core.type)}/>}
      {type === 'wg' && <Link className="mb-3 w-fit rounded-md border px-3 py-2" to="/nodes/wireguard">
        {t('nodes.wireguard.title', { defaultValue: 'WireGuard address pools' })}
      </Link>}
      <Cores
        key={type ?? 'all'}
        cores={cores}
        isLoading={isLoading}
        isFetching={isFetching}
        refetch={refetch}
        settingsPath={protocol ? `/core-settings/${protocol}` : undefined}
        settingsKind={protocol ? (type === 'wg' ? 'wg' : 'xray') : undefined}
        onDuplicateCore={canCreateCores ? handleDuplicateCore : undefined}
        onDeleteCore={canDeleteCores ? handleDeleteCore : undefined}
        canCreate={canCreateCores}
        canUpdate={canUpdateCores}
        canDelete={canDeleteCores}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={handleDeleteDialogClose}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="text-destructive h-5 w-5" />
              {t('settings.cores.delete')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              <span dangerouslySetInnerHTML={{ __html: translateHtml(t, 'core.deleteConfirm', { name: coreToDelete }) }} />
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleDeleteDialogClose} disabled={deleteCoreConfig.isPending}>
              {t('cancel')}
            </AlertDialogCancel>
            <LoaderButton variant="destructive" onClick={confirmDeleteCore} disabled={deleteCoreConfig.isPending} isLoading={deleteCoreConfig.isPending} loadingText={t('removing')}>
              {t('delete')}
            </LoaderButton>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
