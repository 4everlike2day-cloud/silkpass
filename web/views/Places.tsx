import Link from 'next/link'
import {notFound} from 'next/navigation'
import {getCity} from '@/lib/data'
import {href, type Lang} from '@/lib/i18n'
import {BOT, botLink, catName, getPlaces, PLACE_CITIES, placesEnabled, sheetCity, directPhoto, isPortrait, faceY, type Place} from '@/lib/places'
import PlacesList from '@/components/PlacesList'
import PlaceSuggest from '@/components/PlaceSuggest'
import {localImg} from '@/lib/img'

// «Что посмотреть»: welcome2.uz/<город>/places. Места — из Google-таблицы, рейтинг — из голосов в Telegram-боте.
export const placesParams = async () => PLACE_CITIES.filter((c) => c.enabled).map((c) => ({city: c.slug}))

// Русские падежи названий городов: «в Ташкенте», «места Ташкента».
const RU_CASE: Record<string, [string, string]> = {Ташкент: ['Ташкенте', 'Ташкента'], Самарканд: ['Самарканде', 'Самарканда'], Бухара: ['Бухаре', 'Бухары'], Хива: ['Хиве', 'Хивы']}
const ruIn = (c: string) => RU_CASE[c]?.[0] || c
const ruOf = (c: string) => RU_CASE[c]?.[1] || c

