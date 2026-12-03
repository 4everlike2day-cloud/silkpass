import {href, LANGS, type Lang} from './i18n'

// Для поисковиков: «главная версия этой страницы» (canonical) и её переводы (hreflang).
// Адреса относительные — полные дописывает metadataBase из RootShell (https://welcome2.uz).
// langs — на каких языках страница есть (по умолчанию на всех трёх).
export function alt(lang: Lang, path: string, langs: readonly Lang[] = LANGS) {
  const languages: Record<string, string> = Object.fromEntries(langs.map((l) => [l, href(l, path)]))
  languages['x-default'] = href(langs.includes('en') ? 'en' : langs[0], path)
  return {canonical: href(lang, path), languages}
}

// Страницы, которые пока не нужны в поиске (например, магазин до запуска продаж).
// Ссылки с них поисковик всё равно проходит (follow).
export const NOINDEX = {index: false, follow: true} as const
