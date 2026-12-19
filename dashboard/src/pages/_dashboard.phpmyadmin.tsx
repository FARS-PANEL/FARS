import { Summary } from '@/components/layout/summary'
import { useEffect, useRef } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Database } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAdmin } from '@/hooks/use-admin'
import { fetcher } from '@/service/http'
import { canAccessServerTool, firstAllowedRoute } from '@/utils/rbac'

export default function PhpMyAdminPage() {
  const { t } = useTranslation()
  const { admin } = useAdmin()
  const allowed = canAccessServerTool(admin, 'phpmyadmin')
  const { data, isPending, isError } = useQuery({
    queryKey: ['phpmyadmin', admin?.id],
    queryFn: ({ signal }) => fetcher<{ supported: boolean; url: string | null }>('/api/system/phpmyadmin', { signal }),
    enabled: allowed,
    staleTime: 0,
    gcTime: 0,
  })

  const form = useRef<HTMLFormElement>(null)
  const submittedTicket = useRef<string>(null)
  const attemptedOrigin = useRef<string>(null)
  const login = useMutation({
    mutationFn: (_endpoint: string) => fetcher<{ ticket: string }>('/api/system/phpmyadmin/ticket', { method: 'POST' }),
  })
  const { mutate, reset } = login
  const url = allowed && !isError && data?.supported ? data.url : null
  const endpoint = url && new URL(url).origin !== window.location.origin ? url : null
  const ticket = endpoint && login.variables === endpoint ? login.data?.ticket : undefined

  useEffect(() => {
    if (!endpoint) {
      if (attemptedOrigin.current) {
        attemptedOrigin.current = null
        reset()
      }
      return
    }
    if (attemptedOrigin.current !== endpoint) {
      attemptedOrigin.current = endpoint
      mutate(endpoint)
    }
  }, [endpoint, mutate, reset])

  useEffect(() => {
    if (ticket && form.current && submittedTicket.current !== ticket) {
      submittedTicket.current = ticket
      form.current.submit()
    }
  }, [ticket])

  if (!allowed) return <Navigate to={firstAllowedRoute(admin)} replace />

  return (
    <div className="p-4 sm:p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="size-5" aria-hidden="true" />
            {t('phpMyAdmin.title')}
          </CardTitle>
          <CardDescription>{t('phpMyAdmin.description')}</CardDescription>
        </CardHeader>
        <CardContent>
 <Summary values={{db:'phpMyAdmin',access:isPending?null:!!endpoint}}/>
          {isPending ? (
            <p role="status">{t('phpMyAdmin.loading')}</p>
          ) : isError ? (
            <p role="alert">{t('phpMyAdmin.error')}</p>
          ) : !data?.supported ? (
            <p>{t('phpMyAdmin.unsupported')}</p>
          ) : !data.url ? (
            <p>{t('phpMyAdmin.unconfigured', { variable: 'FARS_PHPMYADMIN_URL' })}</p>
          ) : new URL(data.url).origin === window.location.origin ? (
            <p role="alert">{t('phpMyAdmin.separateOrigin')}</p>
          ) : (
            <div className="space-y-3">
              {login.isError && <p role="alert">{t('phpMyAdmin.loginError')}</p>}
              {login.isPending && <p role="status">{t('phpMyAdmin.loading')}</p>}
              {!login.isPending && endpoint && <Button onClick={() => mutate(endpoint)}>{t('phpMyAdmin.connect')}</Button>}
              {ticket && (
                <>
                  <iframe
                    title={t('phpMyAdmin.title')}
                    name="fars-panel-database"
                    className="fs-db h-[72dvh] w-full rounded-md border bg-white"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-modals"
                    referrerPolicy="no-referrer"
                  />
                  <form ref={form} method="post" target="fars-panel-database" action={new URL('/fars-login.php', data.url).href} hidden>
                    <input type="hidden" name="ticket" value={ticket} />
                  </form>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
