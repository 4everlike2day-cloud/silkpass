import type {Lang} from './i18n'

// «Что посмотреть»: места из Google-таблицы «Узбекистан: что посмотреть».
// Данные отдаёт функция Cloudflare /api/places (functions/api/places.ts), она же принимает предложения мест.
// При сборке сайта места берутся с боевого сайта, чтобы они были в HTML (для поиска и без JS);
// в браузере страница сразу подтягивает свежий список и рейтинг.

export type Place = {
  id: string; city: string; name: string; description: string; category: string
  link: string; location: string; photo: string; likes: number; dislikes: number
}

// Города: адрес страницы → название в таблице. Страница /<город>/places собирается только для включённых городов.
export const PLACE_CITIES: {slug: string; sheet: string; enabled: boolean}[] = [
  {slug: 'tashkent', sheet: 'Ташкент', enabled: true},
  {slug: 'samarkand', sheet: 'Самарканд', enabled: true},
  {slug: 'bukhara', sheet: 'Бухара', enabled: true},
  {slug: 'khiva', sheet: 'Хива', enabled: true},
]
export const placesEnabled = (slug: string) => PLACE_CITIES.some((c) => c.slug === slug && c.enabled)
export const sheetCity = (slug: string) => PLACE_CITIES.find((c) => c.slug === slug)?.sheet || ''

// Категории в том же порядке, что на листе «Категории». Новая категория без записи покажется со значком 📍 и русским названием.
export const CATEGORIES: {ru: string; i: string; en: string; uz: string}[] = [
  {ru: 'История и достопримечательности', i: '🏛', en: 'History & landmarks', uz: 'Tarix va diqqatga sazovor joylar'},
  {ru: 'Архитектура', i: '🏙', en: 'Architecture', uz: 'Arxitektura'},
  {ru: 'Музеи и галереи', i: '🖼', en: 'Museums & galleries', uz: 'Muzeylar va galereyalar'},
  {ru: 'Парки и прогулки', i: '🌳', en: 'Parks & walks', uz: "Bog'lar va sayr"},
  {ru: 'Базары', i: '🧺', en: 'Bazaars', uz: 'Bozorlar'},
  {ru: 'Плов и узбекская кухня', i: '🍛', en: 'Plov & Uzbek food', uz: "Osh va o'zbek taomlari"},
  {ru: 'Кафе и кофейни', i: '☕', en: 'Cafés & coffee', uz: 'Kafe va qahvaxonalar'},
  {ru: 'Рестораны', i: '🍽', en: 'Restaurants', uz: 'Restoranlar'},
  {ru: 'Бары и ночная жизнь', i: '🍸', en: 'Bars & nightlife', uz: 'Barlar va tungi hayot'},
  {ru: 'Метро', i: '🚇', en: 'Metro', uz: 'Metro'},
  {ru: 'Мечети и святыни', i: '🕌', en: 'Mosques & shrines', uz: 'Masjidlar va ziyoratgohlar'},
  {ru: 'Храмы и святыни', i: '🕌', en: 'Temples & shrines', uz: 'Ibodatxonalar va ziyoratgohlar'},
  {ru: 'Мастерские', i: '🧵', en: 'Workshops', uz: 'Ustaxonalar'},
  {ru: 'Смотровые площадки', i: '🔭', en: 'Viewpoints', uz: 'Kuzatuv maydonchalari'},
  {ru: 'Театры и концерты', i: '🎭', en: 'Theatres & concerts', uz: 'Teatrlar va konsertlar'},
  {ru: 'Шопинг и сувениры', i: '🛍', en: 'Shopping & souvenirs', uz: 'Xarid va suvenirlar'},
  {ru: 'С детьми', i: '🧸', en: 'With kids', uz: 'Bolalar bilan'},
  {ru: 'За городом', i: '🏔', en: 'Out of town', uz: 'Shahar tashqarisi'},
  {ru: 'Art - пространство', i: '🎨', en: 'Art spaces', uz: "San'at maydonlari"},
  {ru: 'Гиды', i: '🧭', en: 'Guides', uz: 'Gidlar'},
]
export const catIcon = (c: string) => CATEGORIES.find((x) => x.ru === c)?.i || '📍'
export const catName = (c: string, l: Lang) => (l === 'ru' ? c : CATEGORIES.find((x) => x.ru === c)?.[l] || c)
export const catOrder = (c: string) => {
  const i = CATEGORIES.findIndex((x) => x.ru === c)
  return i < 0 ? 999 : i
}

