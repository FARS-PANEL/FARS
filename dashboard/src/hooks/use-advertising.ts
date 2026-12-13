import { REPO_SLUG, TELEGRAM_GROUP_URL } from '@/constants/Project'
import { useQuery } from '@tanstack/react-query'

const localConfig = '/statics/Ad.ntml'
const remoteConfig = `https://raw.githubusercontent.com/${REPO_SLUG}/main/Ad.ntml`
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
      title: template.content.querySelector('title')?.textContent?.trim().slice(0, 60) || defaults.title,
      message: meta('description')?.slice(0, 200) || defaults.message,
      url: url.href,
      html,
    }
  } catch {
    return null
  }
}

export function useAdvertising() {
  const { data } = useQuery({
    queryKey: ['advertising-html'],
    queryFn: async () => (await readAd(remoteConfig)) ?? (await readAd(localConfig)),
    staleTime: 60_000,
    refetchInterval: 60_000,
    retry: false,
  })

  return data ?? defaults
}
