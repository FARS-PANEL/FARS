import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { XrayInboundsSection } from '@/features/core-editor/components/xray/xray-inbounds-section'
import { profileToPersistedConfig } from '@/features/core-editor/kit/xray-adapter'
import { useCoreEditorStore } from '@/features/core-editor/state/core-editor-store'
import { createCoreConfig, getCoreConfig, getGetCoreConfigQueryKey, getGetInboundDetailsQueryKey, modifyCoreConfig } from '@/service/api'

export default function AddInboundDialog({ coreId, onClose }: { coreId: number | null; onClose: () => void }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const editor = useCoreEditorStore.getState()
    async function loadCore() {
      if (coreId === null) {
        editor.initNew('xray', 'Xray')
      } else {
        const core = await getCoreConfig(coreId, { signal: controller.signal })
        if (controller.signal.aborted) return
        if (core.type != null && core.type !== 'xray') throw new Error('The selected core is no longer an Xray core.')
        editor.initFromCore(core)
      }
      setReady(true)
    }
    void loadCore().catch(() => {
      if (controller.signal.aborted) return
      toast.error(t('coreEditor.loadFailed', { defaultValue: 'Could not load this core.' }))
      onClose()
    })
    return () => {
      controller.abort()
      editor.reset()
    }
  }, [coreId, onClose, t])

  if (!ready) return <p role="status">{t('loading')}</p>

  return (
    <XrayInboundsSection addOnly={{
      onClose,
      onSave: async inbound => {
        try {
          const { xrayProfile } = useCoreEditorStore.getState()
          if (!xrayProfile) return
          const config = profileToPersistedConfig({ ...xrayProfile, inbounds: [...xrayProfile.inbounds, inbound] })
          if (coreId === null) {
            await createCoreConfig({ name: 'Xray', type: 'xray', config, exclude_inbound_tags: [], fallbacks_inbound_tags: [] })
          } else {
            // Merge just the new inbound into the latest configuration, preserving raw options and other edits.
            const core = await getCoreConfig(coreId)
            if (core.type != null && core.type !== 'xray') throw new Error('The selected core is no longer an Xray core.')
            const existing = Array.isArray(core.config.inbounds) ? core.config.inbounds : []
            if (existing.some(item => item?.tag === inbound.tag)) {
              throw new Error(t('coreEditor.inbound.tagExists', { defaultValue: 'An inbound with this name already exists.' }))
            }
            const compiled = Array.isArray(config.inbounds) ? config.inbounds.find(item => item?.tag === inbound.tag) : undefined
            if (!compiled) throw new Error(t('coreEditor.validationErrors', { defaultValue: 'Validation errors' }))
            await modifyCoreConfig(coreId, {
              name: core.name,
              type: 'xray',
              config: { ...core.config, inbounds: [...existing, compiled] },
              exclude_inbound_tags: core.exclude_inbound_tags,
              fallbacks_inbound_tags: core.fallbacks_inbound_tags,
            }, { restart_nodes: true })
            void queryClient.invalidateQueries({ queryKey: getGetCoreConfigQueryKey(coreId) })
          }
          void queryClient.invalidateQueries({ queryKey: getGetInboundDetailsQueryKey() })
          void queryClient.invalidateQueries({ queryKey: ['/api/cores'] })
          void queryClient.invalidateQueries({ queryKey: ['/api/cores/simple'] })
          toast.success(t('success', { defaultValue: 'Success' }))
          onClose()
        } catch (error) {
          const detail = (error as { data?: { detail?: unknown } })?.data?.detail
          toast.error(typeof detail === 'string' ? detail : error instanceof Error ? error.message : t('error'))
          throw error
        }
      },
    }} />
  )
}