// Столбец «Ссылка»: одна или несколько ссылок через пробел или с новой строки.
// instagram.com → Instagram, t.me или @имя → Telegram, номер телефона или wa.me → WhatsApp, остальное → сайт.
export type LinkKind = 'ig' | 'tg' | 'wa' | 'web'
export function parseLinks(raw?: string): {kind: LinkKind; url: string}[] {
  const out: {kind: LinkKind; url: string}[] = []
  // Номер телефона (+998 90 123-45-67) — это WhatsApp: склеиваем цифры до разбивки по пробелам.
  const text = String(raw || '').replace(/(^|[\s,;])\+?\d[\d\s()-]{7,}\d(?=\s|$|[,;])/g, (m, sp) => ` https://wa.me/${m.replace(/\D/g, '')}`)
  for (let t of text.split(/\s+/)) {
    // запятая или точка в конце — разделитель, а не часть ссылки; скобку срезаем, только если она лишняя
    t = t.trim().replace(/[,;.]+$/, '')
    while (t.endsWith(')') && (t.match(/\)/g) || []).length > (t.match(/\(/g) || []).length) t = t.slice(0, -1)
    if (!t) continue
    if (/^@[A-Za-z0-9_]{4,}$/.test(t)) t = `https://t.me/${t.slice(1)}`
    else if (/^(www\.)?(instagram\.com|t\.me|telegram\.me|wa\.me)\//i.test(t)) t = `https://${t}`
    if (!/^https?:\/\/\S+$/i.test(t)) continue
    const kind: LinkKind = /^https?:\/\/(www\.)?instagram\.com\//i.test(t) ? 'ig' : /^https?:\/\/(t|telegram)\.me\//i.test(t) ? 'tg' : /^https?:\/\/(wa\.me|api\.whatsapp\.com|(www\.)?whatsapp\.com)\//i.test(t) ? 'wa' : 'web'
    if (!out.some((x) => x.url === t)) out.push({kind, url: t})
  }
  return out
}

// Фото из Google Drive: ссылка «Поделиться» (drive.google.com/file/d/…/view) открывает страницу просмотра, а не картинку.
// Превращаем её в прямую ссылку на изображение. Файл должен быть открыт «Всем, у кого есть ссылка».
const driveId = (u: string) => u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/)?.[1]
export function directPhoto(raw?: string): string {
  const u = String(raw || '').trim()
  const id = driveId(u)
  return id ? `https://lh3.googleusercontent.com/d/${id}=w1600` : u
}

// Фото людей (гиды): карточка 16:10 вырезается так, чтобы лицо было по центру.
// FACE_Y — где на фото лицо: доля высоты кадра (0 — верх, 1 — низ). Ключ — ID файла в Google Drive или сама ссылка.
// Для фото, которых нет в списке, берём DEFAULT_FACE_Y (лицо в верхней трети).
const FACE_Y: Record<string, number> = {
  '1ZzawKVBVFtwhsvZTrcIKRoioRgZktCiT': 0.37, // Мая
  '1vtt6NfVPZGH41RJ77V6tylZhHJoEBU9d': 0.25, // Ильяс
  '1UQaObMwAcEvlZgbjvg_rw2xoMiNjtthF': 0.55, // Элеонора
  '1p6Qa-r6HtzlMHDjumAdcIFy50S6vX1mv': 0.4, // Алина
  '1it5UO0ZGQiS9c3xFXAv53-G1mfzUuTC_': 0.37, // Лола
  '1vtTYLDmSgymK2jU93wcUg8ZxeKnK8IO0': 0.42, // Достон
  '1GAjaWJQ3Kt5VXUatoqVk6rywl0MVhTcm': 0.47, // Севинч
}
const DEFAULT_FACE_Y = 0.33
export function faceY(raw?: string): number {
  const u = String(raw || '').trim()
  return FACE_Y[driveId(u) || u] ?? DEFAULT_FACE_Y
}
export const isPortrait = (category?: string) => category === 'Гиды'

export const MIN_VOTES = 3 // звёзды показываем, когда у места не меньше 3 голосов (как в боте)
export const votesOf = (p: Place) => p.likes + p.dislikes
export const ratingOf = (p: Place) => (votesOf(p) ? 1 + (4 * p.likes) / votesOf(p) : 0)
// Порядок «сначала популярные»: сглаженная доля лайков, чтобы 3 из 3 не обгоняли 40 из 45.
export const rankOf = (p: Place) => (p.likes + 1) / (votesOf(p) + 2)

export const BOT = 'w2uz_bot'
export const botLink = (id?: string) => `https://t.me/${BOT}${id ? `?start=p_${id}` : ''}`

const SITE = 'https://welcome2.uz'

/** Места города для сборки. Если сайт или таблица недоступны, отдаём пустой список: страница догрузит места в браузере. */
export async function getPlaces(slug: string): Promise<Place[]> {
  try {
    const res = await fetch(`${SITE}/api/places?city=${encodeURIComponent(slug)}`, {signal: AbortSignal.timeout(10000)})
    if (!res.ok) return []
    const data = (await res.json()) as {places?: Place[]}
    return Array.isArray(data.places) ? data.places : []
  } catch {
    return []
  }
}