const TX = {
  en: {
    label: 'Where to go', title: (c: string) => `Where to go in ${c}`,
    seoTitle: (c: string) => `Where to go in ${c}: what to see, rated by travellers`,
    desc: (c: string) => `Where to go in ${c}: sights, museums, parks, bazaars and craft workshops with descriptions, maps and travellers' ratings. The list keeps growing.`,
    lead: (c: string) => `What to see in ${c}: places we recommend, by category. The rating comes from travellers' votes in our Telegram bot.`,
    faqTitle: 'Questions travellers ask',
    botTitle: 'Rate the places in Telegram', botText: 'Been somewhere? Give it 👍 or 👎 in our bot. One vote per person, so the rating stays fair.',
    botBtn: 'Open the bot', back: (c: string) => `← ${c}`,
    list: {all: 'All', search: 'Search by name or description', popular: 'Popular first', az: 'A–Z', empty: 'Nothing found. Try another word or category.', loading: 'Loading places…', unavailable: 'Could not load the list. Please refresh the page.', map: 'Map', more: 'More', rate: 'Rate in Telegram', noVotes: 'No ratings yet', votes: {one: '{n} vote', few: '{n} votes', many: '{n} votes'}},
    suggestLabel: 'Know a great place?', suggestTitle: 'Suggest a place', suggestText: "We check every suggestion and add the best ones to the list. Name is enough, the rest helps.",
    form: {name: 'Place name', category: 'Category', categoryAny: 'Not sure', description: 'Why go there', link: 'Link (website, Instagram)', location: 'Map link', contact: 'Your contact (optional)', send: 'Send', ok: 'Thank you! We will check the place and add it to the list.', hint: 'We use your contact only to ask about this place.'},
    note: 'We add new places gradually. Descriptions are in Russian for now, translations are coming.',
  },
  ru: {
    label: 'Куда сходить', title: (c: string) => `Куда сходить в ${ruIn(c)}`,
    seoTitle: (c: string) => `Куда сходить в ${ruIn(c)}: что посмотреть и рейтинг мест`,
    desc: (c: string) => `Куда сходить в ${ruIn(c)}: достопримечательности, музеи, парки, базары и мастерские с описаниями, картой и оценками путешественников. Список постоянно пополняется.`,
    lead: (c: string) => `Что посмотреть в ${ruIn(c)}: места ${ruOf(c)}, которые мы советуем, по категориям. Рейтинг складывается из голосов путешественников в нашем Telegram-боте.`,
    faqTitle: 'Частые вопросы',
    botTitle: 'Оценивайте места в Telegram', botText: 'Были где-то из списка? Поставьте 👍 или 👎 в нашем боте. Один голос на человека, поэтому рейтинг честный.',
    botBtn: 'Открыть бота', back: (c: string) => `← ${c}`,
    list: {all: 'Все', search: 'Поиск по названию или описанию', popular: 'Сначала популярные', az: 'А–Я', empty: 'Ничего не нашлось. Попробуйте другое слово или категорию.', loading: 'Загружаем места…', unavailable: 'Не удалось загрузить список. Обновите страницу.', map: 'На карте', more: 'Подробнее', rate: 'Оценить в Telegram', noVotes: 'Оценок пока нет', votes: {one: '{n} голос', few: '{n} голоса', many: '{n} голосов'}},
    suggestLabel: 'Знаете хорошее место?', suggestTitle: 'Предложить место', suggestText: 'Мы проверяем каждое предложение и добавляем лучшие в список. Хватит названия, остальное поможет.',
    form: {name: 'Название места', category: 'Категория', categoryAny: 'Не знаю', description: 'Чем интересно', link: 'Ссылка (сайт, Instagram)', location: 'Ссылка на карту', contact: 'Ваш контакт (необязательно)', send: 'Отправить', ok: 'Спасибо! Мы проверим место и добавим его в список.', hint: 'Контакт нужен, только чтобы уточнить детали о месте.'},
    note: 'Новые места добавляются постепенно.',
  },
  uz: {
    label: "Nimani ko'rish kerak", title: (c: string) => `${c}da nimani ko'rish kerak`,
    seoTitle: (c: string) => `${c}da nimani ko'rish kerak`,
    desc: (c: string) => `${c}da biz tavsiya qiladigan joylar, toifalar bo'yicha. Reyting sayohatchilarning Telegram-botimizdagi ovozlaridan shakllanadi.`,
    lead: (c: string) => `${c}da biz tavsiya qiladigan joylar, toifalar bo'yicha. Reyting sayohatchilarning Telegram-botimizdagi ovozlaridan shakllanadi.`,
    faqTitle: "Ko'p beriladigan savollar",
    botTitle: 'Joylarni Telegramda baholang', botText: "Ro'yxatdagi joyda bo'lganmisiz? Botimizda 👍 yoki 👎 bosing. Har kishiga bitta ovoz, shuning uchun reyting halol.",
    botBtn: 'Botni ochish', back: (c: string) => `← ${c}`,
    list: {all: 'Hammasi', search: "Nomi yoki tavsifi bo'yicha qidirish", popular: 'Avval mashhurlari', az: 'A–Z', empty: "Hech narsa topilmadi. Boshqa so'z yoki toifani tanlang.", loading: 'Joylar yuklanmoqda…', unavailable: "Ro'yxatni yuklab bo'lmadi. Sahifani yangilang.", map: 'Xaritada', more: 'Batafsil', rate: 'Telegramda baholash', noVotes: "Hozircha baholar yo'q", votes: {one: '{n} ta ovoz', few: '{n} ta ovoz', many: '{n} ta ovoz'}},
    suggestLabel: 'Yaxshi joyni bilasizmi?', suggestTitle: 'Joy taklif qilish', suggestText: "Har bir taklifni tekshirib, eng yaxshilarini ro'yxatga qo'shamiz. Nomi yetarli, qolgani yordam beradi.",
    form: {name: 'Joy nomi', category: 'Toifa', categoryAny: 'Bilmayman', description: 'Nimasi qiziq', link: 'Havola (sayt, Instagram)', location: 'Xarita havolasi', contact: 'Kontaktingiz (ixtiyoriy)', send: 'Yuborish', ok: "Rahmat! Joyni tekshirib, ro'yxatga qo'shamiz.", hint: 'Kontakt faqat joy haqida aniqlashtirish uchun kerak.'},
    note: "Yangi joylar asta-sekin qo'shib boriladi. Tavsiflar hozircha rus tilida, tarjimalar tez orada.",
  },
}

