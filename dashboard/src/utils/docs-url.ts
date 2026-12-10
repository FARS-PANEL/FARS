import { DOCUMENTATION, NODE_DOCUMENTATION, REPO_URL } from '@/constants/Project'
import i18n from '@/locales/i18n'

const translatedReadmes: Record<string, string> = {
  fa: 'README-fa.md',
  ru: 'README-ru.md',
  zh: 'README-zh-cn.md',
}

export function getDocsUrl(pagePath: string): string {
  if (pagePath === '/nodes' || pagePath.startsWith('/nodes/')) {
    return NODE_DOCUMENTATION
  }
  const locale = (i18n.resolvedLanguage || i18n.language || 'en').split('-')[0]
  const readme = translatedReadmes[locale]
  return readme ? `${REPO_URL}/blob/main/${readme}` : DOCUMENTATION
}
