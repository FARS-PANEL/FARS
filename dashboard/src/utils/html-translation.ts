import type { TFunction } from 'i18next'

type HtmlTranslationOptions = Record<string, unknown> & { defaultValue?: string; interpolation?: Record<string, unknown> }

 
export function translateHtml(t: TFunction, key: string, options: HtmlTranslationOptions = {}): string {
  return t(key, { ...options, interpolation: { ...options.interpolation, escapeValue: true } })
}