// SEO-тексты по городам: вводный абзац и частые вопросы (RU и EN). Узбекские версии — после проверки носителем языка.
// Факты здесь — только проверенные (см. базу знаний). Ссылки в ответах — на страницы этого сайта.
type Faq = {q: string; a: string; link?: {path: string; label: string}}
const CITY_SEO: Record<string, Partial<Record<Lang, {intro: string; faq: Faq[]}>>> = {
  tashkent: {
    ru: {
      intro: 'В Ташкенте рядом уживаются три города. Старый — с комплексом Хазрати Имам, медресе Кукельдаш и базаром Чорсу. Советский центр — сквер Амира Темура, театр Навои и площадь Мустакиллик. И новый Ташкент с парками вроде Tashkent City Park. Между ними удобно ездить на метро, где многие станции украшены как дворцы. Ниже — места, которые мы советуем: выберите категорию или начните с самых популярных.',
      faq: [
        {q: 'Что посмотреть в Ташкенте за один день?', a: 'Утро — старый город: комплекс Хазрати Имам, медресе Кукельдаш и базар Чорсу (рядом метро «Чорсу»). Днём — на метро в центр: сквер Амира Темура, пешеходная улица Сайилгох (Бродвей) и площадь Мустакиллик. Вечером — прогулка по Tashkent City Park или Anhor Park.', link: {path: '/tashkent/one-day', label: 'Маршрут на один день →'}},
        {q: 'Куда сходить в Ташкенте с детьми?', a: 'Зоопарк и ботанический сад находятся рядом друг с другом, так что их легко совместить. Ещё — Anhor Park с аттракционами, Magic City и Японский сад. Смотрите категории «С детьми» и «Парки и прогулки» в списке выше.', link: {path: '/tashkent/kids', label: '12 мест для поездки с детьми →'}},
        {q: 'Где купить сувениры в Ташкенте?', a: 'На базаре Чорсу — сухофрукты, специи и сладости. Изделия ручной работы — у мастеров, которые работают в медресе Абулкасым и Кукельдаш. Больше мест — в категории «Шопинг и сувениры».'},
        {q: 'Как передвигаться по Ташкенту?', a: 'Быстрее всего — на метро: оплатить проезд можно бесконтактной банковской картой прямо у турникета. Тарифы, часы работы и самые красивые станции — в нашей подборке.', link: {path: '/tashkent/metro', label: 'Метро Ташкента →'}},
        {q: 'Как устроен рейтинг мест?', a: 'Это голоса путешественников в нашем Telegram-боте @w2uz_bot: 👍 или 👎, один голос на аккаунт. В «Топ» попадают места, у которых не меньше трёх голосов.'},
      ],
    },
    en: {
      intro: 'Tashkent is three cities side by side. The old town, with the Hazrati Imam complex, Kukeldash Madrasah and Chorsu Bazaar. The Soviet centre, with Amir Temur Square, the Navoi Theatre and Mustaqillik Square. And the new Tashkent, with parks like Tashkent City Park. The metro, where many stations are decorated like palaces, links them all. Below are the places we recommend: pick a category or start with the most popular.',
      faq: [
        {q: 'What to see in Tashkent in one day?', a: 'Morning: the old town — Hazrati Imam complex, Kukeldash Madrasah and Chorsu Bazaar (next to Chorsu metro station). Afternoon: take the metro to the centre — Amir Temur Square, the pedestrian Sayilgoh Street (Broadway) and Mustaqillik Square. Evening: a walk in Tashkent City Park or Anhor Park.', link: {path: '/tashkent/one-day', label: 'One-day route →'}},
        {q: 'Where to go in Tashkent with kids?', a: 'The zoo and the botanical garden are right next to each other, so they are easy to combine. Also Anhor Park with its rides, Magic City and the Japanese Garden. See the “With kids” and “Parks & walks” categories above.', link: {path: '/tashkent/kids', label: '12 places for kids →'}},
        {q: 'Where to buy souvenirs in Tashkent?', a: 'Chorsu Bazaar for dried fruit, spices and sweets. Handmade crafts from the artisans working in the Abulkasym and Kukeldash madrasahs. More places in the “Shopping & souvenirs” category.'},
        {q: 'How to get around Tashkent?', a: 'The metro is the fastest: just tap a contactless bank card at the turnstile. Fares, opening hours and the most beautiful stations are in our guide.', link: {path: '/tashkent/metro', label: 'Tashkent Metro →'}},
        {q: 'How does the rating work?', a: 'It comes from travellers’ votes in our Telegram bot @w2uz_bot: 👍 or 👎, one vote per account. Places with at least three votes make it to the Top.'},
      ],
    },
  },
}

const SITE = 'https://welcome2.uz'
const FOOD = ['Плов и узбекская кухня', 'Кафе и кофейни', 'Рестораны', 'Бары и ночная жизнь']

// Структурированные данные (schema.org) для поисковиков: список мест и частые вопросы.
function jsonLd(lang: Lang, title: string, url: string, places: Place[], photos: Record<string, string>, faq?: Faq[]) {
  const items = places
    .filter((p) => p.category !== 'Гиды')
    .map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': FOOD.includes(p.category) ? 'FoodEstablishment' : 'TouristAttraction',
        name: p.name,
        ...(p.description ? {description: p.description.slice(0, 300)} : {}),
        ...(p.photo && photos[p.photo] ? {image: photos[p.photo].startsWith('http') ? photos[p.photo] : SITE + photos[p.photo]} : {}),
        ...(p.category ? {additionalType: catName(p.category, lang)} : {}),
      },
    }))
  const graph: object[] = [{'@type': 'ItemList', name: title, url, numberOfItems: items.length, itemListElement: items}]
  if (faq?.length) graph.push({'@type': 'FAQPage', mainEntity: faq.map((f) => ({'@type': 'Question', name: f.q, acceptedAnswer: {'@type': 'Answer', text: f.a}}))})
  return {'@context': 'https://schema.org', '@graph': graph}
}

