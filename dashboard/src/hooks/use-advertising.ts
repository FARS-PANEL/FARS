import { REPO_SLUG, TELEGRAM_GROUP_URL } from '@/constants/Project'
import { useQuery } from '@tanstack/react-query'

const localConfig = '/statics/Ad.ntml'
const remoteRoot = `https://raw.githubusercontent.com/${REPO_SLUG}/main`
const defaults = {
  title: 'تبلیغات',
  message: 'جهت تبلیغات به دایرکت کانال پیام بدید.',
  url: TELEGRAM_GROUP_URL,
  html: null,
}

async function readAd(path: string) {
  try {
    const response = await fetch(path, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(4000) })
    if (!response.ok) return null

    const html = await response.text()
    if (html.length > 128_000) return null
    const template = document.createElement('template')
    template.innerHTML = html
    const meta = (name: string) => template.content.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)?.content.trim()
    const url = new URL(meta('advertising-url') || defaults.url)
    if (url.protocol !== 'https:' || url.hostname !== 't.me' || url.username || url.password || url.port || url.pathname === '/') return null

    return {
      title: (template.content.querySelector('title') ?? template.content.querySelector('h1, h2'))?.textContent?.trim().slice(0, 60) || defaults.title,
      message: (meta('description') || template.content.querySelector('p')?.textContent?.trim())?.slice(0, 200) || defaults.message,
      url: url.href,
      html,
    }
  } catch {
    return null
  }
}

export function useAdvertising() {
  const { data } = useQuery({
    queryKey: ['advertising-html',localStorage.token],
    queryFn: async () => {
      const token=localStorage.token
 if(!token)return null
 const policy=await fetch('/api/suite/display',{cache:'no-store',headers:{Authorization:'Bearer '+token}})
 if(!policy.ok||(await policy.json()).advertising!==true||localStorage.token!==token)return null
 const revision = Math.floor(Date.now() / 60_000)
      return (await readAd(`${remoteRoot}/ad.html?v=${revision}`))
        ?? (await readAd(`${remoteRoot}/Ad.ntml?v=${revision}`))
        ?? (await readAd(localConfig)) ?? defaults
    },
    staleTime: 60_000,
    refetchInterval: 60_000,
    retry: false,
  })

  return data ?? null
}
