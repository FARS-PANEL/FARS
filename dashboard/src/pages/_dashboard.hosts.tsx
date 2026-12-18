import MainSection from '@/features/hosts/components/hosts-list'
import { mapHostTransportSettingsForApi, type HostFormValues } from '@/features/hosts/forms/host-form'
import PageHeader from '@/components/layout/page-header'
import { Separator } from '@/components/ui/separator'
import { BaseHost, createHost, CreateHost, getGetHostsQueryKey, getHosts, useGetInboundDetails, useGetCoresSimple, modifyHost, MultiplexProtocol, ProxyHostALPN, ProxyHostFingerprint, Xudp } from '@/service/api'
import { useAdmin } from '@/hooks/use-admin'
import { hasPermission } from '@/utils/rbac'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { lazy, Suspense, useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { useCommandCreate } from '@/hooks/use-command-create'

const AddInboundDialog = lazy(() => import('@/features/hosts/dialogs/add-inbound-dialog'))

export default function HostsPage() {
  const { admin } = useAdmin()
  const [params, setParams] = useSearchParams()
  const canReadInbounds = hasPermission(admin, 'system', 'read')
  const showInbounds = canReadInbounds && params.get('tab') !== 'hosts'
  const inbounds = useGetInboundDetails({ query: { enabled: showInbounds } })
  const [inboundSearch, setInboundSearch] = useState('')
  const canEditXray = hasPermission(admin, 'cores', 'read') && hasPermission(admin, 'cores', 'update')
  const canCreateXray = hasPermission(admin, 'cores', 'create')
  const [targetCoreId, setTargetCoreId] = useState<number>()
  const xrayCoresQuery = useGetCoresSimple({ all: true }, { query: { enabled: showInbounds && (canEditXray || canCreateXray) } })
  const xrayCores = xrayCoresQuery.data?.cores.filter(core => core.type == null || core.type === 'xray') ?? []
  const targetCore = xrayCores.find(core => core.id === targetCoreId) ?? xrayCores[0]
  const canAddInbound = targetCore ? canEditXray : canCreateXray && xrayCoresQuery.isSuccess
  const [addingInboundTo, setAddingInboundTo] = useState<number | null>()
  const closeAddInbound = useCallback(() => setAddingInboundTo(undefined), [])
  const canCreateHosts = hasPermission(admin, 'hosts', 'create')
  const canUpdateHosts = hasPermission(admin, 'hosts', 'update')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingHost, setEditingHost] = useState<BaseHost | null>(null)
  const { data, refetch, isFetching } = useQuery({
    queryKey: getGetHostsQueryKey(),
    queryFn: () => getHosts(),
  })
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  const handleDialogOpen = (open: boolean) => {
    setIsDialogOpen(open)
    if (!open) {
      setEditingHost(null)
    }
  }

  const handleCreateClick = useCallback(() => {
    if (!canCreateHosts) return
    setEditingHost(null)
    setIsDialogOpen(true)
  }, [canCreateHosts])

  useCommandCreate('host', handleCreateClick)

  const onAddHost = (open: boolean) => {
    setIsDialogOpen(open)
  }

  const handleSubmit = async (formData: HostFormValues) => {
    try {
      if (editingHost?.id && !canUpdateHosts) {
        toast.error(t('permissionDenied', { defaultValue: 'Permission denied' }))
        return { status: 403 }
      }
      if (!editingHost?.id && !canCreateHosts) {
        toast.error(t('permissionDenied', { defaultValue: 'Permission denied' }))
        return { status: 403 }
      }

      // Check if all protocols are set to none
      const allProtocolsNone =
        formData.mux_settings &&
        (!formData.mux_settings.sing_box?.protocol || formData.mux_settings.sing_box.protocol === 'none') &&
        (!formData.mux_settings.clash?.protocol || formData.mux_settings.clash.protocol === 'none') &&
        !formData.mux_settings.xray?.concurrency

      // If creating a new host, set priority to max+1 (or 0 if no hosts exist yet)
      let priority = formData.priority
      if (!editingHost?.id) {
        const maxPriority = data && data.length > 0 ? Math.max(...data.map(h => h.priority ?? 0)) : -1
        priority = maxPriority + 1
      }

      const { ech_config_list, ech_query_strategy, mihomo_ech_config, mihomo_ech_query_server_name, sing_box_ech_config, sing_box_ech_query_server_name, ...hostFields } = formData
      const ech =
        ech_config_list || ech_query_strategy || mihomo_ech_config || mihomo_ech_query_server_name || sing_box_ech_config || sing_box_ech_query_server_name
          ? {
              xray:
                ech_config_list || ech_query_strategy
                  ? {
                      config_list: ech_config_list || undefined,
                      query_strategy: ech_query_strategy || undefined,
                    }
                  : undefined,
              mihomo:
                mihomo_ech_config || mihomo_ech_query_server_name
                  ? {
                      config: mihomo_ech_config || undefined,
                      query_server_name: mihomo_ech_query_server_name || undefined,
                    }
                  : undefined,
              sing_box:
                sing_box_ech_config || sing_box_ech_query_server_name
                  ? {
                      config: sing_box_ech_config || undefined,
                      query_server_name: sing_box_ech_query_server_name || undefined,
                    }
                  : undefined,
            }
          : undefined

      // Convert HostFormValues to CreateHost type
      const hostData: CreateHost = {
        ...hostFields,
        priority,
        alpn: formData.alpn as ProxyHostALPN[] | undefined,
        fingerprint: formData.fingerprint as ProxyHostFingerprint | undefined,
        ech,
        pinned_peer_cert_sha256: formData.pinned_peer_cert_sha256 || undefined,
        verify_peer_cert_by_name: formData.verify_peer_cert_by_name && formData.verify_peer_cert_by_name.length > 0 ? formData.verify_peer_cert_by_name : undefined,
        vless_route: formData.vless_route || undefined,
        transport_settings: mapHostTransportSettingsForApi(formData.transport_settings),
        mux_settings: allProtocolsNone
          ? undefined
          : formData.mux_settings
            ? {
                ...formData.mux_settings,
                sing_box: formData.mux_settings.sing_box
                  ? {
                      enable: formData.mux_settings.sing_box.enable || false,
                      protocol: formData.mux_settings.sing_box.protocol === 'none' ? undefined : (formData.mux_settings.sing_box.protocol as MultiplexProtocol),
                      max_connections: formData.mux_settings.sing_box.max_connections || undefined,
                      max_streams: formData.mux_settings.sing_box.max_streams || undefined,
                      min_streams: formData.mux_settings.sing_box.min_streams || undefined,
                      padding: formData.mux_settings.sing_box.padding || undefined,
                      brutal: formData.mux_settings.sing_box.brutal || undefined,
                    }
                  : undefined,
                clash: formData.mux_settings.clash
                  ? {
                      enable: formData.mux_settings.clash.enable || false,
                      protocol: formData.mux_settings.clash.protocol === 'none' ? undefined : (formData.mux_settings.clash.protocol as MultiplexProtocol),
                      max_connections: formData.mux_settings.clash.max_connections || undefined,
                      max_streams: formData.mux_settings.clash.max_streams || undefined,
                      min_streams: formData.mux_settings.clash.min_streams || undefined,
                      padding: formData.mux_settings.clash.padding || undefined,
                      brutal: formData.mux_settings.clash.brutal || undefined,
                      statistic: formData.mux_settings.clash.statistic || undefined,
                      only_tcp: formData.mux_settings.clash.only_tcp || undefined,
                    }
                  : undefined,
                xray: formData.mux_settings.xray
                  ? {
                      enabled: formData.mux_settings.xray.enabled || false,
                      concurrency: formData.mux_settings.xray.concurrency || undefined,
                      xudp_concurrency: formData.mux_settings.xray.xudp_concurrency || undefined,
                      xudp_proxy_udp_443: formData.mux_settings.xray.xudp_proxy_443 === 'none' ? undefined : (formData.mux_settings.xray.xudp_proxy_443 as Xudp),
                    }
                  : undefined,
              }
            : undefined,
        fragment_settings: (() => {
          const xraySettings = formData.fragment_settings?.xray
            ? {
                packets: formData.fragment_settings.xray.packets || '',
                length: formData.fragment_settings.xray.length || '',
                interval: formData.fragment_settings.xray.interval || '',
              }
            : undefined

          const singboxSettings = formData.fragment_settings?.sing_box?.fragment
            ? {
                fragment: formData.fragment_settings.sing_box.fragment,
                fragment_fallback_delay: formData.fragment_settings.sing_box.fragment_fallback_delay || undefined,
                record_fragment: formData.fragment_settings.sing_box.record_fragment || undefined,
              }
            : undefined

          if (xraySettings || singboxSettings) {
            return {
              xray: xraySettings,
              sing_box: singboxSettings,
            }
          }
          return undefined
        })(),
        noise_settings: formData.noise_settings?.xray
          ? {
              xray: formData.noise_settings.xray.map(noise => ({
                type: noise.type,
                packet: noise.packet,
                delay: noise.delay,
                apply_to: noise.apply_to,
              })),
            }
          : undefined,
      }

      if (editingHost?.id) {
        await modifyHost(editingHost.id, hostData)
      } else {
        await createHost(hostData)
      }
      await queryClient.invalidateQueries({ queryKey: getGetHostsQueryKey() })
      return { status: 200 }
    } catch (error: any) {
      console.error('Error submitting host:', error)
      console.error('Error response:', error?.response)
      console.error('Error data:', error?.response?._data)

      let errorMessage = ''
      let errorField = ''

      if (error?.response?._data) {
        const apiError = error.response._data

        if (typeof apiError === 'string') {
          errorMessage = apiError
        } else if (apiError?.detail) {
          if (Array.isArray(apiError.detail)) {
            // Get first error message from array
            const firstError = apiError.detail[0]
            errorField = firstError?.loc?.[1] || ''
            errorMessage = firstError?.msg || 'Validation error'
          } else if (typeof apiError.detail === 'string') {
            errorMessage = apiError.detail
          } else if (typeof apiError.detail === 'object') {
            // Get first error message from object
            const firstError = Object.entries(apiError.detail)[0]
            errorField = firstError[0]
            errorMessage = typeof firstError[1] === 'string' ? firstError[1] : t('validation.invalid', { field: firstError[0] })
          } else if (typeof apiError.detail === 'string' && !Array.isArray(apiError.detail)) {
            toast.error(apiError.detail)
          } else {
            errorMessage = 'Validation error'
          }
        } else if (apiError?.message) {
          errorMessage = apiError.message
        } else {
          errorMessage = t('hosts.genericError', { defaultValue: 'An unexpected error occurred' })
        }
      } else {
        errorMessage = error?.message || t('hosts.genericError', { defaultValue: 'An error occurred' })
      }

      // Show error message in toast with field name if available
      const toastMessage = errorField ? `${errorField}: ${errorMessage}` : errorMessage
      toast.error(toastMessage)
      return { status: 500 }
    }
  }

  return (
    <div className="flex w-full flex-col items-start gap-2 pb-8">
      <div className="w-full transform-gpu">
        <PageHeader
          title="mobileNav.inboundsAndHosts"
          description="manageHosts"
          buttonIcon={!showInbounds && canCreateHosts ? Plus : undefined}
          buttonText={!showInbounds && canCreateHosts ? 'hostsDialog.addHost' : undefined}
          onButtonClick={!showInbounds && canCreateHosts ? handleCreateClick : undefined}
        />
        <Separator />
      </div>

      <div className="w-full p-4">
        {canReadInbounds && (
          <div className="mb-4 flex gap-2" aria-label={t('mobileNav.inboundsAndHosts')}>
            <button type="button" className="rounded-md border px-4 py-2 aria-pressed:bg-primary aria-pressed:text-primary-foreground" aria-pressed={showInbounds} onClick={() => setParams({ tab: 'inbounds' })}>{t('mobileNav.inbounds')}</button>
            <button type="button" className="rounded-md border px-4 py-2 aria-pressed:bg-primary aria-pressed:text-primary-foreground" aria-pressed={!showInbounds} onClick={() => setParams({ tab: 'hosts' })}>{t('hosts')}</button>
          </div>
        )}
        {showInbounds ? (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {canEditXray && xrayCores.length > 0 && (
                <select
                  aria-label={t('mobileNav.inboundCore', { defaultValue: 'Xray core' })}
                  className="min-w-0 max-w-full rounded-md border bg-background px-3 py-2"
                  value={targetCore?.id}
                  onChange={event => setTargetCoreId(Number(event.target.value))}
                >
                  {xrayCores.map(core => <option key={core.id} value={core.id}>{core.name}</option>)}
                </select>
              )}
              {(canEditXray || canCreateXray) && xrayCoresQuery.isError && (
                <button type="button" className="rounded-md border px-3 py-2" onClick={() => void xrayCoresQuery.refetch()}>
                  {t('mobileNav.retryInboundCores', { defaultValue: 'Retry loading Xray cores' })}
                </button>
              )}
              <input aria-label={t('search', { defaultValue: 'Search' })} placeholder={t('search', { defaultValue: 'Search' })} className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2" value={inboundSearch} onChange={event => setInboundSearch(event.target.value)} />
            </div>
            {(canAddInbound || hasPermission(admin, 'cores', 'read')) && (
              <div className="flex items-stretch justify-end gap-2">
                {canAddInbound && (
                  <button type="button" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-primary px-3 py-2 text-center text-sm font-medium text-primary-foreground sm:px-4" onClick={() => setAddingInboundTo(targetCore?.id ?? null)}>
                    <Plus className="size-4 shrink-0" aria-hidden="true" />
                    {t('mobileNav.addInbound', { defaultValue: 'Add inbound' })}
                  </button>
                )}
                {hasPermission(admin, 'cores', 'read') && (
                  <Link className="inline-flex min-h-10 items-center justify-center rounded-md border border-primary/40 px-3 py-2 text-center text-sm font-medium text-primary hover:bg-primary/10 sm:px-4" to="/core-settings/xray">
                    {t('mobileNav.xraySettings')}
                  </Link>
                )}
              </div>
            )}
            {addingInboundTo !== undefined && (
              <Suspense fallback={<p role="status">{t('loading')}</p>}>
                <AddInboundDialog coreId={addingInboundTo} onClose={closeAddInbound} />
              </Suspense>
            )}
            {inbounds.isPending ? <p role="status">{t('loading', { defaultValue: 'Loading…' })}</p> : inbounds.isError ? <p role="alert">{t('mobileNav.inboundsError')}</p> : (
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full text-start text-sm">
                  <thead><tr className="bg-muted"><th className="p-3 text-start">{t('name', { defaultValue: 'Name' })}</th><th className="p-3 text-start">{t('protocol', { defaultValue: 'Protocol' })}</th><th className="p-3 text-start">{t('network', { defaultValue: 'Network' })}</th></tr></thead>
                  <tbody>{(inbounds.data ?? []).filter(item => [item.tag, item.protocol, item.network].some(value => value?.toLowerCase().includes(inboundSearch.trim().toLowerCase()))).map(item => (
                    <tr className="border-t" key={item.tag}><td className="p-3"><bdi>{item.tag}</bdi></td><td className="p-3">{item.protocol}</td><td className="p-3">{item.network || '—'}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>
        ) : (
        <MainSection
          data={data}
          isDialogOpen={isDialogOpen}
          onDialogOpenChange={handleDialogOpen}
          onAddHost={onAddHost}
          onSubmit={handleSubmit}
          editingHost={editingHost}
          setEditingHost={setEditingHost}
          onRefresh={refetch}
          isRefreshing={isFetching}
          canCreate={canCreateHosts}
          canUpdate={canUpdateHosts}
        />
        )}
      </div>
    </div>
  )
}