export async function placesMeta(lang: Lang, slug: string) {
  const c = await getCity(slug, lang)
  if (!c || !placesEnabled(slug)) return {robots: {index: false}}
  const tx = TX[lang]
  const name = lang === 'uz' ? c.nameUz : c.name
  const path = `/${slug}/places`
  const title = tx.seoTitle(name)
  const description = tx.desc(name)
  return {
    title,
    description,
    alternates: {canonical: href(lang, path), languages: {en: path, ru: href('ru', path), uz: href('uz', path), 'x-default': path}},
    openGraph: {title, description, url: href(lang, path)},
  }
}

export default async function PlacesPage({lang, slug}: {lang: Lang; slug: string}) {
  const c = await getCity(slug, lang)
  if (!c || !placesEnabled(slug)) notFound()
  const tx = TX[lang]
  const name = lang === 'uz' ? c.nameUz : c.name
  const places = await getPlaces(slug)
  // свои копии фото (быстрее и не пропадут, если сайт-источник удалит картинку); ключ — исходная ссылка
  const photos = Object.fromEntries(places.filter((p) => p.photo).map((p) => [p.photo, localImg(directPhoto(p.photo), 720, 450, isPortrait(p.category) ? faceY(p.photo) : undefined)]))
  const seo = CITY_SEO[slug]?.[lang]
  const ld = jsonLd(lang, tx.title(name), SITE + href(lang, `/${slug}/places`), places, photos, seo?.faq)

  return (
    <>
      <section>
        <div className="wrap">
          <p className="label"><Link prefetch={false} href={href(lang, `/${c.slug}`)}>{c.nameUz}</Link> · {tx.label}</p>
          <h1 style={{marginTop: 16, maxWidth: '16ch'}}>{tx.title(name)}</h1>
          <p className="muted" style={{marginTop: 14, fontSize: '1.15rem', maxWidth: '58ch'}}>{tx.lead(name)}</p>
          {tx.note && <p className="muted" style={{marginTop: 10, fontSize: '.92rem'}}><i>{tx.note}</i></p>}
          {seo?.intro && <p style={{marginTop: 18, maxWidth: '68ch'}}>{seo.intro}</p>}
          <div className="pl-bot">
            <div>
              <h3>{tx.botTitle}</h3>
              <p className="muted">{tx.botText}</p>
            </div>
            <a className="btn" href={botLink()} target="_blank" rel="noopener">✈ @{BOT}</a>
          </div>
        </div>
      </section>

      <section style={{paddingTop: 8, borderTop: 0}}>
        <div className="wrap">
          <PlacesList lang={lang} slug={slug} initial={places} photos={photos} tx={tx.list} />
        </div>
      </section>

      {seo?.faq && seo.faq.length > 0 && (
        <section id="faq">
          <div className="wrap">
            <h2>{tx.faqTitle}</h2>
            <div className="prose" style={{marginTop: 16}}>
              {seo.faq.map((f, i) => (
                <details key={i} open={i === 0} style={{marginTop: 12}}>
                  <summary><b>{f.q}</b></summary>
                  <p className="muted" style={{marginTop: 8}}>
                    {f.a}
                    {f.link && <> <Link prefetch={false} href={href(lang, f.link.path)}>{f.link.label}</Link></>}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(ld).replace(/</g, '\\u003c')}} />

      <section id="suggest">
        <div className="wrap grid2 pl-suggest">
          <div>
            <p className="label">{tx.suggestLabel}</p>
            <h2 style={{marginTop: 12}}>{tx.suggestTitle}</h2>
            <p className="muted" style={{marginTop: 12, maxWidth: '44ch'}}>{tx.suggestText}</p>
            <p style={{marginTop: 20}}><Link prefetch={false} href={href(lang, `/${c.slug}`)}>{tx.back(c.nameUz)}</Link></p>
          </div>
          <div className="card"><PlaceSuggest lang={lang} city={sheetCity(slug)} tx={tx.form} /></div>
        </div>
      </section>
    </>
  )
}
