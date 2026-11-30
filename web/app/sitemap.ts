import type {MetadataRoute} from 'next'
import {getCities, getGuides} from '@/lib/data'
import {href, LANGS, type Lang} from '@/lib/i18n'
import {PLACE_CITIES} from '@/lib/places'

// Карта сайта для поисковиков: welcome2.uz/sitemap.xml (собирается при сборке сайта).
// Новая страница сайта — добавьте её путь в PAGES. Подборки, города и «Что посмотреть» попадают сюда сами.
export const dynamic = 'force-static'

const SITE = 'https://welcome2.uz'
const PAGES = ['/', '/how-it-works', '/reward', '/info', '/faq', '/partners', '/where-to-buy', '/shop']
const QUIZ_LANGS: Lang[] = ['en', 'ru'] // узбекской викторины пока нет

type Entry = MetadataRoute.Sitemap[number]
const key = (g: {citySlug: string; slug: string}) => `${g.citySlug}/${g.slug}`
const entry = (path: string, langs: readonly Lang[], priority: number, changeFrequency: Entry['changeFrequency']): Entry[] =>
  langs.map((lang) => ({
    url: SITE + href(lang, path),
    changeFrequency,
    priority,
    alternates: {languages: Object.fromEntries(langs.map((l) => [l, SITE + href(l, path)]))},
  }))

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [cities, en, ru, uz] = await Promise.all([getCities('en'), getGuides('en'), getGuides('ru'), getGuides('uz')])
  // Подборка попадает в карту только на тех языках, где она есть.
  const byLang: Record<Lang, Set<string>> = {en: new Set(en.map(key)), ru: new Set(ru.map(key)), uz: new Set(uz.map(key))}
  const guideKeys = [...new Set([...en, ...ru, ...uz].map(key))]
  return [
    ...PAGES.flatMap((p) => entry(p, LANGS, p === '/' ? 1 : 0.6, 'monthly')),
    ...cities.flatMap((c) => entry(`/${c.slug}`, LANGS, 0.8, 'monthly')),
    ...PLACE_CITIES.filter((c) => c.enabled).flatMap((c) => entry(`/${c.slug}/places`, LANGS, 0.9, 'weekly')),
    ...guideKeys.flatMap((k) => entry(`/${k}`, LANGS.filter((l) => byLang[l].has(k)), 0.7, 'monthly')),
    ...entry('/quiz', QUIZ_LANGS, 0.7, 'monthly'),
  ]
}
