import PageHeader from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { useAdmin } from '@/hooks/use-admin'
import { getGetCurrentAdminQueryKey, type AdminDetails, type UserNotificationEnable } from '@/service/api'
import { orvalFetcher } from '@/service/http'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Activity, Bell, HardDrive, Send, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

const notifications = {
  create: 'create',
  modify: 'modify',
  delete: 'delete',
  status_change: 'statusChange',
  reset_data_usage: 'resetDataUsage',
  data_reset_by_next: 'dataResetByNext',
  subscription_revoked: 'subscriptionRevoked',
} as const

type NotificationKey = keyof typeof notifications
const allKeys = Object.keys(notifications) as NotificationKey[]
const groups = [
  { title: 'accounts', Icon: UserRound, keys: ['create', 'modify', 'delete'] },
  { title: 'subscription', Icon: Activity, keys: ['status_change', 'subscription_revoked'] },
  { title: 'usage', Icon: HardDrive, keys: ['reset_data_usage', 'data_reset_by_next'] },
] as const

function NotificationPreferences({ admin }: { admin: AdminDetails }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [values, setValues] = useState<UserNotificationEnable>({})
  const saved = (key: NotificationKey) => admin.notification_enable?.[key] ?? true
  const enabled = (key: NotificationKey) => values[key] ?? saved(key)
  const enabledCount = allKeys.filter(enabled).length
  const changes = allKeys.filter(key => enabled(key) !== saved(key))
  const save = useMutation({
    mutationFn: (settings: UserNotificationEnable) => orvalFetcher<UserNotificationEnable>('/api/admin/me/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    }),
    onSuccess: settings => {
      queryClient.setQueryData<AdminDetails>(getGetCurrentAdminQueryKey(), previous => previous && { ...previous, notification_enable: settings })
      setValues({})
    },
  })
  const edit = (next: UserNotificationEnable) => {
    save.reset()
    setValues(next)
  }
  const setAll = (value: boolean) => edit(Object.fromEntries(allKeys.map(key => [key, value])))

  return (
    <>
      <PageHeader title={t('mobileNav.personalNotifications')} description={t('mobileNav.personalNotificationsHelp')} />
      <form className="mx-auto w-full max-w-5xl space-y-4 p-4 sm:p-6" onSubmit={event => {
        event.preventDefault()
        if (changes.length && !save.isPending) {
          save.mutate(Object.fromEntries(changes.map(key => [key, enabled(key)])))
        }
      }}>
        <div className="grid gap-3 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Bell className="size-4" aria-hidden="true" />{t('personalNotifications.enabledTypes')}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xl font-semibold tabular-nums" aria-live="polite">{enabledCount} / {allKeys.length}</p>
              <div aria-hidden className="fp-segments">{allKeys.map(key=><i key={key} data-active={enabled(key)}/>)}</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" disabled={save.isPending || enabledCount === allKeys.length} onClick={() => setAll(true)}>{t('personalNotifications.enableAll')}</Button>
                <Button type="button" variant="outline" size="sm" disabled={save.isPending || enabledCount === 0} onClick={() => setAll(false)}>{t('personalNotifications.disableAll')}</Button>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Send className="size-4" aria-hidden="true" />{t('personalNotifications.delivery')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {[{ label: 'Telegram', configured: Boolean(admin.telegram_id) }, { label: 'Discord', configured: Boolean(admin.discord_webhook) }].map(channel => (
                <div key={channel.label} className="flex justify-between gap-2">
                  <span>{channel.label}</span>
                  <span className="text-muted-foreground">{t(channel.configured ? 'personalNotifications.configured' : 'personalNotifications.notConfigured')}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-3 lg:grid-cols-3">
          {groups.map(({ title, Icon, keys }) => (
            <Card key={title} className="fp-channel">
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Icon className="size-4" aria-hidden="true" />{t(`personalNotifications.${title}`)}</CardTitle>
              </CardHeader>
              <CardContent className="divide-y">
                {keys.map(key => (
                  <label key={key} className="flex min-h-11 cursor-pointer items-center justify-between gap-3 py-2 text-sm">
                    <span>{t(`settings.notifications.subPermissions.${notifications[key]}`)}</span>
                    <Checkbox checked={enabled(key)} disabled={save.isPending} onCheckedChange={value => edit({ ...values, [key]: value === true })} />
                  </label>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3">
          <p role={save.isError ? 'alert' : 'status'} className={save.isError ? 'text-sm text-destructive' : 'text-muted-foreground text-sm'}>
            {save.isError ? t('mobileNav.personalNotificationsError') : save.isSuccess ? t('personalNotifications.saved') : changes.length ? t('personalNotifications.unsaved') : ''}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" disabled={!changes.length || save.isPending} onClick={() => edit({})}>{t('personalNotifications.discard')}</Button>
            <Button type="submit" disabled={!changes.length || save.isPending}>{t(save.isPending ? 'saving' : 'save')}</Button>
          </div>
        </div>
      </form>
    </>
  )
}

export default function PersonalNotificationsPage() {
  const { admin } = useAdmin()
  return admin?.id != null ? <NotificationPreferences key={admin.id} admin={admin} /> : null
}
