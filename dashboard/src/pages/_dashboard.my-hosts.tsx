import { Globe as HostIcon } from 'lucide-react'
import { Summary } from '@/components/layout/summary'
import PageHeader from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { VariablesPopover } from '@/components/ui/variables-popover'
import { useAdmin } from '@/hooks/use-admin'
import { orvalFetcher } from '@/service/http'
import { canManageMyHosts } from '@/utils/rbac'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

type MyHost = { id: number; original_name: string; name: string | null }

function HostNameEditor({ host, queryKey }: { host: MyHost; queryKey: readonly unknown[] }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [name, setName] = useState(host.name ?? '')
  const save = useMutation({
    mutationFn: (value: string) => orvalFetcher<void>(`/api/host/mine/${host.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: value }),
    }),
    onSuccess: (_, value) => {
      queryClient.setQueryData<MyHost[]>(queryKey, hosts => hosts?.map(item => item.id === host.id ? { ...item, name: value || null } : item))
      setName(value)
    },
    onError: () => toast.error(t('myHosts.saveFailed')),
  })

  return (
    <form className="fs-host space-y-2 rounded-lg border bg-card p-4" onSubmit={event => {
      event.preventDefault()
      save.mutate(name.trim())
    }}>
      <div className="flex items-center gap-1">
        <span className="fp-tile"><HostIcon size={17}/></span><Label htmlFor={`my-host-${host.id}`}>{t('myHosts.name')}</Label>
        <VariablesPopover hostNameHelp includeOriginalHostName includeProtocolTransport includeLimitVariables />
      </div>
      <p dir="auto" className="break-all text-sm text-muted-foreground">{host.original_name}</p>
      <div className="flex gap-2">
        <Input id={`my-host-${host.id}`} maxLength={256} placeholder={host.original_name} value={name} onChange={event => setName(event.target.value)} />
        <Button type="submit" disabled={save.isPending || name.trim() === (host.name ?? '')}>{t('save')}</Button>
      </div>
    </form>
  )
}

export default function MyHostsPage() {
  const { t } = useTranslation()
  const { admin } = useAdmin()
  const queryKey = ['my-hosts', admin?.id] as const
  const { data, isError, isPending } = useQuery({
    queryKey,
    queryFn: ({ signal }) => orvalFetcher<MyHost[]>('/api/host/mine', { signal }),
    enabled: canManageMyHosts(admin),
  })

  return (
    <>
      <PageHeader title={t('myHosts.title')} description={t('myHosts.description')} />
      {data&&<div className="px-4"><Summary values={{hosts:data.length,custom:data.filter(h=>h.name?.trim()).length,original:data.filter(h=>!h.name?.trim()).length}}/></div>}
      <div className="grid gap-3 p-4 md:grid-cols-2">
        {isPending && <p role="status">{t('loading')}</p>}
        {isError && <p role="alert">{t('myHosts.loadFailed')}</p>}
        {data?.map(host => <HostNameEditor key={host.id} host={host} queryKey={queryKey} />)}
      </div>
    </>
  )
}
